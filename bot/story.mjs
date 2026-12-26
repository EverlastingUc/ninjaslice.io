// Chapter thresholds are presentation gates based on lifetime battle wins.
export const chapters = Object.freeze([
  {
    title: "The First Dragon",
    wins: 0,
    text: "Before the villages existed, the Mythical Dragon formed the Primordial Core. From its essence it created eight elemental Guardians and two base Guardians, Fairy and Dark. Their duty was to protect the earth.",
  },
  {
    title: "The Ten Guardians",
    wins: 3,
    text: "Leviathan guided the waters, Phoenix tempered the volcanoes, Worldtreant sheltered life and Raiju drew storms away from settlements. Cryodrake, Behemoth, Roc and Wyrm guarded ice, stone, sky and metal. Seraph restored life while Revenant absorbed corruption.",
  },
  {
    title: "The Human Who Wanted More",
    wins: 5,
    text: "Aetherion found the records of the Primordial Core in the Old Temple. He captured lesser dragons and borrowed their essence until no ordinary warrior could stand against him.",
  },
  {
    title: "The Capture",
    wins: 8,
    text: "Aetherion trapped the Guardians in their shrines and bound Fairy and Dark. He placed Dragon's Tooth on the central altar, intending to summon the Mythical Dragon and claim its power.",
  },
  {
    title: "Primordial Judgment",
    wins: 10,
    text: "The Dragon awoke. One strike broke Aetherion's summoned forces and shattered his armor. Where the captured essences collided with the Dragon's power, strange Adamant Plates crystallized.",
  },
  {
    title: "Moonveil Eclipse",
    wins: 12,
    text: "Aetherion survived and studied the plates. He separated Astral Essence from Void Essence and created the Moonveil Eclipse and Voidbound Eclipse forms. Each transformation eroded his memories.",
  },
  {
    title: "The Ruin of the Villages",
    wins: 15,
    text: "Aetherion returned to the sealed Guardians and bound them to his will. Floods reached Aquamarine, volcanoes shook Flamecrest and the skies above the villages fractured. The Masters could no longer reach their Guardians.",
  },
  {
    title: "Eternal Severance",
    wins: 18,
    text: "The Dragon returned to the suffering world. Its signature move broke the control seals, killing the Guardians' physical bodies. Their essence escaped into their shrines, preserving memories within their relics.",
  },
  {
    title: "The Fallen Forms",
    wins: 20,
    text: "The Guardians' remaining essence grew new bodies bearing scars of the old war. Leviathan carried Adamant chains, Seraph a dark seal and Revenant a bright scar. Their relics held the memories needed for revival.",
  },
  {
    title: "The Masters' Oath",
    wins: 23,
    text: "Eight Masters swore to guard the elemental shrines, preserve their history and test wandering Samurai. The Fairy and Dark shrines received separate seals. Ten pillars remained at Dragon Shrine.",
  },
  {
    title: "The Dragon Shrine",
    wins: 26,
    text: "At Stone Altar, ore was gathered. At Ember Brazier it was smelted, and Healing Falls cooled the forged metal. Old Temple preserved Dragon's Tooth. The eight outer pillars and two central pillars waited for the ritual.",
  },
  {
    title: "The Plates Remember",
    wins: 30,
    text: "The Dragon's memories revealed that Aetherion had hidden part of his consciousness inside the Adamant Plates. If the scattered plates were joined, he might return. The history of the world was still unfinished.",
  },
]);
export function storyChapter(number, wins) {
  if (!Number.isInteger(number) || number < 1 || number > chapters.length)
    return null;
  const chapter = chapters[number - 1];
  return wins >= chapter.wins ? chapter : null;
}
