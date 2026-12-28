import { useMemo } from "react";
import { EventStage } from "../EventStage";
import { shuffle, type EventCard, type Stage } from "../types";
import Deal from "./Deal";
import Factory from "./Factory";
import Money from "./Money";
import Stamp from "./Stamp";
import "./ceo.css";

const afternoon: EventCard[] = [
  {
    emoji: "🥤",
    title: "뚜껑에서 뜨거운 물이 새요",
    text: "이미 200개가 팔렸고, 아직 다친 사람은 없어요.",
    options: [
      { label: "바로 알리고 모두 바꿔 주기", d: { perf: 8, hp: -4, stress: 6 }, kind: "good", result: "돈은 들었지만 다친 손님이 없었어요.", log: "불량을 숨기지 않고 알렸어요." },
      { label: "항의하는 손님만 조용히 바꿔 주기", d: { perf: -12, stress: 9 }, kind: "bad", result: "모르고 쓰던 손님이 손을 데었어요.", log: "불량을 조용히 덮으려 했어요." },
      { label: "다음 제품부터 고치기로 하기", d: { perf: -10, stress: 7 }, kind: "bad", result: "팔린 컵에서 물이 새는 영상이 퍼졌어요.", log: "팔린 불량품을 그대로 뒀어요." },
    ],
    real: "위험한 제품은 손해를 보더라도 알리고 거둬들여요.",
    hard: "옳은 결정에도 큰돈이 들었어요.",
  },
  {
    emoji: "📊",
    title: "숫자를 조금만 고치재요",
    text: "내일 투자자를 만나는데 지난달에 컵이 덜 팔렸어요.",
    options: [
      { label: "그대로 보여 주고 고칠 계획을 말하기", d: { perf: 8, stress: 5 }, kind: "good", result: "투자자가 석 달 더 지켜보기로 했어요.", log: "나쁜 성적도 그대로 보여 줬어요." },
      { label: "이번 한 번만 숫자 올리기", d: { perf: -14, stress: 11 }, kind: "bad", result: "거짓말이 드러나 투자가 끊겼어요.", log: "투자자에게 숫자를 속였어요." },
      { label: "묻기 전까지 말하지 않기", d: { perf: -6, stress: 7 }, kind: "bad", result: "투자자가 먼저 알아채고 실망했어요.", log: "나쁜 소식을 늦게 알렸어요." },
    ],
    real: "회사 숫자를 거짓으로 꾸미면 처벌받을 수 있어요.",
    hard: "나쁜 소식을 내 입으로 전해야 했어요.",
  },
  {
    emoji: "✉️",
    title: "10년 일한 팀장이 그만둔대요",
    text: "요즘 밤늦게까지 혼자 남아 있었어요.",
    options: [
      { label: "이유를 듣고 일을 함께 나누기", d: { perf: 7, hp: -3, stress: 3 }, kind: "good", result: "일을 둘로 나누자 팀장이 다시 생각해 보기로 했어요.", log: "떠나려는 직원의 이유를 들었어요." },
      { label: "월급을 올려 준다고만 하기", d: { perf: -3, stress: 5 }, kind: "ok", result: "돈 때문이 아니라며 고개를 저었어요." },
      { label: "바로 새 사람 뽑기", d: { perf: -7, stress: 7 }, kind: "bad", result: "남은 직원들도 서운해했어요.", log: "떠나는 이유를 묻지 않았어요." },
    ],
    real: "직원이 떠나는 까닭을 알아야 다음 사람도 지킬 수 있어요.",
    hard: "힘든 직원을 너무 늦게 알아봤어요.",
  },
  {
    emoji: "⚠️",
    title: "공장에서 사람이 다칠 뻔했어요",
    text: "기계 덮개가 풀려 있었어요. 오늘 보낼 컵이 아직 남았어요.",
    options: [
      { label: "기계를 멈추고 모두 점검하기", d: { perf: 8, stress: 5, hp: -3 }, kind: "good", result: "다른 기계에서도 풀린 덮개를 찾았어요.", log: "일을 멈추고 기계를 점검했어요." },
      { label: "오늘 것만 마저 만들고 고치기", d: { perf: -13, stress: 12 }, kind: "bad", result: "한 시간 뒤 직원이 손을 다쳤어요.", log: "위험한 기계를 계속 돌렸어요." },
      { label: "조심하라고 방송하기", d: { perf: -7, stress: 6 }, kind: "bad", result: "덮개가 또 떨어져 공장이 멈췄어요.", log: "위험을 말로만 넘겼어요." },
    ],
    real: "일터의 안전을 지키는 것도 대표의 책임이에요.",
    hard: "약속한 날짜와 안전 사이에서 골라야 했어요.",
  },
  {
    emoji: "🗯️",
    title: "두 팀장이 크게 다퉜어요",
    text: "디자인팀은 예쁜 손잡이를, 공장은 튼튼한 손잡이를 원해요.",
    options: [
      { label: "둘 다 만들어 손님에게 써 보게 하기", d: { perf: 7, hp: -3, stress: 2 }, kind: "good", result: "손님 의견을 보고 두 팀이 새 모양에 합의했어요.", log: "손님 의견으로 다툼을 풀었어요." },
      { label: "내 마음에 드는 쪽으로 정하기", d: { perf: -5, stress: 5 }, kind: "bad", result: "진 팀이 회의에서 입을 닫았어요.", log: "까닭 없이 한쪽 편을 들었어요." },
      { label: "알아서 정하라고 하기", d: { perf: -6, stress: 6 }, kind: "bad", result: "일주일 동안 아무것도 못 만들었어요.", log: "팀 사이 다툼을 미뤘어요." },
    ],
    real: "대표는 서로 다른 부서의 생각을 맞추는 일을 자주 해요.",
    hard: "두 사람 말이 모두 맞아 고르기 어려웠어요.",
  },
  {
    emoji: "📦",
    title: "평소보다 5배 큰 주문이 왔어요",
    text: "공장이 한 달에 만들 수 있는 양의 두 배예요.",
    options: [
      { label: "두 달에 나눠 보내자고 말하기", d: { perf: 8, stress: 4 }, kind: "good", result: "거래처가 두 번에 나눠 받기로 했어요.", log: "할 수 있는 만큼만 약속했어요." },
      { label: "일단 받고 밤새 만들기", d: { perf: -7, hp: -9, stress: 10 }, kind: "bad", result: "지친 직원들이 실수해 불량이 늘었어요.", log: "무리한 주문을 받았어요." },
      { label: "너무 크다며 거절하기", d: { perf: -2 }, kind: "ok", result: "무리는 안 했지만 좋은 기회를 놓쳤어요." },
    ],
    real: "못 지킬 약속은 회사의 믿음을 크게 깎아요.",
    hard: "욕심과 직원들의 힘 사이에서 고민했어요.",
  },
  {
    emoji: "🤝",
    title: "친구가 조카를 뽑아 달래요",
    text: "지금 신입 사원 면접을 보고 있어요.",
    options: [
      { label: "다른 사람과 똑같이 지원하게 하기", d: { perf: 7, stress: 4 }, kind: "good", result: "친구는 서운해했지만 직원들은 믿어 줬어요.", log: "아는 사람도 똑같이 심사했어요." },
      { label: "면접 점수를 조금 더 주기", d: { perf: -12, stress: 8 }, kind: "bad", result: "더 잘한 지원자가 떨어진 게 알려졌어요.", log: "부탁받은 사람을 봐줬어요." },
      { label: "면접 없이 다른 자리에 뽑기", d: { perf: -11, stress: 7 }, kind: "bad", result: "직원들이 회사를 믿지 못하게 됐어요.", log: "심사 없이 사람을 뽑았어요." },
    ],
    real: "사람을 뽑는 기준은 누구에게나 같아야 해요.",
    hard: "가까운 사람의 부탁을 거절해야 했어요.",
  },
  {
    emoji: "🎂",
    title: "오늘은 딸의 생일이에요",
    text: "저녁 7시 약속인데 6시에 회의가 새로 잡혔어요.",
    options: [
      { label: "부대표에게 회의 맡기기", d: { perf: 4, hp: 5, stress: -8 }, kind: "good", result: "회의는 잘 끝났고 딸과 케이크도 먹었어요.", log: "믿는 동료에게 일을 맡겼어요." },
      { label: "회의만 하고 늦게 가기", d: { perf: 1, hp: -6, stress: 8 }, kind: "ok", result: "집에 오니 딸은 잠들어 있었어요." },
      { label: "말없이 회의 빠지기", d: { perf: -7, stress: 5 }, kind: "bad", result: "직원 여섯 명이 한 시간을 기다렸어요.", log: "연락 없이 회의에 빠졌어요." },
    ],
    real: "모든 일을 혼자 하지 않고 맡기는 것도 대표의 능력이에요.",
    hard: "가족과의 시간을 지키기 어려웠어요.",
  },
];

export const ceoStages: Stage[] = [
  {
    time: "08:00",
    title: "회사 돈 나누기",
    brief: "여섯 팀이 달라는 돈이 금고보다 많아요.",
    goals: ["꼭 필요한 곳부터 주기", "비상금 남기기"],
    tip: "작은 회사일수록 비상금이 있어야 갑작스러운 일을 버텨요.",
    Comp: Money,
  },
  {
    time: "10:00",
    title: "결재 도장 찍기",
    brief: "책상에 서류 8장이 쌓였어요.",
    goals: ["틀린 줄 찾아내기"],
    tip: "바쁘다고 읽지 않고 찍은 도장이 큰 손해로 돌아오기도 해요.",
    Comp: Stamp,
  },
  {
    time: "13:30",
    title: "값과 날짜 협상하기",
    brief: "컵 1,000개를 사고 싶다는 손님이 왔어요.",
    goals: ["상대가 급한 것 알아내기"],
    tip: "협상은 이기는 것보다 다음에도 함께 일할 답을 찾는 거예요.",
    Comp: Deal,
  },
  {
    time: "15:30",
    title: "대표만 정할 수 있는 일",
    brief: "대표실 문을 두드리는 사람이 3명이에요.",
    tip: "정답이 없는 문제가 대표에게까지 올라와요.",
    Comp: (p) => {
      const cards = useMemo(
        () => (p.mem.afternoon ??= shuffle(afternoon).slice(0, 3).map((c) => ({ ...c, options: shuffle(c.options) }))) as EventCard[],
        [p.mem],
      );
      return <EventStage {...p} cards={cards} />;
    },
  },
  {
    time: "18:00",
    title: "여섯 달 미리 돌려 보기",
    brief: "모두 퇴근한 저녁, 컴퓨터로 앞날을 그려 봐요.",
    goals: ["주문에 맞춰 컵 만들기"],
    tip: "대표는 오늘 일을 하면서도 몇 달 뒤를 함께 생각해요.",
    Comp: Factory,
  },
];
