export type PalSkill = {
  level: number;
  name: string;
  element: string;
  power: number;
};

export type PalRecord = {
  id: string;
  name: string;
  nameEn: string;
  unnamed: boolean;
  dex: number;
  suffix: string;
  elements: string[];
  rank: number;
  male: number;
  hp: number;
  melee: number;
  shot: number;
  defense: number;
  work: Record<string, number>;
  innate: string[];
  pool: boolean;
  nocturnal: boolean;
  size: string;
  rarity: number;
  food: number;
  stomach: number;
  saddle: boolean;
  travel: string;
  partnerTitle: string;
  partnerText: string;
  skills: PalSkill[];
};

export type PassiveEffect = {
  stat: "attack" | "defense" | "hp" | "work" | "move" | "element" | "satiety" | "san" | "stamina" | "cooldown" | "breed";
  value: number;
  target: "self" | "trainer";
  element?: string;
};

export type PassiveRecord = {
  id: string;
  name: string;
  nameEn: string;
  unnamed: boolean;
  rank: number;
  aliases: string[];
  effects: PassiveEffect[];
  /** 结构化效果是空的，数字从同版本说明文字核对后补上。 */
  filled: boolean;
  note: string | null;
};

export type ComboRecord = {
  parents: string[];
  children: string[];
};
