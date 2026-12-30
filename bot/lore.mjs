import { regions, elements } from "./world-data.mjs";

// Dialogue and codex entries are presentation only and grant no items or stats.
export const masterTopics = Object.freeze({
  introduction:
    "I keep the traditions of {village} alive. Observe your opponent before you strike. A Samurai who learns the rhythm of battle can survive the shrine.",
  history:
    "We eight Masters swore to protect the elemental shrines after the Guardians fell. Aetherion once bound their power to his will. Their relics still carry memories of that war.",
  trial:
    "The Guardian waits at the sanctuary. Travel there and use /world challenge for this element. Watch your HP and save your supplies for the turns when you need them.",
});
const masterGreetings = Object.freeze({
  water:
    "The tide never wastes a movement. Watch the current, then strike when the opening appears.",
  fire: "A flame needs control. Spend all your strength too early and you will leave yourself exposed.",
  grass:
    "A forest survives through patience. Guard, observe, and choose the moment to act.",
  electric:
    "Lightning is swift, but timing decides where it lands. Read the enemy's next move.",
  ice: "Ice holds its shape under pressure. Keep your guard steady when the battle turns cold.",
  rock: "Stone endures by meeting force with discipline. Do not abandon your guard without a reason.",
  flying:
    "The sky rewards those who read the wind. Watch the enemy before committing to an attack.",
  steel:
    "A blade is only as good as its tempering. Prepare your supplies and fight with precision.",
});
export const essenceEntries = Object.freeze({
  primordial: {
    name: "Primordial Core",
    text: "The Mythical Dragon formed the Primordial Core before the villages existed. From its essence came the eight elemental Guardians and the two base Guardians, Fairy and Dark. The Dragon is Mythical, a distinct rarity.",
  },
  dragon: {
    name: "Dragon Essence",
    text: "The Dragon's primordial power is connected to the Core and the Guardians' creation. Aetherion tried to claim it by summoning the Dragon with Dragon's Tooth. The Dragon broke his summoned forces in one strike. Dragon's Tooth is a ritual relic, not Dragon Essence itself.",
  },
  astral: {
    name: "Astral Essence",
    text: "Aetherion separated Astral Essence from Void Essence after studying the Adamant Plates. He used it to develop Moonveil Eclipse. The transformation came at the cost of his memories.",
  },
  void: {
    name: "Void Essence",
    text: "Aetherion isolated Void Essence while studying the plates. It became the basis of Voidbound Eclipse. Each transformation eroded his memories, leaving his intentions harder to recover.",
  },
  adamant: {
    name: "Adamant Plates",
    text: "Plates crystallized where captured elemental essences collided with the Dragon's power. Aetherion hid part of his consciousness inside them. Joining scattered plates could allow him to return.",
  },
  eclipse: {
    name: "Moonveil Eclipse",
    text: "Aetherion developed this form using Astral Essence. It is distinct from Voidbound Eclipse, which came from Void Essence. Both transformations eroded his memories.",
  },
  relics: {
    name: "Guardian Relics",
    text: "When the Dragon broke Aetherion's control seals, the Guardians lost their physical bodies. Their essence returned to the shrines, preserving memories in relics. The eight outer pillars and two central pillars at Dragon Shrine remember the elemental and base Guardians.",
  },
  ritual: {
    name: "Dragon Shrine Ritual",
    text: "The shrine has eight outer pillars and two central pillars for Fairy and Dark. A solo Dragon challenge requires an open event, Kage rank, a Samurai Sword, all eight elemental relics, Fairy and Dark relics, Dragon's Tooth, five Field Tonics and two Focus Draughts.",
  },
});
export function masterDialogue(element, topic = "introduction") {
  if (!elements.includes(element) || !Object.hasOwn(masterTopics, topic))
    return null;
  const r = regions[element];
  return {
    embeds: [
      {
        title: "Master of " + element[0].toUpperCase() + element.slice(1),
        description:
          "“" +
          (topic === "introduction"
            ? masterGreetings[element] +
              " I guard the traditions of " +
              r.name +
              "."
            : masterTopics[topic].replace("{village}", r.name)) +
          "”",
        fields: [
          { name: "Guardian", value: r.guardian, inline: true },
          { name: "Sanctuary", value: r.places[2], inline: true },
        ],
      },
    ],
    allowedMentions: { parse: [] },
  };
}
export function essenceEntry(key) {
  if (!Object.hasOwn(essenceEntries, key)) return null;
  const entry = essenceEntries[key];
  return {
    embeds: [{ title: entry.name, description: entry.text }],
    allowedMentions: { parse: [] },
  };
}
