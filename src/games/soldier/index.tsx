import { useMemo } from "react";
import { EventStage } from "../EventStage";
import { shuffle, type EventCard, type Stage } from "../types";
import Levee from "./Levee";
import March from "./March";
import Mines from "./Mines";
import Night from "./Night";

const afternoon: EventCard[] = [
  {
    emoji: "😶",
    title: "신병이 밥을 안 먹어요",
    text: "부대에 온 지 일주일 된 병사예요. \"괜찮습니다\"라고만 해요.",
    options: [
      { label: "조용한 곳에서 이야기를 듣고 상담 도움 연결하기", d: { perf: 7, stress: 3 }, kind: "good", result: "잠을 못 잔다는 말을 처음 꺼냈어요.", log: "말없는 신병의 이야기를 들었어요." },
      { label: "다들 겪는 일이라고 넘기기", d: { perf: -8, stress: 4 }, kind: "bad", result: "며칠 뒤 병사가 더 말이 없어졌어요.", log: "힘들어하는 신병을 넘겼어요." },
      { label: "모두 앞에서 왜 안 먹는지 묻기", d: { perf: -5, stress: 4 }, kind: "bad", result: "병사가 고개를 숙이고 입을 닫았어요.", log: "신병을 모두 앞에서 곤란하게 했어요." },
    ],
    real: "부사관은 병사의 몸과 마음을 함께 살펴요.",
    hard: "병사의 마음까지 책임져야 했어요.",
  },
  {
    emoji: "🔦",
    title: "손전등 한 개가 모자라요",
    text: "돌아갈 차가 기다리는데 장비 수가 안 맞아요.",
    options: [
      { label: "출발을 멈추고 보고한 뒤 함께 찾기", d: { perf: 6, hp: -4, stress: 3 }, kind: "good", result: "둑 아래에서 찾았어요. 20분 늦었어요.", log: "모자란 장비를 끝까지 찾았어요." },
      { label: "수가 맞는 것으로 적고 떠나기", d: { perf: -11, stress: 8 }, kind: "bad", result: "저녁 점검에서 거짓 기록이 드러났어요.", log: "장비 수를 거짓으로 적었어요." },
      { label: "막내 병사만 남겨 찾게 하기", d: { perf: -8, stress: 4 }, kind: "bad", result: "혼자 물가를 뒤지다 미끄러질 뻔했어요.", log: "병사 혼자 물가에 남겼어요." },
    ],
    real: "장비는 쓰기 전과 후에 수를 세고 기록해요.",
    hard: "작은 장비 하나로 모두가 멈췄어요.",
  },
  {
    emoji: "🥵",
    title: "병사가 비틀거려요",
    text: "모래를 나르던 병사가 어지럽고 속이 울렁거린대요.",
    options: [
      { label: "그늘로 옮겨 몸을 식히고 의무병 부르기", d: { perf: 7, hp: -2 }, kind: "good", result: "의무병이 와서 바로 치료했어요.", log: "더위에 지친 병사를 바로 쉬게 했어요." },
      { label: "조금만 더 하고 쉬게 하기", d: { perf: -11, stress: 8 }, kind: "bad", result: "병사가 주저앉아 병원에 실려 갔어요.", log: "아픈 병사에게 일을 더 시켰어요." },
      { label: "혼자 숙소로 걸어가게 하기", d: { perf: -8, stress: 6 }, kind: "bad", result: "가는 길에 쓰러져 지나던 사람이 발견했어요.", log: "아픈 병사를 혼자 보냈어요." },
    ],
    real: "더위로 어지러우면 바로 멈추고 몸을 식혀야 해요.",
    hard: "더위 속에서 모두의 몸을 챙겼어요.",
  },
  {
    emoji: "🗯️",
    title: "선임이 후임에게 욕을 해요",
    text: "삽을 늦게 가져왔다는 까닭이에요.",
    options: [
      { label: "바로 멈추게 하고 따로 이야기를 들은 뒤 보고하기", d: { perf: 7, stress: 4 }, kind: "good", result: "처음이 아니었다는 걸 알게 됐어요.", log: "거친 말을 바로 멈추게 했어요." },
      { label: "일이 급하니 못 본 척하기", d: { perf: -11, stress: 5 }, kind: "bad", result: "욕이 점점 더 심해졌어요.", log: "후임이 욕먹는 걸 못 본 척했어요." },
      { label: "둘이 악수하고 끝내게 하기", d: { perf: -4, stress: 3 }, kind: "bad", result: "후임은 하고 싶은 말을 못 했어요.", log: "다툼을 급하게 덮었어요." },
    ],
    real: "계급이 높아도 욕하거나 괴롭히면 안 돼요.",
    hard: "가까운 사이라도 잘못은 보고해야 했어요.",
  },
  {
    emoji: "📞",
    title: "밭에서 녹슨 쇳덩이가 나왔대요",
    text: "마을 어르신이 전화했어요. \"내가 치워 놓을까?\"",
    options: [
      { label: "만지지 말고 멀리 떨어지시라고 한 뒤 보고하기", d: { perf: 7, stress: 3 }, kind: "good", result: "전문 처리반이 와서 옛 포탄을 치웠어요.", log: "어르신을 폭발물에서 떨어지게 했어요." },
      { label: "사진을 가까이서 찍어 달라고 하기", d: { perf: -8, stress: 6 }, kind: "bad", result: "어르신이 포탄 바로 앞까지 다가갔어요.", log: "어르신을 폭발물 가까이 가게 했어요." },
      { label: "길가로 옮겨 놓으시라고 하기", d: { perf: -12, stress: 9 }, kind: "bad", result: "처리반이 급히 전화해 막았어요.", log: "폭발물을 옮기라고 했어요." },
    ],
    real: "폭발물은 오래돼도 터질 수 있어 전문 처리반이 치워요.",
    hard: "말 한마디에 사람의 안전이 달렸어요.",
  },
  {
    emoji: "🎂",
    title: "딸 생일인데 비상이 걸렸어요",
    text: "저녁에 가기로 약속했는데 강물이 다시 불어요.",
    options: [
      { label: "집에 전화해 사정을 말하고 부대로 가기", d: { perf: 6, stress: 6 }, kind: "good", result: "딸이 케이크를 남겨 두겠다고 했어요.", log: "생일 약속을 미루고 비상에 나갔어요." },
      { label: "말없이 집으로 가기", d: { perf: -12, stress: 6 }, kind: "bad", result: "분대가 이끌 사람 없이 모였어요.", log: "비상인데 자리를 비웠어요." },
      { label: "연락할 새 없이 바로 뛰어가기", d: { perf: 2, stress: 9 }, kind: "ok", result: "가족이 밤늦게까지 걱정했어요." },
    ],
    real: "비상이 걸리면 쉬는 날에도 부대로 돌아가야 할 때가 있어요.",
    hard: "가족과의 약속을 지키지 못했어요.",
  },
  {
    emoji: "🦶",
    title: "발에 물집이 터졌대요",
    text: "부대까지 걸어가는 중이에요. 병사는 끝까지 걷겠대요.",
    options: [
      { label: "멈춰서 상처를 치료하고 짐을 나눠 들기", d: { perf: 6, hp: -4 }, kind: "good", result: "조금 늦었지만 모두 함께 도착했어요.", log: "다친 병사의 짐을 나눠 들었어요." },
      { label: "의지를 믿고 그대로 걷게 하기", d: { perf: -7, stress: 4 }, kind: "bad", result: "상처가 덧나 며칠을 못 걸었어요.", log: "다친 병사를 그대로 걷게 했어요." },
      { label: "먼저 가고 뒤따라오게 하기", d: { perf: -9, stress: 6 }, kind: "bad", result: "병사가 갈림길에서 길을 잃었어요.", log: "다친 병사를 뒤에 두고 갔어요." },
    ],
    real: "여럿이 걸을 땐 가장 느린 사람에게 속도를 맞춰요.",
    hard: "지친 몸으로 짐을 더 들었어요.",
  },
  {
    emoji: "📋",
    title: "오늘 안에 끝내라는 지시",
    text: "병사들은 지쳤고 일은 아직 절반이 남았어요.",
    options: [
      { label: "병사들 상태를 보고하고 쉬는 시간과 인원 요청하기", d: { perf: 7, stress: 4 }, kind: "good", result: "다른 분대가 와서 함께 끝냈어요.", log: "분대 상태를 알리고 도움을 받았어요." },
      { label: "지시니까 쉬지 않고 밀어붙이기", d: { perf: -8, hp: -8, stress: 7 }, kind: "bad", result: "병사 한 명이 허리를 다쳤어요.", log: "지친 분대를 쉬지 않고 일하게 했어요." },
      { label: "다 끝냈다고 보고하기", d: { perf: -12, stress: 7 }, kind: "bad", result: "밤에 안 쌓은 쪽으로 물이 샜어요.", log: "안 끝난 일을 끝났다고 보고했어요." },
    ],
    real: "현장 상태를 정확히 알려야 지휘관도 바르게 결정해요.",
    hard: "지시와 병사들 사이에 끼었어요.",
  },
];

export const soldierStages: Stage[] = [
  {
    time: "06:40",
    title: "분대, 앞으로 가",
    brief: "밤새 강이 넘쳐 마을에서 도움을 청했어요.",
    goals: ["장비와 물 챙기기", "진흙과 트럭 피하기"],
    tip: "분대장은 앞사람만이 아니라 맨 뒤 사람까지 살펴요.",
    Comp: March,
  },
  {
    time: "09:00",
    title: "떠내려온 지뢰 찾기",
    brief: "큰물에 지뢰가 마을까지 떠내려왔을 수 있어요.",
    goals: ["지뢰와 고철 가려내기", "지뢰에만 깃발 꽂기"],
    tip: "지뢰를 먼저 찾아야 주민과 병사가 안전하게 복구를 시작해요.",
    Comp: Mines,
  },
  {
    time: "11:00",
    title: "강둑을 지켜라",
    brief: "강물이 다시 불어나고 있어요.",
    goals: ["낮은 곳부터 모래주머니 쌓기"],
    tip: "모래주머니는 한 줄로 서서 손에서 손으로 넘기면 덜 지쳐요.",
    Comp: Levee,
  },
  {
    time: "14:00",
    title: "분대장의 오후",
    brief: "분대에 일이 3가지 생겼어요.",
    tip: "분대장은 일보다 사람을 먼저 살펴야 할 때가 많아요.",
    Comp: (p) => {
      const cards = useMemo(
        () => (p.mem.afternoon ??= shuffle(afternoon).slice(0, 3).map((c) => ({ ...c, options: shuffle(c.options) }))) as EventCard[],
        [p.mem],
      );
      return <EventStage {...p} cards={cards} />;
    },
  },
  {
    time: "22:00",
    title: "한밤의 경계 근무",
    brief: "모두 잠든 밤, 초소에 섰어요.",
    goals: ["암구호 외우기", "소리가 난 곳 확인하기"],
    tip: "경계 근무는 밤새 차례를 바꿔 가며 서요.",
    Comp: Night,
  },
];
