import { pick } from "../types";

/** 오늘의 반 분위기. 수업 중 집중이 흐트러지는 빠르기와 모습이 달라진다. */
export type Day = { emoji: string; name: string; line: string; every: number; sleepy: number };
const days: Day[] = [
  { emoji: "☀️", name: "평범한 화요일", line: "오늘은 비교적 차분한 날이에요.", every: 3.2, sleepy: 0.4 },
  { emoji: "🌧️", name: "비 오는 월요일", line: "비가 와서 아이들이 자꾸 졸려 해요.", every: 2.7, sleepy: 0.8 },
  { emoji: "🎒", name: "현장학습 전날", line: "내일이 현장학습이라 다들 들떠 있어요.", every: 2.3, sleepy: 0.1 },
  { emoji: "❄️", name: "첫눈 오는 날", line: "창밖에 첫눈이 와서 눈길이 자꾸 밖으로 가요.", every: 2.4, sleepy: 0.15 },
  { emoji: "🏃", name: "운동회 다음 날", line: "어제 운동회를 해서 다들 피곤해요.", every: 2.7, sleepy: 0.75 },
];
export const todayOf = (mem: Record<string, unknown>) => (mem.day ??= pick(days)) as Day;

export type Bar = { parts: number[]; fill: number; len?: number };
export type Question = {
  ask: string;
  options: { bars?: Bar[]; text: string; ok: boolean; why: string }[];
};
const eq = (n: number) => Array<number>(n).fill(1);

/** 수업 중 손 든 아이의 질문. 보기마다 칠판에 그릴 그림이 다르다. */
export const questions: Question[] = [
  {
    ask: "3이 2보다 크니까 1/3이 1/2보다 큰 거죠?",
    options: [
      { bars: [{ parts: eq(2), fill: 1 }, { parts: eq(3), fill: 1 }], text: "같은 길이 띠를 2칸, 3칸으로 나눠 비교한다", ok: true, why: "\"아, 많이 나눌수록 한 칸이 작아지네요!\"" },
      { bars: [{ parts: eq(2), fill: 1, len: 0.55 }, { parts: eq(3), fill: 1 }], text: "길이가 다른 띠 두 개로 비교한다", ok: false, why: "전체 크기가 달라서 1/3이 더 커 보였어요." },
      { text: "\"분모가 크면 작은 거야. 그냥 외우자\"", ok: false, why: "고개는 끄덕였지만 왜 그런지는 몰라요." },
    ],
  },
  {
    ask: "1/5 + 2/5는 왜 3/10이 아니에요?",
    options: [
      { bars: [{ parts: eq(5), fill: 3 }], text: "5칸 띠에 1칸, 2칸을 이어서 칠한다", ok: true, why: "\"칸 크기는 그대로고 칠한 칸만 늘었네요!\"" },
      { bars: [{ parts: eq(10), fill: 3 }], text: "10칸 띠에 3칸을 칠한다", ok: false, why: "\"어? 그럼 3/10이 맞는 거 아니에요?\"" },
      { text: "\"규칙이 원래 그래\"", ok: false, why: "질문한 아이가 조용히 손을 내렸어요." },
    ],
  },
  {
    ask: "네 조각이면 한 조각은 다 1/4이에요?",
    options: [
      { bars: [{ parts: eq(4), fill: 1 }, { parts: [1, 3, 2, 2], fill: 1 }], text: "똑같이 나눈 것과 아닌 것을 나란히 보여 준다", ok: true, why: "\"똑같이 나눠야 1/4이구나!\"" },
      { bars: [{ parts: [1, 3, 2, 2], fill: 1 }], text: "크기가 다른 네 조각만 그린다", ok: false, why: "아이들이 아무렇게나 나눠도 된다고 생각했어요." },
      { text: "\"그건 작년에 배웠잖아\"", ok: false, why: "아이 얼굴이 빨개졌어요. 다시 묻기 어려워졌어요." },
    ],
  },
  {
    ask: "2/4랑 1/2은 숫자가 다른데 같은 크기예요?",
    options: [
      { bars: [{ parts: eq(4), fill: 2 }, { parts: eq(2), fill: 1 }], text: "같은 길이 띠 두 개를 위아래로 놓는다", ok: true, why: "\"칠한 데가 딱 맞아요!\"" },
      { bars: [{ parts: eq(4), fill: 2, len: 0.6 }, { parts: eq(2), fill: 1 }], text: "길이가 다른 띠 두 개를 놓는다", ok: false, why: "칠한 길이가 달라 더 헷갈렸어요." },
      { text: "\"5학년 되면 배워\"", ok: false, why: "궁금했던 마음이 식어 버렸어요." },
    ],
  },
];

export type Quarrel = {
  place: string;
  a: { name: string; look: number; lines: string[] };
  b: { name: string; look: number; lines: string[] };
  order: string[];
  blame: string;
};
export const quarrels: Quarrel[] = [
  {
    place: "운동장에서 공 때문에 다퉜어요",
    a: { name: "도윤", look: 0, lines: ["제가 먼저 공을 잡고 있었어요.", "시우가 공을 확 가져갔어요.", "그래서 화가 나서 밀었어요."] },
    b: { name: "시우", look: 2, lines: ["빌려 달라고 말했어요.", "대답이 없어서 그냥 가져갔어요.", "그랬더니 갑자기 밀었어요."] },
    order: ["도윤이가 공을 가지고 놀았다", "시우가 빌려 달라고 했지만 대답이 없었다", "시우가 공을 가져갔다", "도윤이가 시우를 밀었다"],
    blame: "\"민 사람이 잘못이네. 도윤이가 사과해\"",
  },
  {
    place: "교실에서 그림 때문에 다퉜어요",
    a: { name: "서아", look: 1, lines: ["제 그림을 보여 줬어요.", "하린이가 보자마자 웃었어요.", "놀리는 줄 알고 필통을 던졌어요."] },
    b: { name: "하린", look: 3, lines: ["그림이 귀여워서 웃은 거예요.", "서아가 제 필통을 던졌어요.", "아끼던 연필이 부러져서 울었어요."] },
    order: ["서아가 그림을 보여 줬다", "하린이가 그림을 보고 웃었다", "서아가 필통을 던졌다", "연필이 부러져 하린이가 울었다"],
    blame: "\"물건 던진 사람이 잘못이지. 서아가 사과해\"",
  },
  {
    place: "모둠 활동을 하다 다퉜어요",
    a: { name: "준우", look: 4, lines: ["같이 종이 탑을 만들기로 했어요.", "지안이가 자꾸 자리에 없었어요.", "그래서 넌 빠지라고 했어요."] },
    b: { name: "지안", look: 5, lines: ["풀을 찾으러 다녀온 거예요.", "왔더니 저보고 빠지래요.", "속상해서 탑을 무너뜨렸어요."] },
    order: ["둘이 종이 탑을 만들기로 했다", "지안이가 풀을 찾으러 갔다", "준우가 \"넌 빠져\"라고 했다", "지안이가 탑을 무너뜨렸다"],
    blame: "\"탑을 무너뜨린 지안이가 잘못했네. 사과해\"",
  },
];

export type Paper = { q: string; a: string; ok: boolean; fix?: string };
export type Mistake = { name: string; plan: string; wrong: Paper[] };
/** 그날 반 아이들이 많이 하는 실수 */
export const mistakes: Mistake[] = [
  {
    name: "분모끼리도 더했어요",
    plan: "띠 그림으로, 더해도 한 칸의 크기는 그대로인 걸 다시 보여 주기",
    wrong: [
      { q: "1/4 + 2/4", a: "3/8", ok: false, fix: "3/4" },
      { q: "2/7 + 3/7", a: "5/14", ok: false, fix: "5/7" },
      { q: "1/6 + 4/6", a: "5/12", ok: false, fix: "5/6" },
    ],
  },
  {
    name: "분모가 크면 큰 수라고 생각했어요",
    plan: "같은 길이 띠를 접어, 많이 나눌수록 한 칸이 작아지는 걸 해 보기",
    wrong: [
      { q: "1/3과 1/5 중 큰 수", a: "1/5", ok: false, fix: "1/3" },
      { q: "1/2과 1/8 중 큰 수", a: "1/8", ok: false, fix: "1/2" },
      { q: "1/4과 1/6 중 큰 수", a: "1/6", ok: false, fix: "1/4" },
    ],
  },
  {
    name: "1을 분수로 바꾸지 못했어요",
    plan: "1은 5칸 중 5칸처럼 '전부 칠한 띠'인 걸 다시 해 보기",
    wrong: [
      { q: "1 - 2/5", a: "2/5", ok: false, fix: "3/5" },
      { q: "1 - 3/7", a: "3/7", ok: false, fix: "4/7" },
      { q: "1 - 1/4", a: "1/4", ok: false, fix: "3/4" },
    ],
  },
];
export const rightPapers: Paper[] = [
  { q: "1/5 + 3/5", a: "4/5", ok: true },
  { q: "2/9 + 5/9", a: "7/9", ok: true },
  { q: "6/7 - 2/7", a: "4/7", ok: true },
  { q: "1 - 3/8", a: "5/8", ok: true },
  { q: "1/2과 1/7 중 큰 수", a: "1/2", ok: true },
  { q: "5/6 - 4/6", a: "1/6", ok: true },
  { q: "1/3과 1/9 중 큰 수", a: "1/3", ok: true },
  { q: "3/8 + 4/8", a: "7/8", ok: true },
];
