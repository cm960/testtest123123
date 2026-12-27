import { pick, shuffle } from "../types";

/** 오늘 병동 분위기. every가 작을수록 호출벨이 자주 울린다. */
export type Day = { emoji: string; name: string; every: number };
const days: Day[] = [
  { emoji: "🌤️", name: "평소 같은 병동", every: 4.6 },
  { emoji: "🛏️", name: "입원이 몰린 날", every: 3.9 },
  { emoji: "🤧", name: "독감 유행", every: 4.1 },
  { emoji: "🧑‍⚕️", name: "한 명이 결근한 날", every: 3.7 },
  { emoji: "🌱", name: "신입과 함께하는 날", every: 4.3 },
];
export const todayOf = (mem: Record<string, unknown>) => (mem.day ??= pick(days)) as Day;

export type Patient = {
  name: string;
  age: number;
  birth: string;
  why: string;
  female: boolean;
  pulse: number;
  temp: string;
  bp: string;
  odd?: string; // 의사에게 알려야 하는 까닭
  med: string;
  dose: string;
  wrongDose: string;
  way: string;
  chart: { t: string; key: boolean }[];
};

const steady: Patient[] = [
  {
    name: "김순자", age: 78, birth: "1948-03-12", why: "엉덩이뼈 수술", female: true, pulse: 76, temp: "36.6", bp: "128/78",
    med: "진통제", dose: "1알", wrongDose: "10알", way: "먹는 약",
    chart: [
      { t: "오늘 처음 걷기 시작, 넘어질 위험 높음", key: true },
      { t: "오후 4시 엑스레이 예정", key: true },
      { t: "딸이 과일을 사 옴", key: false },
      { t: "창가 자리를 좋아함", key: false },
    ],
  },
  {
    name: "이수민", age: 23, birth: "2003-08-25", why: "맹장 수술 다음 날", female: true, pulse: 70, temp: "36.8", bp: "116/72",
    med: "항생제", dose: "1병", wrongDose: "2병", way: "주사",
    chart: [
      { t: "오후 2시에 진통제 줌, 통증 다시 확인", key: true },
      { t: "저녁부터 죽 먹기 시작", key: true },
      { t: "친구 둘이 다녀감", key: false },
      { t: "휴대전화 충전기를 빌림", key: false },
    ],
  },
  {
    name: "정미경", age: 52, birth: "1974-11-02", why: "당뇨 조절", female: true, pulse: 82, temp: "36.5", bp: "124/80",
    med: "당뇨약", dose: "1알", wrongDose: "3알", way: "먹는 약",
    chart: [
      { t: "점심 전 저혈당으로 식은땀 흘림", key: true },
      { t: "저녁 식사 전 혈당 재기", key: true },
      { t: "뜨개질을 함", key: false },
      { t: "옆 침대 환자와 친해짐", key: false },
    ],
  },
];
const odd: Patient[] = [
  {
    name: "박정호", age: 45, birth: "1981-05-30", why: "폐렴", female: false, pulse: 108, temp: "38.9", bp: "122/76", odd: "열이 높고 맥박이 빨라요",
    med: "해열제", dose: "1알", wrongDose: "4알", way: "먹는 약",
    chart: [
      { t: "체온 38.9도, 해열제 준 뒤 다시 재기", key: true },
      { t: "항생제 알레르기 있음", key: true },
      { t: "야구 중계를 봄", key: false },
      { t: "베개를 하나 더 받음", key: false },
    ],
  },
  {
    name: "최영수", age: 66, birth: "1960-01-17", why: "심장 치료", female: false, pulse: 48, temp: "36.4", bp: "102/64", odd: "맥박이 너무 느려요",
    med: "위장약", dose: "1알", wrongDose: "5알", way: "먹는 약",
    chart: [
      { t: "맥박 48회로 느림, 계속 지켜보기", key: true },
      { t: "의사 지시로 심장약 잠시 멈춤", key: true },
      { t: "신문을 다 읽음", key: false },
      { t: "아들과 통화함", key: false },
    ],
  },
  {
    name: "한지우", age: 34, birth: "1992-09-08", why: "심한 장염", female: false, pulse: 114, temp: "37.4", bp: "98/60", odd: "맥박이 빠르고 혈압이 낮아요",
    med: "구토약", dose: "1병", wrongDose: "3병", way: "주사",
    chart: [
      { t: "설사 6번, 물이 부족해질 위험", key: true },
      { t: "마신 물과 소변 양 재는 중", key: true },
      { t: "휴대전화로 게임을 함", key: false },
      { t: "양말을 갈아 신음", key: false },
    ],
  },
];

/** 오늘 맡은 환자 3명. 하루 내내 같은 환자를 돌본다. */
export function patientsOf(mem: Record<string, unknown>) {
  return (mem.patients ??= (() => {
    const n = Math.random() < 0.5 ? 1 : 2;
    return shuffle([...shuffle(odd).slice(0, n), ...shuffle(steady).slice(0, 3 - n)]);
  })()) as Patient[];
}
