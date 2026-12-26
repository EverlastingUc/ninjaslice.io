import { withEmoji } from "./discord-emoji.mjs";
import { EmbedBuilder } from "discord.js";

export function buildBattleEmbed(battle) {
  const s = battle.state;
  const names = [
    s.names?.[0] ?? "Ninja 1",
    s.kind === "wild" ? s.enemy : (s.names?.[1] ?? "Ninja 2"),
  ];
  const status =
    battle.status === "complete"
      ? "Complete"
      : s.kind === "wild"
        ? "Your turn"
        : names[s.turn] + "'s turn";
  const effects = s.effects
    ? [
        "Shield " + s.effects.shield.join(" / "),
        "Burn " + s.effects.burn.join(" / "),
        "Charge " +
          s.effects.charge.map((v) => (v ? "Ready" : "No")).join(" / "),
      ].join("\n")
    : "None";
  return new EmbedBuilder()
    .setColor(0x64748b)
    .setTitle(
      s.kind === "wild"
        ? "Wild Battle · " + s.enemy
        : s.mode === "ranked"
          ? "Ranked Duel"
          : "Ninja Duel",
    )
    .setDescription(s.log || "Battle started.")
    .addFields(
      ...names.map((name, i) => ({
        name: withEmoji(s.elements?.[i], name),
        value:
          "HP · " +
          s.hp[i] +
          " / " +
          (s.maxHp?.[i] ?? (s.kind === "wild" && i === 1 ? 60 : 100)) +
          "\nEnergy · " +
          s.energy[i] +
          (s.levels?.[i] ? "\nLevel · " + s.levels[i] : ""),
        inline: true,
      })),
      { name: "Turn", value: status, inline: true },
      { name: "Effects", value: effects },
      ...(s.enemyAI
        ? [
            {
              name: "Enemy intent",
              value:
                s.enemyAI.intent === "charge" && s.enemySignature
                  ? "Charging " + s.enemySignature.name
                  : s.enemyAI.intent,
            },
          ]
        : []),
    )
    .setFooter({ text: "Round " + (s.order?.round ?? s.version + 1) });
}
