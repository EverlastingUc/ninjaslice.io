import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRaidStore } from "../bot/raid-store.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import pg from "pg";
import { createWorldStore } from "../bot/world-store.mjs";
import {
  elements as worldElements,
  regions,
  relic,
} from "../bot/world-data.mjs";
import { createFarmStore } from "../bot/farm.mjs";
import { createStore } from "../bot/db.mjs";
import { createPracticeStore } from "../bot/practice.mjs";
import { createPrivacyStore } from "../bot/privacy.mjs";
import { createChatXpStore } from "../bot/chat-xp.mjs";
import { createQuestStore } from "../bot/quest-store.mjs";
import { createShopStore } from "../bot/shop.mjs";
import { createElementStore } from "../bot/element-store.mjs";
import { createRankedStore } from "../bot/ranked.mjs";

test(
  "PostgreSQL profiles, concurrent claims and battles",
  {
    skip: !process.env.PG_TEST_DATABASE_URL,
  },
  async () => {
    const admin = new pg.Pool({
      connectionString: process.env.PG_TEST_DATABASE_URL,
    });
    const schema = "ns_test_" + randomUUID().replaceAll("-", "");
    let pool;
    try {
      await admin.query('CREATE SCHEMA "' + schema + '"');
      pool = new pg.Pool({
        connectionString: process.env.PG_TEST_DATABASE_URL,
        options: "-c search_path=" + schema,
      });
      await pool.query(
        await readFile(new URL("../bot/schema.sql", import.meta.url), "utf8"),
      );
      await pool.query(
        await readFile(
          new URL("../bot/migrations/001_chat_xp.sql", import.meta.url),
          "utf8",
        ),
      );
      await pool.query(
        await readFile(
          new URL(
            "../bot/migrations/002_quests_inventory.sql",
            import.meta.url,
          ),
          "utf8",
        ),
      );
      await pool.query(
        await readFile(
          new URL("../bot/migrations/003_shop_items.sql", import.meta.url),
          "utf8",
        ),
      );
      await pool.query(
        await readFile(
          new URL("../bot/migrations/004_ranked.sql", import.meta.url),
          "utf8",
        ),
      );
      await pool.query(
        await readFile(
          new URL("../bot/migrations/006_preferences.sql", import.meta.url),
          "utf8",
        ),
      );
      await pool.query(
        await readFile(
          new URL(
            "../bot/migrations/007_practice_companions.sql",
            import.meta.url,
          ),
          "utf8",
        ),
      );
      await pool.query(
        await readFile(
          new URL("../bot/migrations/005_elements.sql", import.meta.url),
          "utf8",
        ),
      );
      await pool.query(
        await readFile(
          new URL("../bot/migrations/008_command_limits.sql", import.meta.url),
          "utf8",
        ),
      );
      for (const file of [
        "009_profile_style.sql",
        "010_progression_curve.sql",
        "011_element_shards_and_backgrounds.sql",
        "012_farm_and_reward_receipts.sql",
        "013_world_and_rituals.sql",
        "014_legendary_elements.sql",
        "015_cooperative_raids.sql",
      ]) {
        await pool.query(
          await readFile(
            new URL("../bot/migrations/" + file, import.meta.url),
            "utf8",
          ),
        );
      }
      const store = createStore(pool);
      const elements = createElementStore(pool);
      await store.setup("777", "aquamarine", "Aiko", "Ren");
      await assert.rejects(() => elements.start("777", "fire"), /level 3/);
      await pool.query("UPDATE ns_players SET xp=300 WHERE discord_id=$1", [
        "777",
      ]);
      await pool.query(
        "INSERT INTO ns_inventory(discord_id,item_id,quantity) VALUES ('777','element_shard',20)",
      );
      const attempts = await Promise.allSettled([
        elements.start("777", "fire"),
        elements.start("777", "grass"),
      ]);
      assert.equal(attempts.filter((a) => a.status === "fulfilled").length, 1);
      let trial = attempts.find((a) => a.status === "fulfilled").value;
      await assert.rejects(() => elements.act("888", trial.id, 0, "skill"));
      await assert.rejects(
        () => elements.equip("777", trial.element),
        /locked/,
      );
      trial = await elements.act("777", trial.id, 0, "attack");
      await assert.rejects(
        () => elements.act("777", trial.id, 0, "attack"),
        /stale/,
      );
      if (trial.element === "grass")
        trial = await elements.act(
          "777",
          trial.id,
          trial.state.turns,
          "recover",
        );
      while (trial.status === "active")
        trial = await elements.act("777", trial.id, trial.state.turns, "skill");
      assert.equal(trial.status, "won");
      assert.ok(
        (await elements.status("777")).unlocked.includes(trial.element),
      );
      await elements.equip("777", trial.element);
      const equippedBattle = await store.begin("777");
      assert.notEqual(equippedBattle.state.skills[0], "Still Tide");
      await assert.rejects(
        () => elements.start("777", trial.element),
        /already unlocked/,
      );
      const ranked = createRankedStore(pool);
      await store.setup("555", "aquamarine", "Aiko", "Ren");
      await store.setup("666", "flamecrest", "Mira", "Kai");
      for (let match = 0; match < 2; match++) {
        assert.equal((await ranked.join("555")).queued, true);
        let b = (await ranked.join("666")).battle;
        assert.ok(b);
        await assert.rejects(() => store.act(b.id, "outsider", 0, "attack"));
        while (b.status === "active")
          b = await store.act(
            b.id,
            b.state.turn === 0 ? b.p1 : b.p2,
            b.state.version,
            "attack",
          );
      }
      assert.equal((await ranked.status("555")).matches, 2);
      assert.equal((await ranked.status("666")).matches, 2);
      assert.equal((await ranked.join("555")).queued, true);
      assert.equal((await ranked.join("666")).queued, true);
      assert.equal(await ranked.cancel("555"), true);
      assert.equal(await ranked.cancel("666"), true);
      await store.setup("781", "aquamarine", "Aiko", "Ren");
      await store.setup("782", "verdantia", "Mira", "Kai");
      await ranked.join("781");
      const burnMatch = (await ranked.join("782")).battle;
      assert.deepEqual(burnMatch.state.elements, ["water", "grass"]);
      burnMatch.state.hp[0] = 2;
      burnMatch.state.effects = {
        shield: [0, 0],
        burn: [1, 0],
        charge: [false, false],
      };
      await pool.query("UPDATE ns_battles SET state=$2 WHERE id=$1", [
        burnMatch.id,
        burnMatch.state,
      ]);
      const burnResult = await store.act(
        burnMatch.id,
        burnMatch.p1,
        0,
        "attack",
      );
      assert.equal(burnResult.winner, burnMatch.p2);
      assert.equal((await ranked.status(burnMatch.p2)).matches, 1);
      await store.setup("783", "aquamarine", "Aiko", "Ren");
      const moveBattle = await store.begin("783");
      const moved = await store.act(
        moveBattle.id,
        "783",
        0,
        "water_ritual_fang",
      );
      await assert.rejects(
        () => store.act(moveBattle.id, "783", 1, "water_ritual_fang"),
        /cooldown/,
      );
      await assert.rejects(
        () => store.act(moveBattle.id, "783", 1, "fire_ember_slash"),
        /Invalid elemental move/,
      );
      assert.equal(moved.state.moveState.turns[0], 1);
      await store.setup("784", "flamecrest", "Aiko", "Ren");
      await store.setup("785", "aquamarine", "Mira", "Kai");
      await pool.query("UPDATE ns_players SET xp=1000 WHERE discord_id=$1", [
        "784",
      ]);
      let ordered = await store.begin("784", "785");
      ordered = await store.respond(ordered.id, "785", true);
      ordered = await store.act(ordered.id, "784", 0, "fire_ritual_slash");
      ordered = await store.act(ordered.id, "785", 1, "focus");
      assert.equal(ordered.state.order.round, 2);
      assert.equal(ordered.state.turn, 1);
      await assert.rejects(() => store.act(ordered.id, "784", 2, "attack"));
      const quests = createQuestStore(pool);
      await store.setup("111", "aquamarine", "Aiko", "Ren");
      await store.setup("222", "flamecrest", "Mira", "Kai");
      assert.equal(
        await store.setup("111", "verdantia", "Sora", "Hayato"),
        null,
      );
      const shop = createShopStore(pool);
      await store.setup("444", "verdantia", "Sora", "Hayato");
      await store.claim("444", "daily");
      const purchases = await Promise.allSettled([
        shop.buy("444", "field_tonic", 1),
        shop.buy("444", "field_tonic", 1),
      ]);
      assert.equal(purchases.filter((p) => p.status === "fulfilled").length, 1);
      assert.equal(Number((await store.profile("444")).coins), 10);
      let shopBattle = await store.begin("444");
      shopBattle = await store.act(
        shopBattle.id,
        "444",
        shopBattle.state.version,
        "skill",
      );
      const used = await shop.use("444", "field_tonic");
      assert.equal(used.state.version, shopBattle.state.version + 1);
      await assert.rejects(() => shop.use("444", "field_tonic"));
      await assert.rejects(() =>
        store.act(shopBattle.id, "444", shopBattle.state.version, "attack"),
      );
      await store.setup("780", "flamecrest", "Aiko", "Ren");
      const burning = await store.begin("780");
      assert.deepEqual(burning.state.elements, ["fire"]);
      burning.state.hp = [70, 2];
      burning.state.effects = {
        shield: [0, 0],
        burn: [0, 1],
        charge: [false, false],
      };
      await pool.query("UPDATE ns_battles SET state=$2 WHERE id=$1", [
        burning.id,
        burning.state,
      ]);
      await pool.query(
        "INSERT INTO ns_inventory(discord_id,item_id,quantity) VALUES ($1,'field_tonic',1)",
        ["780"],
      );
      const burnWin = await shop.use("780", "field_tonic");
      assert.equal(burnWin.status, "complete");
      assert.equal(burnWin.winner, "780");
      assert.equal(Number((await store.profile("780")).wins), 1);
      await assert.rejects(() => shop.use("780", "field_tonic"));
      const first = await quests.list("111");
      assert.equal(first.find((q) => q.id === "first_steps").progress, 1);
      await assert.rejects(() => quests.claim("111", "wild_apprentice"));
      const rewards = await Promise.all(
        Array.from({ length: 8 }, () =>
          quests.claim("111", "first_steps").catch((e) => {
            if (e.message === "Quest already claimed.") return null;
            throw e;
          }),
        ),
      );
      assert.equal(rewards.filter(Boolean).length, 1);
      assert.equal((await quests.inventory("111"))[0].quantity, 1);
      const chat = createChatXpStore(pool);
      assert.equal(await chat.award("333", "111", "100"), false);
      await chat.configure("333", "999", true);
      assert.equal(await chat.enabled("333"), true);
      assert.equal(await chat.award("333", "missing", "101"), false);
      const awards = await Promise.all(
        Array.from({ length: 8 }, (_, i) =>
          chat.award("333", "111", String(200 + i)),
        ),
      );
      assert.equal(awards.filter(Boolean).length, 1);
      await pool.query(
        "UPDATE ns_chat_progress SET last_award_at=now()-interval '61 seconds', awards=20 WHERE guild_id=$1",
        ["333"],
      );
      assert.equal(await chat.award("333", "111", "300"), false);
      await pool.query(
        "UPDATE ns_chat_progress SET awards=1 WHERE guild_id=$1",
        ["333"],
      );
      const receipt = (
        await pool.query("SELECT message_id FROM ns_chat_awards LIMIT 1")
      ).rows[0].message_id;
      assert.equal(await chat.award("333", "111", receipt), false);
      await chat.configure("333", "999", false);
      assert.equal(await chat.award("333", "111", "301"), false);
      const claims = await Promise.all(
        Array.from({ length: 8 }, () => store.claim("111", "daily")),
      );
      assert.equal(claims.filter(Boolean).length, 1);
      const wild = await store.begin("111");
      await assert.rejects(() => store.begin("111"));
      let battle = wild;
      while (battle.status === "active") {
        battle = await store.act(
          battle.id,
          "111",
          battle.state.version,
          "attack",
        );
      }
      assert.equal(battle.winner, "111");
      assert.equal(
        (await quests.list("111")).find((q) => q.id === "wild_apprentice")
          .progress,
        1,
      );
      await quests.claim("111", "wild_apprentice");
      assert.equal((await quests.inventory("111")).length, 3);
      assert.equal(
        (await quests.list("111")).find((q) => q.id === "steady_progress")
          .progress,
        1,
      );
      const duel = await store.begin("111", "222");
      await assert.rejects(() => store.respond(duel.id, "111", true));
      battle = await store.respond(duel.id, "222", true);
      await assert.rejects(() => store.act(battle.id, "222", 0, "attack"));
      while (battle.status === "active") {
        battle = await store.act(
          battle.id,
          battle.state.turn === 0 ? "111" : "222",
          battle.state.version,
          "attack",
        );
      }
      await assert.rejects(() => store.act(battle.id, "111", 0, "attack"));
      const practice = createPracticeStore(pool);
      const session = await practice.start("111");
      const next = await practice.act("111", session.id, 0, "attack");
      assert.equal(next.state.turn, 1);
      await assert.rejects(() => practice.act("111", session.id, 0, "attack"));
      assert.equal((await practice.status("111")).state.turn, 1);
      await store.setup("991", "aquamarine", "Aiko", "Ren");
      await pool.query("UPDATE ns_players SET xp=300 WHERE discord_id='991'");
      await pool.query(
        "INSERT INTO ns_inventory(discord_id,item_id,quantity) VALUES ('991','element_shard',20)",
      );
      const unlocks = await Promise.allSettled([
        elements.unlock("991", "ice"),
        elements.unlock("991", "ice"),
      ]);
      assert.equal(unlocks.filter((r) => r.status === "fulfilled").length, 1);
      assert.equal((await elements.status("991")).shards, 10);
      await elements.equip("991", "ice");
      assert.equal((await elements.status("991")).equipped, "ice");
      const farm = createFarmStore(pool);
      await store.setup("992", "aquamarine", "Aiko", "Ren");
      const planted = await Promise.allSettled([
        farm.plant("992", 1, "healing_herb"),
        farm.plant("992", 1, "healing_herb"),
      ]);
      assert.equal(planted.filter((r) => r.status === "fulfilled").length, 1);
      await assert.rejects(() => farm.harvest("992", 1), /not ready/);
      await pool.query(
        "UPDATE ns_farm_plots SET ready_at=now()-interval '1 second' WHERE discord_id='992'",
      );
      const harvests = await Promise.allSettled([
        farm.harvest("992", 1),
        farm.harvest("992", 1),
      ]);
      assert.equal(harvests.filter((r) => r.status === "fulfilled").length, 1);
      assert.equal(
        harvests.find((r) => r.status === "fulfilled").value,
        "field_tonic",
      );
      const account = createPrivacyStore(pool);
      await store.claim("992", "daily");
      await assert.rejects(() => account.resetProgress("992", "no"), /RESET/);
      await account.resetProgress("992", "RESET");
      assert.equal(await store.claim("992", "daily"), null);
      await assert.rejects(
        () => account.resetProgress("992", "RESET"),
        /30 days/,
      );
      await account.deleteAccount("992", true);
      await store.setup("992", "aquamarine", "Aiko", "Ren");
      assert.equal(await store.claim("992", "daily"), null);
      await assert.rejects(
        () => farm.plant("992", 1, "healing_herb"),
        /cooldown/,
      );
      await assert.rejects(
        () => createRankedStore(pool).join("992"),
        /cooldown/,
      );
      const world = createWorldStore(pool);
      await store.setup("993", "aquamarine", "Aiko", "Ren");
      await pool.query(
        "INSERT INTO ns_rankings(discord_id,rating,matches) VALUES ('993',100000,5)",
      );
      const oldAdmin = process.env.NINJA_EVENT_ADMIN_ID;
      process.env.NINJA_EVENT_ADMIN_ID = "999";
      try {
        await assert.rejects(() => world.event("111", "dragon", 1), /owner/);
        await assert.rejects(
          () => world.travel("993", "fairy_fairy_sanctuary"),
          /closed/,
        );
        await world.event("999", "fairy", 1);
        await world.event("999", "dark", 1);
        await world.event("999", "dragon", 1);
        await world.travel("993", "dragon_ruins_old_temple");
        assert.equal(await world.gather("993"), "dragons_tooth");
        await assert.rejects(() => world.gather("993"));
        await pool.query(
          "INSERT INTO ns_inventory(discord_id,item_id,quantity) VALUES ('993','stone_ore',2),('993','steel_ore',1),('993','ember_core',1),('993','tide_crystal',1)",
        );
        for (const [place, step] of [
          ["dragon_ruins_ember_brazier", "smelt"],
          ["dragon_ruins_iron_forge", "shape"],
          ["dragon_ruins_healing_falls", "quench"],
          ["dragon_ruins_iron_forge", "finish"],
        ]) {
          await world.travel("993", place);
          await world.craft("993", step);
        }
        for (const e of worldElements) {
          await world.travel(
            "993",
            e + "_" + regions[e].places[2].toLowerCase().replaceAll(" ", "_"),
          );
          await world.challenge("993", e);
          let b;
          for (let t = 0; t < 3; t++) {
            b = await world.act("993", t, "strike");
            if (b.finished) break;
          }
          assert.equal(b.state.enemyHp, 0);
        }
        await world.travel("993", "fairy_fairy_sanctuary");
        await world.challenge("993", "fairy");
        for (let t = 0; t < 2; t++) await world.act("993", t, "sword");
        await world.travel("993", "dark_eclipse_sanctum");
        await world.challenge("993", "dark");
        for (let t = 0; t < 2; t++) await world.act("993", t, "sword");
        await pool.query(
          "INSERT INTO ns_inventory(discord_id,item_id,quantity) VALUES ('993','field_tonic',5),('993','focus_draught',2)",
        );
        await world.travel("993", "dragon_ruins_dragon_shrine");
        await world.challenge("993", "dragon");
        await assert.rejects(() => store.begin("993"), /guardian battle/);
        let b;
        for (let t = 0; t < 30; t++) {
          const s = (await world.status("993")).state;
          const action =
            s.hp <= 500 ? "tonic" : s.energy < 15 ? "draught" : "sword";
          b = await world.act("993", t, action);
          if (b.finished) break;
        }
        assert.equal(b.state.enemyHp, 0);
        assert.equal(await world.pet("993", true), true);
        assert.equal(await elements.equip("993", "dragon"), "dragon");
        assert.equal((await elements.status("993")).equipped, "dragon");
        await assert.rejects(() => world.act("993", 0, "sword"), /stale/);
        assert.equal(
          (
            await pool.query(
              "SELECT count(*)::int AS n FROM ns_inventory WHERE discord_id='993' AND item_id=$1",
              [relic("water")],
            )
          ).rows[0].n,
          1,
        );
      } finally {
        if (oldAdmin === undefined) delete process.env.NINJA_EVENT_ADMIN_ID;
        else process.env.NINJA_EVENT_ADMIN_ID = oldAdmin;
      }
      const raid = createRaidStore(pool);
      const previousAdmin = process.env.NINJA_EVENT_ADMIN_ID;
      process.env.NINJA_EVENT_ADMIN_ID = "999";
      try {
        await world.event("999", "dragon", 1);
        const active = await raid.open("guild1", "999");
        await assert.rejects(
          () => raid.open("guild1", "999"),
          /already active/,
        );
        await assert.rejects(
          () => raid.join("other", active.id, "993"),
          /not found/,
        );
        await raid.join("guild1", active.id, "993");
        await assert.rejects(() => store.begin("993"), /active raid/);
        const first = await raid.act(
          "guild1",
          active.id,
          "993",
          "heavy",
          "12345",
        );
        assert.equal(first.raid.hp, 96500);
        const replay = await raid.act(
          "guild1",
          active.id,
          "993",
          "heavy",
          "12345",
        );
        assert.equal(replay.replay, true);
        await assert.rejects(
          () => raid.act("guild1", active.id, "993", "strike", "12346"),
          /cooldown/,
        );
        await pool.query("UPDATE ns_raids SET hp=100 WHERE id=$1", [active.id]);
        await pool.query(
          "UPDATE ns_raid_members SET next_action_at=now()-interval '1 second' WHERE raid_id=$1",
          [active.id],
        );
        const final = await Promise.allSettled([
          raid.act("guild1", active.id, "993", "strike", "12347"),
          raid.act("guild1", active.id, "993", "strike", "12348"),
        ]);
        assert.equal(final.filter((x) => x.status === "fulfilled").length, 1);
        const claims = await Promise.all([
          raid.claim("guild1", active.id, "993"),
          raid.claim("guild1", active.id, "993"),
        ]);
        assert.equal(claims.filter((x) => !x.alreadyClaimed).length, 1);
        // Independent store instances share the same authoritative database.
        const otherWorker = createRaidStore(pool);
        await pool.query(
          "INSERT INTO ns_players(discord_id,village,guide,fighter) SELECT '888888' || n,'aquamarine','Aiko','Ren' FROM generate_series(1,51) n",
        );
        await pool.query(
          "INSERT INTO ns_rankings(discord_id,rating,matches) SELECT '888888' || n,100000,5 FROM generate_series(1,51) n",
        );
        const ritualItems = [
          ...worldElements.map(relic),
          "fairy_relic",
          "dark_relic",
          "dragons_tooth",
          "samurai_sword",
        ];
        await pool.query(
          "INSERT INTO ns_inventory(discord_id,item_id,quantity) SELECT '888888' || n,item,1 FROM generate_series(1,51) n CROSS JOIN unnest($1::text[]) item",
          [ritualItems],
        );
        const multi = await raid.open("guild2", "999");
        const joins = await Promise.allSettled(
          Array.from({ length: 51 }, (_, i) =>
            (i % 2 ? raid : otherWorker).join(
              "guild2",
              multi.id,
              "888888" + (i + 1),
            ),
          ),
        );
        assert.equal(joins.filter((x) => x.status === "fulfilled").length, 50);
        const ids = (
          await pool.query(
            "SELECT discord_id FROM ns_raid_members WHERE raid_id=$1 ORDER BY discord_id",
            [multi.id],
          )
        ).rows.map((x) => x.discord_id);
        const hits = await Promise.all(
          ids.map((id, i) =>
            (i % 2 ? raid : otherWorker).act(
              "guild2",
              multi.id,
              id,
              "strike",
              String(20000 + i),
            ),
          ),
        );
        assert.equal(
          hits.reduce((sum, x) => sum + x.damage, 0),
          90000,
        );
        assert.equal((await raid.latest("guild2")).hp, 10000);
        await pool.query(
          "UPDATE ns_raid_members SET next_action_at=now()-interval '1 second' WHERE raid_id=$1",
          [multi.id],
        );
        const duplicated = await Promise.all([
          raid.act("guild2", multi.id, ids[0], "strike", "30000"),
          otherWorker.act("guild2", multi.id, ids[0], "strike", "30000"),
        ]);
        assert.equal(duplicated.filter((x) => x.replay).length, 1);
        await raid.leave("guild2", multi.id, ids[1]);
        await assert.rejects(
          () => raid.join("guild2", multi.id, ids[1]),
          /rejoin/,
        );
        await pool.query(
          "UPDATE ns_raid_members SET next_action_at=now()-interval '1 second' WHERE raid_id=$1",
          [multi.id],
        );
        const finish = await Promise.allSettled(
          ids
            .slice(2, 10)
            .map((id, i) =>
              raid.act("guild2", multi.id, id, "strike", String(31000 + i)),
            ),
        );
        assert.equal(finish.filter((x) => x.status === "fulfilled").length, 5);
        assert.equal((await raid.latest("guild2")).status, "won");
        const closing = await raid.open("guild3", "999");
        await world.event("999", "dragon", 0);
        assert.equal((await raid.latest("guild3")).status, "expired");
        await assert.rejects(
          () => raid.join("guild3", closing.id, ids[0]),
          /closed/,
        );
        await store.setup("123456789", "aquamarine", "Aiko", "Ren");
        const resumed = await store.begin("123456789");
        assert.equal((await store.resume("123456789")).id, resumed.id);
      } finally {
        if (previousAdmin === undefined)
          delete process.env.NINJA_EVENT_ADMIN_ID;
        else process.env.NINJA_EVENT_ADMIN_ID = previousAdmin;
      }
      const auditUrl = new URL(process.env.PG_TEST_DATABASE_URL);
      auditUrl.searchParams.set("options", "-c search_path=" + schema);
      const audit = await new Promise((resolve, reject) => {
        execFile(
          process.execPath,
          [
            fileURLToPath(
              new URL("../scripts/economy-audit.mjs", import.meta.url),
            ),
          ],
          { env: { ...process.env, DATABASE_URL: auditUrl.toString() } },
          (error, stdout, stderr) => {
            if (error && error.code !== 1)
              reject(new Error(stderr || error.message));
            else {
              try {
                resolve(JSON.parse(stdout));
              } catch (e) {
                reject(e);
              }
            }
          },
        );
      });
      assert.ok(Array.isArray(audit.balanceMismatches));
      assert.ok(Array.isArray(audit.duplicateRewards));
      assert.ok(Array.isArray(audit.coordinatedWinCyclesForReview));
      const privacy = createPrivacyStore(pool);
      const data = await privacy.exportData("111");
      assert.equal(data.profile.discord_id, "111");
      assert.equal(data.ns_practice.length, 1);
      await assert.rejects(() => privacy.deleteAccount("111", false));
      await privacy.deleteAccount("111", true);
      assert.equal(await store.profile("111"), null);
      assert.ok(await store.profile("222"));
    } finally {
      if (pool) await pool.end();
      try {
        await admin.query('DROP SCHEMA IF EXISTS "' + schema + '" CASCADE');
      } finally {
        await admin.end();
      }
    }
  },
);
