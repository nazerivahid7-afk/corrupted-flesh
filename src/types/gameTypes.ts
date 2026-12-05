export type ClassId = 'vanguard' | 'stalker' | 'technomancer' | 'deadeye' | 'splicer';

export interface ClassDef {
  id: ClassId;
  name: string;
  role: string;
  color: number;
  awakenings: [string, string, string];
  skills: {
    key: string;
    name: string;
    mp: number;
    cd: number;
    dmgMult: number;
    radius: number;
    color: number;
    iconFrame: number;
  }[];
}

export interface GameItem {
  uid: string;
  name: string;
  slot: 'weapon' | 'armor' | 'core' | 'consumable';
  rarity: 'scrap' | 'military' | 'bio-forged' | 'aberrant';
  levelReq: number;
  enhance: number;
  sockets: number;
  atkBonus: number;
  defBonus: number;
  strBonus: number;
  vitBonus: number;
  scrapValue: number;
  count: number;
  iconColor: number;
  iconFrame: number;
}

export interface QuestStep {
  id: string;
  title: string;
  npcId: string;
  type: 'talk' | 'hunt' | 'boss';
  targetCount: number;
  progress: number;
  objective: string;
  rewardExp: number;
  rewardScrap: number;
  dialogue: { speaker: string; text: string }[];
}

export const CLASS_DEFS: Record<ClassId, ClassDef> = {
  vanguard: {
    id: 'vanguard',
    name: 'Vanguard',
    role: 'Heavy Breacher',
    color: 0xd9483b,
    awakenings: ['Ironclad', 'Siege Juggernaut', 'Dreadnought Titan'],
    skills: [
      { key: 'Q', name: 'Pneumatic Cleave', mp: 0, cd: 0.45, dmgMult: 1.0, radius: 75, color: 0xffaa44, iconFrame: 0 },
      { key: 'W', name: 'Rebar Shockwave', mp: 18, cd: 3.5, dmgMult: 1.85, radius: 135, color: 0xff5533, iconFrame: 1 },
      { key: 'E', name: 'Aegis Riot Slam', mp: 25, cd: 5.5, dmgMult: 2.3, radius: 150, color: 0xffcc22, iconFrame: 2 },
      { key: 'A', name: 'Iron-Flesh Surge', mp: 30, cd: 8.0, dmgMult: 1.4, radius: 110, color: 0x44ddff, iconFrame: 3 },
      { key: 'S', name: 'HEPHAESTUS Breaker', mp: 45, cd: 11.0, dmgMult: 3.4, radius: 190, color: 0xff2266, iconFrame: 4 }
    ]
  },
  stalker: {
    id: 'stalker',
    name: 'Stalker',
    role: 'Bio-Assassin',
    color: 0x9b4dca,
    awakenings: ['Nightcrawler', 'Flesh-Ripper', 'Wraith Protocol'],
    skills: [
      { key: 'Q', name: 'Serrated Slash', mp: 0, cd: 0.35, dmgMult: 0.95, radius: 68, color: 0xd966ff, iconFrame: 5 },
      { key: 'W', name: 'Neural Lacerate', mp: 16, cd: 3.0, dmgMult: 2.0, radius: 100, color: 0xbb33ff, iconFrame: 6 },
      { key: 'E', name: 'Phase Blink Strike', mp: 22, cd: 4.5, dmgMult: 2.4, radius: 120, color: 0x55ffff, iconFrame: 7 },
      { key: 'A', name: 'Toxin Cloud', mp: 28, cd: 7.0, dmgMult: 1.7, radius: 155, color: 0x44ff77, iconFrame: 8 },
      { key: 'S', name: 'Eviscerate Protocol', mp: 42, cd: 10.0, dmgMult: 3.6, radius: 165, color: 0xff2288, iconFrame: 9 }
    ]
  },
  technomancer: {
    id: 'technomancer',
    name: 'Technomancer',
    role: 'Arc-Caster',
    color: 0x29b6f6,
    awakenings: ['Spark-Weaver', 'Overload Magus', 'Singularity Archon'],
    skills: [
      { key: 'Q', name: 'Arc Discharge', mp: 0, cd: 0.5, dmgMult: 1.05, radius: 95, color: 0x44ddff, iconFrame: 10 },
      { key: 'W', name: 'Tesla Overload', mp: 20, cd: 3.2, dmgMult: 2.1, radius: 160, color: 0x2299ff, iconFrame: 11 },
      { key: 'E', name: 'Nanite Swarm', mp: 26, cd: 5.0, dmgMult: 2.2, radius: 175, color: 0x00ffaa, iconFrame: 12 },
      { key: 'A', name: 'EMP Pulse', mp: 32, cd: 7.5, dmgMult: 1.9, radius: 210, color: 0xffee44, iconFrame: 13 },
      { key: 'S', name: 'Core Meltdown', mp: 50, cd: 12.0, dmgMult: 3.8, radius: 230, color: 0xff3344, iconFrame: 14 }
    ]
  },
  deadeye: {
    id: 'deadeye',
    name: 'Deadeye',
    role: 'Wasteland Marksman',
    color: 0x66bb6a,
    awakenings: ['Outrider', 'Ballistic Hunter', 'Apex Rail-Sovereign'],
    skills: [
      { key: 'Q', name: 'Scrap-Slug Shot', mp: 0, cd: 0.4, dmgMult: 1.0, radius: 90, color: 0xffee55, iconFrame: 15 },
      { key: 'W', name: 'Piercing Rail-Bolt', mp: 18, cd: 3.2, dmgMult: 2.15, radius: 120, color: 0x33ffcc, iconFrame: 16 },
      { key: 'E', name: 'Incendiary Cluster', mp: 24, cd: 5.2, dmgMult: 2.25, radius: 165, color: 0xff6622, iconFrame: 17 },
      { key: 'A', name: 'Shrapnel Mine', mp: 28, cd: 6.5, dmgMult: 2.0, radius: 145, color: 0xffaa22, iconFrame: 18 },
      { key: 'S', name: 'Orbital Sabot Strike', mp: 46, cd: 11.5, dmgMult: 3.7, radius: 200, color: 0xff2244, iconFrame: 19 }
    ]
  },
  splicer: {
    id: 'splicer',
    name: 'Splicer',
    role: 'Bio-Medic & Summoner',
    color: 0xffca28,
    awakenings: ['Chem-Doc', 'Gene-Forger', 'Chimera Lord'],
    skills: [
      { key: 'Q', name: 'Corrosive Syringe', mp: 0, cd: 0.45, dmgMult: 0.95, radius: 80, color: 0x88ff44, iconFrame: 20 },
      { key: 'W', name: 'Bio-Serum Burst', mp: 22, cd: 4.0, dmgMult: 1.6, radius: 150, color: 0x33ff88, iconFrame: 21 },
      { key: 'E', name: 'Mutant Acid Nova', mp: 25, cd: 5.0, dmgMult: 2.1, radius: 165, color: 0xaaff22, iconFrame: 22 },
      { key: 'A', name: 'Adrenal Overdrive', mp: 30, cd: 8.0, dmgMult: 1.5, radius: 140, color: 0xffdd33, iconFrame: 23 },
      { key: 'S', name: 'Chimera Plague', mp: 48, cd: 11.0, dmgMult: 3.5, radius: 210, color: 0xcc33ff, iconFrame: 24 }
    ]
  }
};
