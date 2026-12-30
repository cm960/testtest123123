import { useMemo } from "react";
import { EventStage } from "../EventStage";
import { shuffle, type EventCard, type Stage } from "../types";
import Check from "./Check";
import Landing from "./Landing";
import Radar from "./Radar";
import Takeoff from "./Takeoff";

const sky: EventCard[] = [
  {
    emoji: "🫀",
    title: "승객이 가슴을 움켜쥐었어요",
    text: "승무원이 숨쉬기 힘들어하는 승객이 있다고 알려 왔어요.",
    options: [
      { label: "의사를 찾고 가까운 공항에 내릴 준비하기", d: { perf: 8, hp: -4, stress: 6 }, kind: "good", result: "승객 중 의사가 도왔고, 구급차가 활주로 옆에서 기다렸어요.", log: "아픈 승객을 위해 빨리 움직였어요." },
      { label: "제주까지 그대로 가기", d: { perf: -10, stress: 9 }, kind: "bad", result: "승객의 상태가 더 나빠졌어요.", log: "아픈 승객을 보고도 그대로 갔어요." },
      { label: "직접 객실로 나가 살펴보기", d: { perf: -6, stress: 7 }, kind: "bad", result: "기장이 자리를 비운 사이 조종실이 바빠졌어요.", log: "급한 때 조종실을 비웠어요." },
    ],
    real: "환자가 생기면 승무원과 의논해 어디에 내릴지 정해요.",
    hard: "149명의 일정과 한 사람의 생명을 함께 생각했어요.",
  },
  {
    emoji: "🙋",
    title: "부기장이 고도가 이상하대요",
    text: "내가 보기엔 맞는 것 같아요. 부기장은 일한 지 석 달 됐어요.",
    options: [
      { label: "함께 계기를 다시 확인하기", d: { perf: 8, stress: 3 }, kind: "good", result: "관제탑이 말한 높이를 내가 잘못 들었던 거였어요.", log: "후배의 말을 듣고 다시 확인했어요." },
      { label: "내 경험을 믿으라고 하기", d: { perf: -10, stress: 8 }, kind: "bad", result: "다른 비행기와 가까워져 경보가 울렸어요.", log: "부기장의 말을 무시했어요." },
      { label: "착륙한 뒤에 이야기하자고 하기", d: { perf: -8, stress: 6 }, kind: "bad", result: "관제탑이 먼저 높이가 틀렸다고 알려 왔어요.", log: "확인을 나중으로 미뤘어요." },
    ],
    real: "조종실에서는 경력과 상관없이 이상한 점을 바로 말해요.",
    hard: "내가 틀렸다는 걸 인정해야 했어요.",
  },
  {
    emoji: "🧒",
    title: "아이가 조종실을 보고 싶대요",
    text: "오늘 생일인 일곱 살 승객이에요.",
    options: [
      { label: "문은 열지 않고 방송으로 축하하기", d: { perf: 7, stress: -5 }, kind: "good", result: "승객들이 함께 손뼉을 쳐 줬어요.", log: "안전을 지키며 아이를 축하했어요." },
      { label: "잠깐 들어오게 하기", d: { perf: -10, stress: 6 }, kind: "bad", result: "아이가 버튼을 건드려 경고음이 울렸어요.", log: "비행 중에 조종실 문을 열었어요." },
      { label: "대답하지 않기", d: { perf: -2, stress: 1 }, kind: "ok", result: "승무원이 아이를 달래느라 애썼어요." },
    ],
    real: "비행 중에는 승객이 조종실에 들어올 수 없어요.",
    hard: "귀여운 부탁도 거절해야 했어요.",
  },
  {
    emoji: "🤢",
    title: "부기장이 배탈이 났어요",
    text: "식은땀을 흘리며 조종을 못 하겠다고 해요.",
    options: [
      { label: "관제탑에 알리고 먼저 내려 달라고 하기", d: { perf: 8, hp: -5, stress: 6 }, kind: "good", result: "관제탑이 다른 비행기를 비켜 길을 열어 줬어요.", log: "혼자 조종하게 된 걸 바로 알렸어요." },
      { label: "말하지 않고 혼자 조종하기", d: { perf: -9, hp: -9, stress: 11 }, kind: "bad", result: "두 사람 일을 하다 관제탑의 말을 놓쳤어요.", log: "도움이 필요한데 숨겼어요." },
      { label: "조금만 참아 보라고 하기", d: { perf: -7, stress: 7 }, kind: "bad", result: "부기장이 스위치를 잘못 눌렀어요.", log: "아픈 동료에게 일을 시켰어요." },
    ],
    real: "여객기는 두 사람이 일을 나누고 서로 확인하며 조종해요.",
    hard: "둘이 하던 일을 혼자 떠안았어요.",
  },
  {
    emoji: "⏰",
    title: "지름길로 가면 10분 빨라요",
    text: "출발이 늦어 승객들이 불평해요. 지름길에는 비구름이 있어요.",
    options: [
      { label: "돌아가고 늦는 까닭을 방송하기", d: { perf: 7, stress: 4 }, kind: "good", result: "까닭을 듣고 승객들이 기다려 줬어요.", log: "늦더라도 안전한 길로 갔어요." },
      { label: "비구름 사이로 빠르게 지나가기", d: { perf: -10, stress: 10 }, kind: "bad", result: "비행기가 크게 흔들려 승무원이 다쳤어요.", log: "10분을 아끼려고 위험한 길로 갔어요." },
      { label: "돌아가되 아무 말도 하지 않기", d: { perf: -2, stress: 4 }, kind: "ok", result: "안전했지만 승객들이 더 답답해했어요." },
    ],
    real: "늦더라도 위험한 구름은 돌아서 가요.",
    hard: "늦는다는 불평을 들으며 돌아가야 했어요.",
  },
  {
    emoji: "🔥",
    title: "객실에서 타는 냄새가 나요",
    text: "승객의 휴대폰 배터리에서 연기가 난대요.",
    options: [
      { label: "불을 끄게 하고 내릴 공항 찾기", d: { perf: 8, hp: -4, stress: 7 }, kind: "good", result: "승무원이 불을 껐고, 언제든 내릴 준비도 마쳤어요.", log: "불이 나자 바로 내릴 곳을 찾았어요." },
      { label: "연기가 더 나면 알려 달라고 하기", d: { perf: -10, stress: 9 }, kind: "bad", result: "불꽃이 옆 가방으로 옮겨붙었어요.", log: "연기를 보고도 기다렸어요." },
      { label: "승객에게 직접 끄라고 하기", d: { perf: -9, stress: 7 }, kind: "bad", result: "승객이 손을 데었어요.", log: "불 끄는 일을 승객에게 맡겼어요." },
    ],
    real: "하늘에서는 밖으로 피할 수 없어 작은 연기도 크게 봐요.",
    hard: "보이지 않는 객실의 일을 말로만 듣고 정했어요.",
  },
  {
    emoji: "📻",
    title: "관제탑 말이 잘 안 들려요",
    text: "지지직거리는 소리에 숫자 하나를 놓쳤어요.",
    options: [
      { label: "다시 말해 달라고 하기", d: { perf: 7, stress: 2 }, kind: "good", result: "내려갈 높이를 다시 듣고 그대로 따라 말했어요.", log: "못 들은 말을 다시 물었어요." },
      { label: "늘 듣던 숫자로 짐작하기", d: { perf: -10, stress: 8 }, kind: "bad", result: "다른 비행기가 있는 높이로 내려갈 뻔했어요.", log: "못 들은 숫자를 짐작했어요." },
      { label: "알았다고 하고 부기장에게 묻기", d: { perf: -6, stress: 5 }, kind: "bad", result: "부기장도 듣지 못했어요.", log: "못 듣고도 알았다고 했어요." },
    ],
    real: "조종사는 관제탑의 말을 그대로 따라 말해 서로 확인해요.",
    hard: "숫자 하나도 놓치면 안 됐어요.",
  },
  {
    emoji: "🔦",
    title: "누가 땅에서 레이저를 쏴요",
    text: "초록 빛이 조종실 창문을 비춰 눈이 부셔요.",
    options: [
      { label: "눈을 돌리고 관제탑에 알리기", d: { perf: 7, stress: 4 }, kind: "good", result: "계기를 보며 날았고, 경찰이 그곳으로 갔어요.", log: "레이저를 피하고 바로 알렸어요." },
      { label: "어디서 쏘는지 찾아보기", d: { perf: -8, hp: -6, stress: 7 }, kind: "bad", result: "눈앞이 하얘져 한동안 보이지 않았어요.", log: "레이저 빛을 똑바로 봤어요." },
      { label: "곧 지나가니 그냥 두기", d: { perf: -3, stress: 4 }, kind: "ok", result: "뒤에 오던 비행기도 레이저를 맞았어요." },
    ],
    real: "비행기에 레이저를 쏘면 법으로 처벌받을 수 있어요.",
    hard: "누군가의 장난이 모두를 위험하게 했어요.",
  },
];

export const pilotStages: Stage[] = [
  {
    time: "06:30",
    title: "출발 전 비행기 점검",
    brief: "승객이 오기 전, 조종사가 비행기를 한 바퀴 돌아요.",
    goals: ["고장 난 곳 찾기", "연료 알맞게 넣기"],
    tip: "땅에서 찾은 고장은 고치면 되지만 하늘에서는 멈출 수 없어요.",
    Comp: Check,
  },
  {
    time: "07:40",
    title: "이륙하기",
    brief: "승객 150명이 모두 자리에 앉았어요.",
    goals: ["활주로 가운데로 달리기", "멈출지 뜰지 정하기"],
    tip: "이륙을 멈추는 연습도 모의 조종실에서 되풀이해요.",
    Comp: Takeoff,
  },
  {
    time: "08:00",
    title: "비구름 피하기",
    brief: "가는 길에 비구름이 줄지어 있어요.",
    goals: ["빨간 구름 피하기", "안전띠 표시등 켜고 끄기"],
    tip: "하늘에도 정해진 길이 있어, 돌아갈 때는 관제사에게 먼저 물어봐요.",
    Comp: Radar,
  },
  {
    time: "08:20",
    title: "하늘 위의 돌발 상황",
    brief: "구름 위는 조용한데, 조종실은 조용하지 않아요.",
    tip: "급할수록 비행기를 똑바로 날게 하는 일이 먼저예요.",
    Comp: (p) => {
      const cards = useMemo(
        () => (p.mem.sky ??= shuffle(sky).slice(0, 3).map((c) => ({ ...c, options: shuffle(c.options) }))) as EventCard[],
        [p.mem],
      );
      return <EventStage {...p} cards={cards} />;
    },
  },
  {
    time: "08:45",
    title: "제주 공항에 착륙하기",
    brief: "창밖으로 활주로가 보이기 시작해요.",
    goals: ["높이 안내등 맞추기", "부드럽게 내려앉기"],
    tip: "비행이 끝나면 걸린 시간과 쓴 연료를 운항일지에 적어요.",
    Comp: Landing,
  },
];
