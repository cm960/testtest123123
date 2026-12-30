import { useMemo } from "react";
import { EventStage } from "../EventStage";
import { shuffle, type EventCard, type Stage } from "../types";
import Desk from "./Desk";
import Dinner from "./Dinner";
import Rescue from "./Rescue";
import Talk from "./Talk";

const cards: EventCard[] = [
  {
    emoji: "🎁",
    title: "비싼 시계를 선물로 받았어요",
    text: "회담에서 만난 회사 사장이 몰래 건넸어요.",
    options: [
      { label: "고맙지만 받을 수 없다고 돌려주기", d: { perf: 8, stress: 3 }, kind: "good", result: "사장이 머쓱해했지만 이해했어요.", log: "비싼 선물을 돌려줬어요." },
      { label: "예의상 받아 두기", d: { perf: -10, stress: 7 }, kind: "bad", result: "사장이 자기 회사를 뽑아 달라고 부탁해 왔어요.", log: "받으면 안 될 선물을 받았어요." },
      { label: "동료에게 주기", d: { perf: -8, stress: 6 }, kind: "bad", result: "동료까지 곤란해졌어요.", log: "받은 선물을 동료에게 넘겼어요." },
    ],
    real: "공무원은 일과 관련된 사람의 비싼 선물을 받으면 안 돼요.",
    hard: "상대가 서운하지 않게 거절해야 했어요.",
  },
  {
    emoji: "📰",
    title: "기자가 비밀 회담을 물어봐요",
    text: "아직 발표하지 않은 내용을 벌써 아는 것 같아요.",
    options: [
      { label: "지금은 말할 수 없다고 하기", d: { perf: 7, stress: 3 }, kind: "good", result: "두 나라가 약속한 날에 함께 발표했어요.", log: "발표 전까지 비밀을 지켰어요." },
      { label: "조금만 귀띔해 주기", d: { perf: -10, stress: 9 }, kind: "bad", result: "다음 날 신문에 실려 회담이 미뤄졌어요.", log: "회담 내용을 기자에게 흘렸어요." },
      { label: "그런 회담은 없다고 하기", d: { perf: -8, stress: 6 }, kind: "bad", result: "거짓말인 게 드러나 믿음을 잃었어요.", log: "기자에게 거짓말을 했어요." },
    ],
    real: "말할 수 없을 때는 거짓말 대신 말할 수 없다고 해요.",
    hard: "아는 것도 모두 말할 수는 없었어요.",
  },
  {
    emoji: "🗺️",
    title: "지도에 동해 이름이 틀렸어요",
    text: "이 나라 교과서에 ‘일본해’라고만 적혀 있어요.",
    options: [
      { label: "자료를 모아 출판사에 고쳐 달라고 하기", d: { perf: 8, hp: -4, stress: 3 }, kind: "good", result: "출판사가 다음 책에 ‘동해’를 넣기로 했어요.", log: "자료를 들고 동해 이름을 알렸어요." },
      { label: "인터넷에 화난 글 올리기", d: { perf: -7, stress: 6 }, kind: "bad", result: "이 나라 사람들과 말다툼이 났어요.", log: "나라를 대표하는 자리에서 화를 냈어요." },
      { label: "작은 일이니 넘어가기", d: { perf: -4, stress: 1 }, kind: "ok", result: "내년에도 같은 교과서가 나왔어요." },
    ],
    real: "잘못 알려진 우리나라 정보를 바로잡는 것도 외교관의 일이에요.",
    hard: "이름 하나를 바꾸려고 오래 설득했어요.",
  },
  {
    emoji: "📢",
    title: "대사관 앞에 사람들이 모였어요",
    text: "우리나라에 화가 난 시민 수십 명이 소리치고 있어요.",
    options: [
      { label: "경찰에 안전을 부탁하고 의견 듣기", d: { perf: 8, stress: 5 }, kind: "good", result: "대표 한 명을 만나 편지를 받았어요.", log: "화난 사람들의 말을 차분히 들었어요." },
      { label: "나가서 큰 소리로 따지기", d: { perf: -10, hp: -5, stress: 10 }, kind: "bad", result: "그 모습이 저녁 뉴스에 나왔어요.", log: "시민들과 말싸움을 했어요." },
      { label: "문을 닫고 모른 척하기", d: { perf: -4, stress: 5 }, kind: "ok", result: "다음 날 더 많은 사람이 모였어요." },
    ],
    real: "대사관은 있는 나라의 경찰이 지켜 주게 되어 있어요.",
    hard: "내가 하지 않은 일로 욕을 들었어요.",
  },
  {
    emoji: "🌙",
    title: "새벽 3시에 전화가 와요",
    text: "서울은 낮이라 급한 자료를 달라고 해요.",
    options: [
      { label: "지금 아는 것만 먼저 보내기", d: { perf: 7, hp: -6, stress: 4 }, kind: "good", result: "나머지는 아침에 확인해 보내기로 했어요.", log: "아는 것과 모르는 것을 나눠 보고했어요." },
      { label: "짐작한 숫자까지 채워 보내기", d: { perf: -10, stress: 7 }, kind: "bad", result: "틀린 숫자가 회의에 그대로 쓰였어요.", log: "확인하지 않은 숫자를 보고했어요." },
      { label: "전화를 받지 않기", d: { perf: -7, hp: 2, stress: 6 }, kind: "bad", result: "서울에서는 자료 없이 회의를 했어요.", log: "급한 전화를 받지 않았어요." },
    ],
    real: "시차 때문에 밤에도 본국과 연락할 때가 있어요.",
    hard: "자다 깨서 보고서를 썼어요.",
  },
  {
    emoji: "🍽️",
    title: "못 먹는 음식이 나왔어요",
    text: "이 나라에서 귀한 손님에게만 주는 벌레 튀김이에요.",
    options: [
      { label: "고마움을 전하고 조금 맛보기", d: { perf: 8, stress: 4 }, kind: "good", result: "주인이 활짝 웃으며 만드는 법을 알려 줬어요.", log: "낯선 음식에도 고마움을 전했어요." },
      { label: "얼굴을 찌푸리고 접시 밀기", d: { perf: -9, stress: 5 }, kind: "bad", result: "식탁이 조용해졌어요.", log: "정성껏 준비한 음식을 밀어냈어요." },
      { label: "몰래 냅킨에 숨기기", d: { perf: -5, stress: 6 }, kind: "bad", result: "옆자리 손님이 보고 말았어요.", log: "음식을 숨기다 들켰어요." },
    ],
    real: "다른 나라의 예절을 미리 배우고 존중하는 것도 중요해요.",
    hard: "낯선 문화에 날마다 맞춰야 했어요.",
  },
  {
    emoji: "🗣️",
    title: "통역이 말을 잘못 옮겼어요",
    text: "‘생각해 보겠다’가 ‘그렇게 하겠다’로 전해졌어요.",
    options: [
      { label: "바로 멈추고 뜻을 다시 말하기", d: { perf: 8, stress: 3 }, kind: "good", result: "상대도 다시 확인해 줘서 고맙다고 했어요.", log: "잘못 전해진 말을 바로 고쳤어요." },
      { label: "끝난 뒤에 말하기", d: { perf: -7, stress: 7 }, kind: "bad", result: "상대는 벌써 자기 나라에 약속했다고 알렸어요.", log: "틀린 통역을 늦게 고쳤어요." },
      { label: "통역사를 나무라기", d: { perf: -6, stress: 6 }, kind: "bad", result: "회담장 분위기가 얼어붙었어요.", log: "모두 앞에서 통역사를 나무랐어요." },
    ],
    real: "나라 사이의 약속은 말 한마디로 뜻이 달라져요.",
    hard: "낱말 하나까지 귀 기울여야 했어요.",
  },
  {
    emoji: "📦",
    title: "다음 달에 또 이사해야 한대요",
    text: "이제 막 친구를 사귄 딸이 울어요.",
    options: [
      { label: "가족과 이야기하고 함께 준비하기", d: { perf: 5, stress: -5 }, kind: "good", result: "딸이 친구들과 편지를 주고받기로 했어요.", log: "가족의 마음을 먼저 들었어요." },
      { label: "일이니까 참으라고 하기", d: { perf: -3, stress: 8 }, kind: "bad", result: "딸이 며칠 동안 말을 하지 않았어요.", log: "가족에게 참으라고만 했어요." },
      { label: "떠나기 전날까지 숨기기", d: { perf: -5, stress: 10 }, kind: "bad", result: "딸이 작별 인사도 못 하고 떠났어요.", log: "이사 소식을 가족에게 숨겼어요." },
    ],
    real: "외교관은 몇 년마다 일하는 나라가 바뀌어요.",
    hard: "정든 사람들과 또 헤어져야 했어요.",
  },
];

export const diplomatStages: Stage[] = [
  {
    time: "09:00",
    title: "대사관 창구 열기",
    brief: "문을 열기도 전에 우리 국민이 줄을 섰어요.",
    goals: ["도울 일과 못 할 일 가리기", "급한 여권 만들기"],
    tip: "안 되는 일도 다른 방법을 함께 찾아 주려고 해요.",
    Comp: Desk,
  },
  {
    time: "11:00",
    title: "아르벨과 회담하기",
    brief: "두 나라가 여섯 가지를 한꺼번에 정하는 날이에요.",
    goals: ["상대에게 중요한 것 알아내기", "주고받아 약속 맺기"],
    tip: "회담이 끝나면 오간 말을 정리해 우리나라에 보고해요.",
    Comp: Talk,
  },
  {
    time: "14:00",
    title: "오후의 돌발 상황",
    brief: "내 말과 행동을 사람들은 한국으로 봐요.",
    tip: "외교관의 말 한마디는 나라의 말로 들려요.",
    Comp: (p) => {
      const three = useMemo(
        () => (p.mem.cards ??= shuffle(cards).slice(0, 3).map((c) => ({ ...c, options: shuffle(c.options) }))) as EventCard[],
        [p.mem],
      );
      return <EventStage {...p} cards={three} />;
    },
  },
  {
    time: "18:00",
    title: "만찬 준비하기",
    brief: "한 시간 뒤면 손님들이 도착해요.",
    goals: ["태극기 바르게 달기", "손님 자리 정하기"],
    tip: "함께 밥을 먹으며 친해지면 다음 회담이 쉬워져요.",
    Comp: Dinner,
  },
  {
    time: "23:00",
    title: "우리 국민 데려오기",
    brief: "강이 넘쳐 우리 국민 여섯 팀이 갇혔어요.",
    goals: ["지도에 길 그려 태우기", "대사관에 내려 주기"],
    tip: "해외에서 위급할 때는 영사안전콜센터가 하루 종일 전화를 받아요.",
    Comp: Rescue,
  },
];
