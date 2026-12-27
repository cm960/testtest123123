import { pick, shuffle, type StageProps } from "../types";

export const species = {
  abalone: { label: "전복", icon: "🐚", tool: "빗창", hint: "납작한 껍데기 가장자리에 작은 구멍이 줄지어 보여요." },
  conch: { label: "소라", icon: "🐌", tool: "장갑", hint: "돌밭 사이로 뾰족한 나선형 껍데기가 보여요." },
  urchin: { label: "성게", icon: "✺", tool: "집게", hint: "해조류 아래에 짙은 가시가 삐죽삐죽 보여요." },
  cucumber: { label: "해삼", icon: "〰", tool: "장갑", hint: "그늘진 모래 위에 길쭉하고 울퉁불퉁한 몸이 보여요." },
} as const;

export type Catch = keyof typeof species;
export const kinds = Object.keys(species) as Catch[];

const conditions = [
  { weather: "맑음", waves: "잔잔함", current: "약함", temperature: "17℃", open: true },
  { weather: "구름 조금", waves: "낮음", current: "약함", temperature: "14℃", open: true },
  { weather: "바람이 강해지는 중", waves: "높아지는 중", current: "강함", temperature: "15℃", open: false },
] as const;

export const grounds = [
  { name: "검은여", x: 22, y: 61, terrain: "현무암 바위밭" },
  { name: "잘피골", x: 49, y: 33, terrain: "해초가 우거진 골짜기" },
  { name: "모래곶", x: 79, y: 59, terrain: "모래와 자갈이 섞인 바닥" },
] as const;

export type DiveDay = {
  conditions: (typeof conditions)[number];
  clarity: number[];
  reef: (Catch | null)[];
  ground: number;
  postponed: boolean;
  found: Catch[];
  bag: Catch[];
};

export const seaDay = (mem: StageProps["mem"]) => mem.haenyeo as DiveDay;

export function createSeaDay(): DiveDay {
  return {
    conditions: pick([...conditions]),
    clarity: shuffle([82, 61, 39]),
    reef: shuffle([...kinds, null, null]),
    ground: 0,
    postponed: false,
    found: [],
    bag: [],
  };
}
