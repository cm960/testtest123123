import { pick, shuffle } from "../types";

type Mem = Record<string, unknown>;
export type Person = { name: string; age: number; female?: boolean; shirt: string };

/** 하루마다 약국 사정이 달라진다. rx=처방 수, sec=선반 점검 시간, extra=마감 때 세는 알약 */
const days = [
  { name: "감기 유행", emoji: "🤧", rx: 5, sec: 70, extra: 0 },
  { name: "비 오는 날", emoji: "🌧️", rx: 4, sec: 60, extra: 0 },
  { name: "손님 몰린 날", emoji: "👥", rx: 4, sec: 70, extra: 3 },
  { name: "평범한 하루", emoji: "🌿", rx: 4, sec: 70, extra: 0 },
];
export const todayOf = (mem: Mem) => (mem.pharmacyDay ??= pick(days)) as (typeof days)[number];

export type Med = { name: string; dose: string; info: string };
export type Rx = {
  who: Person;
  why: string;
  record: [string, string][];
  meds: Med[];
  bad: number | null;
  reason: string;
  call: string; // 의사와 통화한 뒤
};

const risky: Rx[] = [
  {
    who: { name: "박정호", age: 52, shirt: "#8FB8FF" },
    why: "기침과 열",
    record: [["알레르기", "없음"], ["먹는 약", "어제 산 종합감기약 (아세트아미노펜, 카페인)"]],
    meds: [
      { name: "기침약", dose: "1회 1알, 하루 3번", info: "성분: 덱스트로메토르판" },
      { name: "해열제", dose: "1회 1알, 하루 3번", info: "성분: 아세트아미노펜. 같은 성분을 겹쳐 먹으면 간에 무리가 가요." },
      { name: "위장약", dose: "1회 1알, 하루 3번", info: "성분: 레바미피드" },
    ],
    bad: 1,
    reason: "집에 있는 감기약과 성분이 겹쳐요.",
    call: "의사가 해열제를 빼고 다시 처방했어요.",
  },
  {
    who: { name: "윤서아", age: 27, female: true, shirt: "#FFB3C7" },
    why: "목이 붓고 아픔",
    record: [["알레르기", "페니실린 (두드러기)"], ["먹는 약", "없음"]],
    meds: [
      { name: "소염진통제", dose: "1회 1알, 하루 3번", info: "성분: 이부프로펜. 식후에 먹어요." },
      { name: "가글액", dose: "하루 3번", info: "삼키지 않고 뱉어요." },
      { name: "항생제", dose: "1회 1알, 하루 3번", info: "성분: 아목시실린. 페니실린 계열이에요." },
    ],
    bad: 2,
    reason: "페니실린 알레르기가 있는 환자예요.",
    call: "의사가 다른 계열의 항생제로 바꿨어요.",
  },
  {
    who: { name: "최하준", age: 4, shirt: "#FFD36B" },
    why: "열과 콧물",
    record: [["몸무게", "16kg"], ["알레르기", "없음"], ["먹는 약", "없음"]],
    meds: [
      { name: "콧물 시럽", dose: "1회 3mL, 하루 3번", info: "몸무게 16kg이면 1회 2~4mL" },
      { name: "해열 시럽", dose: "1회 50mL, 하루 3번", info: "몸무게 16kg이면 1회 5~7mL" },
    ],
    bad: 1,
    reason: "아이가 먹을 양의 약 10배예요.",
    call: "의사가 5mL를 잘못 적었다고 했어요.",
  },
  {
    who: { name: "한지민", age: 33, female: true, shirt: "#C9B2FF" },
    why: "혈압이 높음",
    record: [["몸 상태", "임신 5개월"], ["알레르기", "없음"], ["먹는 약", "비타민 D"]],
    meds: [
      { name: "철분제", dose: "1회 1알, 하루 1번", info: "식후에 먹으면 속이 덜 불편해요." },
      { name: "엽산", dose: "1회 1알, 하루 1번", info: "임신 중에 많이 챙겨 먹는 영양 성분이에요." },
      { name: "혈압약", dose: "1회 1알, 하루 1번", info: "안지오텐신 수용체 차단제. 임신부에게 쓰지 않아요." },
    ],
    bad: 2,
    reason: "임신 중에는 쓰지 않는 혈압약이에요.",
    call: "의사가 임신 중에 쓸 수 있는 약으로 바꿨어요.",
  },
  {
    who: { name: "서동훈", age: 48, shirt: "#8ED6C5" },
    why: "발톱 무좀",
    record: [["알레르기", "없음"], ["먹는 약", "콜레스테롤약 (심바스타틴)"]],
    meds: [
      { name: "먹는 무좀약", dose: "1회 1알, 하루 2번", info: "성분: 이트라코나졸. 심바스타틴과 함께 쓰지 않아요." },
      { name: "바르는 무좀약", dose: "하루 1번", info: "발톱과 주변에 얇게 발라요." },
      { name: "비타민 B", dose: "1회 1알, 하루 1번", info: "아침에 먹어요." },
    ],
    bad: 0,
    reason: "먹고 있는 콜레스테롤약과 함께 쓸 수 없어요.",
    call: "의사가 먹는 무좀약을 빼기로 했어요.",
  },
];

const safe: Rx[] = [
  {
    who: { name: "강유리", age: 24, female: true, shirt: "#9ED0F5" },
    why: "기침이 오래감",
    record: [["알레르기", "페니실린 (두드러기)"], ["먹는 약", "없음"]],
    meds: [
      { name: "항생제", dose: "1회 1알, 하루 1번", info: "성분: 아지트로마이신. 마크로라이드 계열이에요." },
      { name: "기침약", dose: "1회 1알, 하루 3번", info: "성분: 덱스트로메토르판" },
    ],
    bad: null,
    reason: "페니실린과 다른 계열의 항생제예요.",
    call: "",
  },
  {
    who: { name: "김말순", age: 70, female: true, shirt: "#E7B7E0" },
    why: "혈압 관리",
    record: [["알레르기", "없음"], ["먹는 약", "비타민 D"]],
    meds: [
      { name: "혈압약", dose: "1회 1알, 하루 1번", info: "성분: 암로디핀. 자몽주스와 함께 먹지 않아요." },
      { name: "위장약", dose: "1회 1알, 하루 3번", info: "성분: 레바미피드" },
    ],
    bad: null,
    reason: "먹는 약과 겹치거나 부딪히지 않아요.",
    call: "",
  },
  {
    who: { name: "조은별", age: 5, female: true, shirt: "#FFC46B" },
    why: "열",
    record: [["몸무게", "18kg"], ["알레르기", "복숭아"], ["먹는 약", "없음"]],
    meds: [
      { name: "해열 시럽", dose: "1회 6mL, 하루 3번", info: "몸무게 18kg이면 1회 6~8mL" },
      { name: "콧물 시럽", dose: "1회 3mL, 하루 3번", info: "몸무게 18kg이면 1회 2~4mL" },
    ],
    bad: null,
    reason: "몸무게에 맞는 양이에요.",
    call: "",
  },
];

export function drawRx(n: number) {
  const bad = n >= 5 ? 3 : pick([2, 3]);
  return shuffle([...shuffle(risky).slice(0, bad), ...shuffle(safe).slice(0, n - bad)]);
}

export type Talk = {
  who: Person;
  med: string;
  bag: string[];
  says: { t: string; fix?: string }[]; // fix가 있으면 잘못 이해한 말
};

export const talks: Talk[] = [
  {
    who: { name: "문가영", age: 29, female: true, shirt: "#9ED0F5" },
    med: "항생제 5일분",
    bag: ["하루 3번 식후", "5일분을 모두 먹기", "잊어도 한 번에 1회분만"],
    says: [
      { t: "밥 먹고 하루 세 번 먹을게요." },
      { t: "목이 나으면 남겨 뒀다 다음에 먹을게요.", fix: "다 나은 것 같아도 5일분을 모두 먹어요." },
      { t: "점심 약을 잊으면 저녁에 두 봉지 먹을게요.", fix: "잊어도 한 번에 1회분만 먹어요." },
      { t: "두드러기가 나면 바로 연락할게요." },
    ],
  },
  {
    who: { name: "오태식", age: 45, shirt: "#F2A65A" },
    med: "콧물약",
    bag: ["졸릴 수 있음", "먹은 뒤 운전 피하기", "술과 함께 먹지 않기"],
    says: [
      { t: "저녁에 회식이 있는데 술은 안 마실게요." },
      { t: "커피를 마시면 트럭을 몰아도 되겠네요.", fix: "커피를 마셔도 운전은 피해요." },
      { t: "물이랑 같이 삼킬게요." },
      { t: "낮에 많이 졸리면 다시 물어볼게요." },
    ],
  },
  {
    who: { name: "이순자", age: 72, female: true, shirt: "#C9B2FF" },
    med: "골다공증약",
    bag: ["아침 빈속에 먹기", "물을 충분히 마시기", "먹고 30분은 눕지 않기"],
    says: [
      { t: "아침밥 먹기 전에 먹을게." },
      { t: "물은 한 모금이면 되지?", fix: "약이 식도에 붙지 않게 물을 충분히 마셔요." },
      { t: "씹지 않고 그대로 삼킬게." },
      { t: "먹고 나서 한숨 더 잘게.", fix: "먹고 30분 동안은 눕지 않아요." },
    ],
  },
  {
    who: { name: "장기수", age: 58, shirt: "#8ED6C5" },
    med: "혈압약 한 달분",
    bag: ["매일 정해진 시간에", "잊어도 1회분만", "자몽주스와 먹지 않기"],
    says: [
      { t: "아침마다 같은 시간에 먹을게요." },
      { t: "혈압이 괜찮은 날은 쉬어도 되겠죠.", fix: "혈압이 괜찮아도 매일 먹어요." },
      { t: "자몽주스 말고 물이랑 먹을게요." },
      { t: "깜빡해도 두 알을 먹지는 않을게요." },
    ],
  },
  {
    who: { name: "임수빈", age: 35, female: true, shirt: "#FFB3C7" },
    med: "아이 해열 시럽",
    bag: ["1회 5mL, 눈금 약컵으로", "개봉 후 한 달 안에", "냉장고 말고 실온에"],
    says: [
      { t: "집에 있는 밥숟가락으로 한 숟갈 먹일게요.", fix: "숟가락마다 양이 달라서 눈금 약컵을 써요." },
      { t: "어린이집에는 한 번 먹을 양만 덜어 보낼게요." },
      { t: "남으면 내년 겨울에 또 먹일게요.", fix: "시럽은 개봉하고 한 달 안에 써요." },
      { t: "냉장고 말고 서랍에 넣어 둘게요." },
    ],
  },
];
