// Stable visual identity and placement, independent of gameplay professions.
export type Character = { id: string; frame: number; name: string; hu: string; en: string; at?: readonly [number, number]; dialogue: readonly [string,string] }
export const characters: readonly Character[] = [
  {
    "id": "visitor-kael",
    "frame": 0,
    "name": "Kael",
    "hu": "vadász",
    "en": "hunter",
    "at": [
      2,
      3
    ],
    "dialogue": [
      "A tisztáson csendben járj.",
      "Walk quietly in the glade."
    ]
  },
  {
    "id": "villager-lina",
    "frame": 1,
    "name": "Lina",
    "hu": "erdőjáró",
    "en": "ranger",
    "dialogue": [
      "",
      ""
    ]
  },
  {
    "id": "villager-borin",
    "frame": 2,
    "name": "Borin",
    "hu": "favágó",
    "en": "woodcutter",
    "dialogue": [
      "",
      ""
    ]
  },
  {
    "id": "villager-anna",
    "frame": 3,
    "name": "Anna",
    "hu": "gazda",
    "en": "farmer",
    "dialogue": [
      "",
      ""
    ]
  },
  {
    "id": "visitor-pip",
    "frame": 4,
    "name": "Pip",
    "hu": "földműves",
    "en": "farmhand",
    "at": [
      5,
      3
    ],
    "dialogue": [
      "A növényeknek időre van szükségük.",
      "Plants need time."
    ]
  },
  {
    "id": "smith",
    "frame": 5,
    "name": "Bram",
    "hu": "kovács",
    "en": "blacksmith",
    "dialogue": [
      "",
      ""
    ]
  },
  {
    "id": "cook",
    "frame": 6,
    "name": "Mira",
    "hu": "szakács",
    "en": "cook",
    "dialogue": [
      "",
      ""
    ]
  },
  {
    "id": "merchant",
    "frame": 7,
    "name": "Orin",
    "hu": "kereskedő",
    "en": "merchant",
    "dialogue": [
      "",
      ""
    ]
  },
  {
    "id": "visitor-seryn",
    "frame": 8,
    "name": "Seryn",
    "hu": "misztikus",
    "en": "mystic",
    "at": [
      10,
      2
    ],
    "dialogue": [
      "A csillagok ma tisztán látszanak.",
      "The stars are clear today."
    ]
  },
  {
    "id": "visitor-ivo",
    "frame": 9,
    "name": "Ivo",
    "hu": "tanonc",
    "en": "apprentice",
    "at": [
      13,
      3
    ],
    "dialogue": [
      "Mindig akad valami új, amit megtanulhatok.",
      "There is always something new to learn."
    ]
  },
  {
    "id": "visitor-thalen",
    "frame": 10,
    "name": "Thalen",
    "hu": "druida",
    "en": "druid",
    "at": [
      14,
      5
    ],
    "dialogue": [
      "Az erdőben mindennek helye van.",
      "Everything has its place in the forest."
    ]
  },
  {
    "id": "visitor-elara",
    "frame": 11,
    "name": "Elara",
    "hu": "harcos",
    "en": "warrior",
    "at": [
      2,
      7
    ],
    "dialogue": [
      "Egy jó felszereléshez gondos munka kell.",
      "Good equipment takes careful work."
    ]
  },
  {
    "id": "visitor-corin",
    "frame": 12,
    "name": "Corin",
    "hu": "pajzshordozó",
    "en": "shield bearer",
    "at": [
      4,
      7
    ],
    "dialogue": [
      "Vigyázz magadra az erdőben.",
      "Take care in the forest."
    ]
  },
  {
    "id": "visitor-vex",
    "frame": 13,
    "name": "Vex",
    "hu": "vándor",
    "en": "wanderer",
    "at": [
      13,
      7
    ],
    "dialogue": [
      "Néha a mellékutak érdekesebbek.",
      "Sometimes the side paths are more interesting."
    ]
  },
  {
    "id": "visitor-sora",
    "frame": 14,
    "name": "Sora",
    "hu": "szerzetes",
    "en": "monk",
    "at": [
      14,
      10
    ],
    "dialogue": [
      "A türelem is gyakorlás.",
      "Patience is practice too."
    ]
  },
  {
    "id": "visitor-fenn",
    "frame": 15,
    "name": "Fenn",
    "hu": "bárd",
    "en": "bard",
    "at": [
      2,
      10
    ],
    "dialogue": [
      "Minden utazásból lehet egy dal.",
      "Every journey can become a song."
    ]
  },
  {
    "id": "visitor-mossan",
    "frame": 16,
    "name": "Mossan",
    "hu": "falubölcs",
    "en": "village elder",
    "at": [
      3,
      14
    ],
    "dialogue": [
      "Mohafalva szívesen lát.",
      "Moss village welcomes you."
    ]
  },
  {
    "id": "visitor-rin",
    "frame": 17,
    "name": "Rin",
    "hu": "felderítő",
    "en": "scout",
    "at": [
      5,
      14
    ],
    "dialogue": [
      "A falu szélén jó a kilátás.",
      "There is a fine view at the edge of town."
    ]
  },
  {
    "id": "visitor-calix",
    "frame": 18,
    "name": "Calix",
    "hu": "alkimista",
    "en": "alchemist",
    "at": [
      10,
      15
    ],
    "dialogue": [
      "A legegyszerűbb alapanyag is érdekes.",
      "Even the simplest ingredient is interesting."
    ]
  },
  {
    "id": "visitor-luma",
    "frame": 19,
    "name": "Luma",
    "hu": "lámpásőr",
    "en": "lantern keeper",
    "at": [
      13,
      14
    ],
    "dialogue": [
      "Sötétedéskor jól jön egy lámpás.",
      "A lantern is useful after dark."
    ]
  },
  {
    "id": "visitor-orris",
    "frame": 20,
    "name": "Orris",
    "hu": "néma őr",
    "en": "silent guardian",
    "at": [
      15,
      13
    ],
    "dialogue": [
      "…",
      "…"
    ]
  },
  {
    "id": "visitor-nyra",
    "frame": 21,
    "name": "Nyra",
    "hu": "erdőjáró",
    "en": "forest-touched",
    "at": [
      2,
      15
    ],
    "dialogue": [
      "Szeretem a vadvirágokat.",
      "I love wildflowers."
    ]
  },
  {
    "id": "visitor-haru",
    "frame": 22,
    "name": "Haru",
    "hu": "szentélyőr",
    "en": "shrine warden",
    "at": [
      6,
      2
    ],
    "dialogue": [
      "Köszöntöm az utazót.",
      "Greetings, traveler."
    ]
  },
  {
    "id": "visitor-vale",
    "frame": 23,
    "name": "Vale",
    "hu": "utazó",
    "en": "traveler",
    "at": [
      14,
      2
    ],
    "dialogue": [
      "Hosszú út van mögöttem.",
      "I have traveled a long way."
    ]
  },
  {
    "id": "visitor-talis",
    "frame": 24,
    "name": "Talis",
    "hu": "állatgondozó",
    "en": "beast keeper",
    "at": [
      6,
      13
    ],
    "dialogue": [
      "Az állatokkal türelmesen kell bánni.",
      "Animals need patience."
    ]
  }
]
export const characterById = Object.fromEntries(characters.map((c) => [c.id, c])) as Record<string, Character | undefined>
