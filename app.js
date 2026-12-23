"use strict";
const villages = [
  { name: "Aquamarine", element: "Water", tone: "#22639b" },
  { name: "Flamecrest", element: "Fire", tone: "#a6422c" },
  { name: "Voltaris", element: "Electric", tone: "#7151a7" },
  { name: "Verdantia", element: "Grass", tone: "#347248" },
];
const guides = ["Aiko", "Mira", "Sora"];
const fighters = ["Ren", "Kai", "Hayato"];
const storageKey = "ninjaslice.profile.v1";
let player = null;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (
    saved &&
    typeof saved.name === "string" &&
    villages.some((v) => v.name === saved.village) &&
    guides.includes(saved.guide) &&
    fighters.includes(saved.fighter)
  )
    player = saved;
} catch {}
let view = "hub",
  step = 0,
  draft = { name: "", village: "", guide: "", fighter: "" },
  battle = null,
  notice = "";
const app = document.getElementById("app");
function persistPlayer() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(player));
  } catch {
    notice = "Browser storage unavailable. Progress lasts for this session.";
  }
}
function escapeHtml(s) {
  return String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
function navigateTo(v) {
  view = v;
  notice = "";
  render();
}
function button(label, action, className = "") {
  return (
    '<button class="' +
    className +
    '" data-action="' +
    action +
    '">' +
    label +
    "</button>"
  );
}
function renderNotice() {
  return notice
    ? '<p class="log" role="status">' + escapeHtml(notice) + "</p>"
    : "";
}
function hub() {
  if (!player)
    return (
      '<section class="hero"><p class="eyebrow">MULTIPLAYER RPG CONCEPT</p><h1>NinjaSlice RPG</h1><p class="muted">Select a starting village and companions to create a profile.</p><div class="actions">' +
      button("Create profile", "start", "primary") +
      '</div></section><section class="grid">' +
      villages
        .map(
          (v) =>
            '<article class="card"><span class="element" style="--tone:' +
            v.tone +
            '">' +
            v.element +
            "</span><h3>" +
            v.name +
            '</h3><p class="muted">Starting village</p></article>',
        )
        .join("") +
      "</section>"
    );
  const v = villages.find((v) => v.name === player.village),
    xp = Number(player.xp) || 0,
    level = 1 + Math.floor(xp / 100);
  return (
    '<section class="hero"><p class="eyebrow">PLAYER DASHBOARD</p><h1>Welcome, ' +
    escapeHtml(player.name) +
    '</h1><p class="muted">' +
    v.name +
    " · " +
    v.element +
    ' ninja</p><div class="stats"><div class="stat"><strong>' +
    level +
    '</strong><span>Level</span></div><div class="stat"><strong>' +
    xp +
    '</strong><span>XP</span></div><div class="stat"><strong>' +
    Number(player.wins || 0) +
    '</strong><span>Wins</span></div></div><div class="bar"><div class="fill" style="width:' +
    (xp % 100) +
    '%"></div></div></section><h2>Game modes</h2><div class="grid"><article class="card"><p class="eyebrow">PVE</p><h3>Wild Battle</h3><p class="muted">Fight a randomly generated opponent and earn XP.</p>' +
    button("Start wild battle", "wild", "primary") +
    '</article><article class="card"><p class="eyebrow">PLAYER VS PLAYER</p><h3>Duel</h3><p class="muted">Online matchmaking is planned.</p><button disabled>Unavailable in this prototype</button></article><article class="card"><p class="eyebrow">PROGRESSION</p><h3>Rewards</h3><p class="muted">Claim periodic XP rewards.</p>' +
    button("View rewards", "rewards") +
    "</article></div>"
  );
}
function setup() {
  let body = "";
  if (step === 0)
    body =
      '<label>Player name<input id="name" maxlength="24" value="' +
      escapeHtml(draft.name) +
      '" placeholder="Enter your ninja name"></label>' +
      button("Choose village", "nameNext", "primary");
  if (step === 1)
    body =
      '<div class="grid">' +
      villages
        .map(
          (v) =>
            '<button class="card ' +
            (draft.village === v.name ? "selected" : "") +
            '" data-action="village" data-value="' +
            v.name +
            '"><span class="element" style="--tone:' +
            v.tone +
            '">' +
            v.element +
            "</span><h3>" +
            v.name +
            "</h3></button>",
        )
        .join("") +
      '</div><p class="muted section">Your starting element is permanent. Other unlock methods are planned.</p>' +
      button("Choose companions", "villageNext", "primary");
  if (step === 2)
    body =
      '<h3>Female guide</h3><div class="actions">' +
      guides
        .map(
          (n) =>
            '<button class="' +
            (draft.guide === n ? "selected" : "") +
            '" data-action="guide" data-value="' +
            n +
            '">' +
            n +
            "</button>",
        )
        .join("") +
      '</div><h3 class="section">Male fighter</h3><div class="actions">' +
      fighters
        .map(
          (n) =>
            '<button class="' +
            (draft.fighter === n ? "selected" : "") +
            '" data-action="fighter" data-value="' +
            n +
            '">' +
            n +
            "</button>",
        )
        .join("") +
      '</div><div class="actions">' +
      button("Finish setup", "finish", "primary") +
      "</div>";
  return (
    '<section class="hero"><p class="eyebrow">SETUP · ' +
    (step + 1) +
    " / 3</p><h2>" +
    ["Name your ninja", "Choose your village", "Choose companions"][step] +
    "</h2>" +
    body +
    renderNotice() +
    '<div class="actions">' +
    button("Back", "back") +
    "</div></section>"
  );
}
function profile() {
  if (!player) return hub();
  return (
    '<section class="hero"><p class="eyebrow">PLAYER PROFILE</p><h1>' +
    escapeHtml(player.name) +
    "</h1><p>" +
    escapeHtml(player.village) +
    " · " +
    escapeHtml(player.guide) +
    " (guide) · " +
    escapeHtml(player.fighter) +
    ' (fighter)</p><p class="muted">XP ' +
    Number(player.xp || 0) +
    " · Wins " +
    Number(player.wins || 0) +
    '</p><div class="actions">' +
    button("Return to dashboard", "hub") +
    "</div></section>"
  );
}
const periods = {
  daily: 86400000,
  weekly: 604800000,
  monthly: 2592000000,
  yearly: 31536000000,
};
function rewards() {
  return (
    '<section class="hero"><p class="eyebrow">PROGRESSION</p><h2>Rewards</h2><p class="muted">Monthly and yearly rewards use rolling 30-day and 365-day intervals in this prototype.</p></section><div class="grid">' +
    Object.keys(periods)
      .map((p) => {
        const ready = Date.now() - (player.claims?.[p] || 0) >= periods[p];
        return (
          '<article class="card"><h3>' +
          p[0].toUpperCase() +
          p.slice(1) +
          '</h3><p class="muted">' +
          (ready ? "Available" : "Already claimed") +
          '</p><button data-action="claim" data-value="' +
          p +
          '" ' +
          (ready ? "" : "disabled") +
          ">Claim 20 XP</button></article>"
        );
      })
      .join("") +
    "</div>" +
    renderNotice() +
    '<div class="actions">' +
    button("Return to dashboard", "hub") +
    "</div>"
  );
}
function wild() {
  battle = {
    enemy: ["Mist Wolf", "Stone Rogue", "Ember Shade", "Forest Wisp"][
      Math.floor(Math.random() * 4)
    ],
    hp: 60,
    me: 100,
    log: "A wild opponent appeared.",
    done: false,
  };
  navigateTo("battle");
}
function battleView() {
  return (
    '<section class="hero"><p class="eyebrow">WILD BATTLE</p><h2>' +
    escapeHtml(battle.enemy) +
    "</h2><p>Opponent HP · " +
    battle.hp +
    '/60</p><div class="bar"><div class="fill" style="width:' +
    (battle.hp / 60) * 100 +
    '%"></div></div><p>Your HP · ' +
    battle.me +
    '/100</p><div class="bar"><div class="fill" style="width:' +
    battle.me +
    '%"></div></div><div class="actions">' +
    (battle.done
      ? button("Return to dashboard", "hub", "primary")
      : button("Attack", "attack", "primary") + button("Retreat", "hub")) +
    '</div><div class="log">' +
    escapeHtml(battle.log) +
    "</div></section>"
  );
}
function render() {
  app.innerHTML =
    view === "setup"
      ? setup()
      : view === "profile"
        ? profile()
        : view === "rewards" && player
          ? rewards()
          : view === "battle" && battle
            ? battleView()
            : hub();
  document.getElementById("profileButton").textContent = player
    ? "Profile"
    : "Account";
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-action]");
  if (!b) return;
  const a = b.dataset.action,
    v = b.dataset.value;
  notice = "";
  if (a === "start") {
    step = 0;
    draft = { name: "", village: "", guide: "", fighter: "" };
    navigateTo("setup");
  } else if (a === "nameNext") {
    draft.name = document.getElementById("name").value.trim();
    if (!draft.name) notice = "Enter a player name first.";
    else step = 1;
    render();
  } else if (a === "village" || a === "guide" || a === "fighter") {
    draft[a] = v;
    render();
  } else if (a === "villageNext") {
    if (!draft.village) notice = "Select a village first.";
    else step = 2;
    render();
  } else if (a === "finish") {
    if (!draft.guide || !draft.fighter) {
      notice = "Choose both companions.";
      render();
      return;
    }
    player = { ...draft, xp: 0, wins: 0, claims: {} };
    persistPlayer();
    navigateTo("hub");
  } else if (a === "back") {
    if (step > 0) {
      step--;
      render();
    } else navigateTo("hub");
  } else if (a === "hub") navigateTo("hub");
  else if (a === "rewards") navigateTo("rewards");
  else if (a === "wild") wild();
  else if (
    a === "claim" &&
    player &&
    periods[v] &&
    Date.now() - (player.claims?.[v] || 0) >= periods[v]
  ) {
    player.claims ??= {};
    player.claims[v] = Date.now();
    player.xp += 20;
    persistPlayer();
    notice = "Reward claimed: 20 XP.";
    render();
  } else if (a === "attack" && battle && !battle.done) {
    const hit = 15 + Math.floor(Math.random() * 11);
    battle.hp = Math.max(0, battle.hp - hit);
    battle.log = "You dealt " + hit + " damage.";
    if (!battle.hp) {
      battle.done = true;
      player.xp += 30;
      player.wins++;
      persistPlayer();
      battle.log += " Victory. +30 XP.";
    } else {
      const hitBack = 8 + Math.floor(Math.random() * 9);
      battle.me = Math.max(0, battle.me - hitBack);
      battle.log += " Opponent dealt " + hitBack + " damage.";
      if (!battle.me) {
        battle.done = true;
        battle.log += " Defeat.";
      }
    }
    render();
  }
});
document.getElementById("profileButton").addEventListener("click", () => {
  if (player) navigateTo("profile");
  else {
    step = 0;
    navigateTo("setup");
  }
});
document
  .querySelector(".brand")
  .addEventListener("click", () => navigateTo("hub"));
render();
