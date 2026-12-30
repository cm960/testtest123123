import { useMemo } from "react";
import { EventStage } from "../EventStage";
import { shuffle, type EventCard, type Stage } from "../types";
import Deliver from "./Deliver";
import Route from "./Route";
import Sort from "./Sort";
import Wrap from "./Wrap";

const afternoon: EventCard[] = [
  {
    emoji: "🍙",
    title: "점심 시간이 없어요",
    text: "벌써 1시인데 아직 배송할 상자가 많아요. 배가 고파요.",
    options: [
      { label: "5분이라도 차 세우고 김밥·물 먹기", d: { hp: 10, stress: -4 }, kind: "good", result: "잠깐 쉬니 힘이 나요.", log: "바빠도 잠깐 멈춰 끼니를 챙겼어요." },
      { label: "굶고 계속 돌기", d: { hp: -10, stress: 6 }, kind: "bad", result: "손이 떨리고 집중이 안 돼요.", log: "끼니를 거르고 일하다 지쳤어요." },
    ],
    real: "짧게라도 쉬어야 안전 운전이 돼요.",
    hard: "점심 먹을 시간도 내기 어려웠어요.",
  },
  {
    emoji: "📞",
    title: "고객 전화",
    text: "\"왜 이렇게 늦어요! 지금 어디예요?\"",
    options: [
      { label: "예상 도착 시간을 정중히 안내", d: { perf: 5, stress: 4 }, kind: "good", result: "고객이 \"알겠어요, 기다릴게요\" 했어요.", log: "재촉하는 고객에게 도착 시간을 차분히 안내했어요." },
      { label: "짜증 내며 끊기", d: { perf: -12, stress: 8 }, kind: "bad", result: "고객이 회사에 불만을 접수했어요.", log: "재촉 전화에 짜증을 내고 끊었어요." },
    ],
    real: "도착 시간 안내도 일의 큰 부분이에요.",
    hard: "운전 중에도 재촉 전화를 받아야 했어요.",
  },
  {
    emoji: "🛒",
    title: "차가 못 들어가요",
    text: "아파트가 택배차 진입을 막아 입구부터 손수레로 날라야 해요.",
    options: [
      { label: "안전하게 나눠서 여러 번 나르기", d: { hp: -8, perf: 3 }, kind: "good", result: "시간은 걸렸지만 상자는 모두 멀쩡해요.", log: "손수레로 나눠 나르며 상자를 지켰어요." },
      { label: "높이 쌓아 한 번에 밀기", d: { hp: -5, perf: -10, stress: 6 }, kind: "bad", result: "턱에 걸려 상자가 와르르 쏟아졌어요.", log: "손수레에 상자를 높이 쌓다 쏟았어요." },
    ],
    real: "차가 못 들어가는 곳은 손수레로 몇 번씩 오가요.",
    hard: "차량이 못 들어가는 아파트를 손수레로 돌았어요.",
  },
  {
    emoji: "🅿️",
    title: "차 세울 곳이 없어요",
    text: "골목에 빈자리가 없어요. 상자 하나만 주고 오면 되는데.",
    options: [
      { label: "조금 멀어도 세울 수 있는 곳에 대고 걸어가기", d: { hp: -6, perf: 2 }, kind: "good", result: "3분 더 걸었지만 아무 일 없이 끝났어요.", log: "주차할 곳이 없을 때 조금 멀어도 안전하게 세웠어요." },
      { label: "비상등 켜고 길 한가운데 세우기", d: { perf: -8, stress: 8 }, kind: "bad", result: "뒤차가 경적을 울리고, 단속 사진이 찍혔어요.", log: "급한 마음에 길을 막고 주차해 민원을 받았어요." },
    ],
    real: "주차 민원과 과태료는 기사가 자주 겪는 일이에요.",
    hard: "세울 곳이 없어 매번 주차 자리를 찾아야 했어요.",
  },
  {
    emoji: "🚻",
    title: "화장실이 급해요",
    text: "아침부터 물만 마시고 한 번도 못 갔어요. 주변에 화장실이 없어요.",
    options: [
      { label: "가까운 상가에 양해를 구하고 다녀오기", d: { hp: 6, stress: -4 }, kind: "good", result: "편의점 사장님이 흔쾌히 알려 주셨어요.", log: "참지 않고 화장실 갈 시간을 챙겼어요." },
      { label: "참고 몇 집 더 돌기", d: { hp: -6, stress: 8 }, kind: "bad", result: "배가 아파 운전에 집중이 안 돼요.", log: "화장실을 참고 일하다 몸이 힘들어졌어요." },
    ],
    real: "쓸 화장실이 없어 물을 덜 마시는 기사도 많아요.",
    hard: "일하는 중에 화장실을 찾기가 어려웠어요.",
  },
  {
    emoji: "📦",
    title: "상자가 하나 남아요?",
    text: "아까 두 집에 상자를 바꿔 둔 것 같아요. 둘 다 이미 지나온 동네예요.",
    options: [
      { label: "두 고객에게 바로 전화하고 돌아가서 바꿔 두기", d: { hp: -6, perf: 4, stress: 3 }, kind: "good", result: "고객들이 \"솔직하게 말해 줘서 고마워요\" 했어요.", log: "오배송을 알아채자마자 바로 알리고 바로잡았어요." },
      { label: "고객이 알아서 바꾸겠지, 그냥 두기", d: { perf: -12, stress: 6 }, kind: "bad", result: "저녁에 두 집 모두 회사에 항의했어요.", log: "오배송을 알고도 모른 척했어요." },
    ],
    real: "실수는 숨기지 말고 빨리 바로잡아요.",
    hard: "내 실수를 되돌리려고 지나온 길을 다시 가야 했어요.",
  },
  {
    emoji: "🤝",
    title: "옆 구역 기사님의 부탁",
    text: "\"차가 고장 났는데 상자 10개만 대신 돌아 줄 수 있어요?\"",
    options: [
      { label: "내 일정을 보고 할 수 있는 만큼만 맡기", d: { hp: -8, perf: 3, stress: 2 }, kind: "good", result: "5개를 맡았어요. 다음에 나도 도움받을 수 있어요.", log: "동료 기사를 내 일정 안에서 도왔어요." },
      { label: "\"오늘은 어려워요\" 솔직하게 말하기", d: { stress: 2 }, kind: "ok", result: "기사님이 다른 사람을 찾았어요. 서운하지만 이해해 줬어요." },
      { label: "다 맡기", d: { hp: -16, stress: 8 }, kind: "bad", result: "내 상자도 늦어져 저녁까지 밀렸어요.", log: "내 사정을 넘어서 다 떠맡다 내 배송까지 늦었어요." },
    ],
    real: "내 일을 지키는 선에서 서로 도와요.",
    hard: "동료 부탁과 내 일정 사이에서 고민해야 했어요.",
  },
  {
    emoji: "⚠️",
    title: "타이어 경고등",
    text: "계기판에 타이어 공기압 경고등이 켜졌어요. 아직 돌 집이 많아요.",
    options: [
      { label: "가까운 정비소에서 확인하고 회사에 알리기", d: { perf: -2, stress: 4, hp: -2 }, kind: "good", result: "못이 박혀 있었어요. 30분 걸렸지만 사고를 막았어요.", log: "차 경고등을 무시하지 않고 바로 점검했어요." },
      { label: "오늘만 참고 그냥 달리기", d: { perf: -10, stress: 10, hp: -6 }, kind: "bad", result: "오후에 타이어가 터져 두 시간을 길에서 보냈어요.", log: "차 경고등을 무시하고 달리다 길에서 멈췄어요." },
    ],
    real: "차 정비는 기사 몫이라 작은 이상을 미리 챙겨요.",
    hard: "차량 관리와 정비까지 스스로 챙겨야 했어요.",
  },
];

export const courierStages: Stage[] = [
  {
    time: "06:30",
    title: "새벽 터미널: 내 구역 상자 고르기",
    brief: "새벽 5시, 터미널 벨트가 돌기 시작해요.",
    goals: ["내 구역 상자만 눌러 꺼내기", "트럭에 직접 쌓기: 무거운 짐은 바닥, 깨지기 쉬운 짐은 맨 위"],
    tip: "어떻게 싣느냐가 하루 배송 속도를 정해요.",
    Comp: Sort,
  },
  {
    time: "08:30",
    title: "배송 동선 짜기",
    brief: "출발 전에 지도를 보고 길을 미리 돌아봐요.",
    goals: ["트럭을 몰아 모든 집 들르기", "얼음이 녹기 전에 신선식품부터", "2시 집은 맨 마지막, 되도록 빨리"],
    tip: "구역을 훤히 아는 기사가 훨씬 빨리 배송해요.",
    Comp: Route,
  },
  {
    time: "10:00",
    title: "배송 돌기",
    brief: "손이 빨라야 해요.",
    goals: ["8초 안에 상자 찾기, 초록 구간에서 스캔", "부재·파손·반품은 회사 규정대로"],
    tip: "스캔 기록이 고객과 기사 모두를 지켜 줘요.",
    Comp: Deliver,
  },
  {
    time: "13:00",
    title: "쉴 틈 없는 오후",
    brief: "오후에 생긴 일 3가지. 택배 기사라면 어떻게 할까요?",
    tip: "하루 종일 운전하고 걷고 들어요. 체력 관리가 실력이에요.",
    Comp: (p) => {
      const cards = useMemo(() => (p.mem.afternoon as EventCard[]) ?? (p.mem.afternoon = shuffle(afternoon).slice(0, 3)), [p.mem]);
      return <EventStage {...p} cards={cards} />;
    },
  },
  {
    time: "19:00",
    title: "마감",
    brief: "하루의 끝.",
    goals: ["못 간 집은 고객에게 알리기", "완료 기록 확인, 차량 정리"],
    tip: "내일 아침 또 새벽 터미널로 출근해요.",
    Comp: Wrap,
  },
];
