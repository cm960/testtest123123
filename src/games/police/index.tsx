import { useMemo } from "react";
import { EventStage } from "../EventStage";
import { shuffle, type EventCard, type Stage } from "../types";
import Traffic from "./Traffic";
import Cctv from "./Cctv";
import Dispatch from "./Dispatch";
import Night from "./Night";

const afternoon: EventCard[] = [
  {
    emoji: "🍺",
    title: "취한 사람이 욕을 해요",
    text: "길에서 소리 지르는 분을 말렸더니 저한테 욕을 퍼부어요.",
    options: [
      { label: "거리 두고 차분히 말하며 보호자 연락하기", d: { perf: 6, stress: 6 }, kind: "good", result: "가족이 와서 데려갔어요.", log: "취한 사람을 차분히 보호자에게 보냈어요." },
      { label: "같이 소리 지르기", d: { perf: -10, stress: 8 }, kind: "bad", result: "몸싸움이 됐고 민원이 들어왔어요.", log: "취객과 말다툼이 몸싸움이 됐어요." },
      { label: "바로 수갑 채우기", d: { perf: -6, stress: 4 }, kind: "bad", result: "과한 대응이라는 지적을 받았어요.", log: "욕만 한 사람에게 수갑부터 채웠어요." },
    ],
    real: "욕을 들어도 절차대로. 감정으로 대응하면 경찰이 책임져요.",
    hard: "욕을 들어도 참아야 할 때가 많아요.",
  },
  {
    emoji: "🧓",
    title: "할머니가 길을 잃었어요",
    text: "집이 어딘지 기억이 안 난다고 해요. 이름만 말해요.",
    options: [
      { label: "지구대로 모셔서 지문·실종 신고 조회하기", d: { perf: 7, hp: -3 }, kind: "good", result: "실종 신고가 있어 가족과 연결됐어요.", log: "길 잃은 어르신을 가족에게 보냈어요." },
      { label: "근처 집 같으니 혼자 찾아가시라고 하기", d: { perf: -12, stress: 6 }, kind: "bad", result: "저녁에 실종 신고가 들어왔어요.", log: "길 잃은 어르신을 혼자 보냈어요." },
    ],
    real: "기억이 흐린 어르신은 지문 사전등록으로 가족을 찾을 수 있어요.",
    hard: "가족을 찾을 때까지 곁을 지켜야 해요.",
  },
  {
    emoji: "📱",
    title: "보이스피싱 같은데",
    text: "은행에서 전화가 왔어요. 할아버지가 큰돈을 뽑으려 하는데 통화를 끊지 않는대요.",
    options: [
      { label: "은행으로 바로 가서 전화 끊게 하고 사정 듣기", d: { perf: 8, hp: -4 }, kind: "good", result: "검사를 사칭한 전화였어요. 돈을 지켰어요.", log: "보이스피싱 피해를 막았어요." },
      { label: "본인 돈이니 두기", d: { perf: -12, stress: 5 }, kind: "bad", result: "그날 저녁 피해 신고가 들어왔어요.", log: "보이스피싱 신고를 흘려들었어요." },
      { label: "전화로만 조심하시라고 하기", d: { perf: -5, stress: 3 }, kind: "ok", result: "할아버지는 전화 속 말을 더 믿었어요.", log: "보이스피싱을 전화로만 말렸어요." },
    ],
    real: "경찰·검찰·은행은 전화로 돈을 옮기라고 하지 않아요.",
    hard: "속고 있는 사람을 설득하는 게 범인을 잡는 것보다 어려워요.",
  },
  {
    emoji: "🚗",
    title: "접촉 사고 말다툼",
    text: "두 운전자가 서로 네 잘못이라며 큰 소리로 싸워요.",
    options: [
      { label: "차를 갓길로 빼게 하고 각자 이야기 듣기, 블랙박스 확인", d: { perf: 6, stress: 4 }, kind: "good", result: "영상에 다 찍혀 있어서 금방 정리됐어요.", log: "접촉 사고를 영상으로 정리했어요." },
      { label: "큰 차가 잘못이라고 판정하기", d: { perf: -8, stress: 5 }, kind: "bad", result: "잘못 판단해 민원이 들어왔어요.", log: "사고를 짐작으로 판정했어요." },
      { label: "보험사끼리 하라고 가기", d: { perf: -4, stress: 2 }, kind: "ok", result: "뒤차들이 한참 막혔어요.", log: "사고 차를 길에 두고 떠났어요." },
    ],
    real: "경찰은 판정이 아니라 사실 확인을 해요. 길부터 틔워요.",
    hard: "화난 두 사람 사이에서 중심을 잡아야 해요.",
  },
  {
    emoji: "🐕",
    title: "개가 사람을 물었대요",
    text: "공원에서 목줄 없는 개가 아이 손을 물었어요. 주인은 \"우리 개는 안 문다\"고 해요.",
    options: [
      { label: "아이 치료 먼저, 주인 인적사항과 개 상태 확인", d: { perf: 6, hp: -3 }, kind: "good", result: "아이는 병원으로, 주인은 조사를 받았어요.", log: "개 물림 사고를 절차대로 처리했어요." },
      { label: "주인 말만 듣고 돌려보내기", d: { perf: -10, stress: 4 }, kind: "bad", result: "아이 부모가 거세게 항의했어요.", log: "개 물림 사고를 주인 말만 듣고 끝냈어요." },
    ],
    real: "다친 사람 먼저, 그다음 책임을 가려요.",
    hard: "모두가 자기 말이 맞다고 해요.",
  },
  {
    emoji: "📸",
    title: "경찰 뭐 하냐는 영상",
    text: "아까 사거리에서 땀 흘리며 수신호하던 모습이 \"놀고 있다\"는 글과 함께 올라왔어요.",
    options: [
      { label: "신경 쓰지 않고 다음 신고로 가기", d: { stress: 5, perf: 2 }, kind: "good", result: "댓글에 '저분 아침부터 서 있었어요'가 달렸어요.", log: "비난 영상에 흔들리지 않고 일했어요." },
      { label: "글쓴이를 찾아 따지기", d: { perf: -6, stress: 8 }, kind: "bad", result: "더 큰 글이 올라왔어요.", log: "비난 글에 직접 대응해 일이 커졌어요." },
    ],
    real: "경찰은 늘 찍히고 평가받아요. 일로 보여 주는 수밖에 없어요.",
    hard: "열심히 해도 오해를 받을 때가 있어요.",
  },
  {
    emoji: "🏫",
    title: "학교 앞 불법 주차",
    text: "하교 시간, 학교 정문 앞에 차가 줄지어 서서 아이들이 차 사이로 나와요.",
    options: [
      { label: "먼저 빼 달라고 안내하고 안 비키면 단속", d: { perf: 6, hp: -3 }, kind: "good", result: "대부분 바로 뺐어요. 두 대는 과태료.", log: "학교 앞 불법 주차를 정리했어요." },
      { label: "바쁘니 넘어가기", d: { perf: -8 }, kind: "bad", result: "아이가 차 사이에서 튀어나와 사고가 날 뻔했어요.", log: "학교 앞 주차를 못 본 척했어요." },
      { label: "보이는 대로 전부 딱지", d: { perf: -2, stress: 5 }, kind: "ok", result: "학부모들이 지구대로 항의했어요.", log: "안내 없이 딱지부터 끊었어요." },
    ],
    real: "단속의 목적은 벌이 아니라 아이들이 다치지 않는 거예요.",
    hard: "미움받을 걸 알면서도 해야 하는 일이 있어요.",
  },
  {
    emoji: "🍱",
    title: "밥 먹다 무전",
    text: "오늘 첫 끼를 막 받았는데 \"인근 순찰차 지원 바람\" 무전이 와요.",
    options: [
      { label: "숟가락 놓고 바로 출동", d: { hp: -6, stress: 4, perf: 5 }, kind: "good", result: "식당 주인이 다시 데워 준다고 했어요.", log: "식사를 두고 지원 출동했어요." },
      { label: "다른 차가 가겠지 하고 먹기", d: { perf: -8, stress: 3 }, kind: "bad", result: "가장 가까운 차가 우리였어요.", log: "지원 무전을 미뤘어요." },
    ],
    real: "지구대 경찰에게 식사 시간은 정해져 있지 않아요.",
    hard: "밥을 끝까지 먹는 날이 드물어요.",
  },
];

export const policeStages: Stage[] = [
  {
    time: "08:00",
    title: "꺼진 신호등",
    brief: "출근길 사거리 신호등이 고장 났어요.",
    goals: ["한 방향씩 열어 차 흘려보내기", "기다리는 보행자 먼저 건네기"],
    tip: "신호등 하나가 꺼지면 경찰 한 명이 신호등이 돼요.",
    Comp: Traffic,
  },
  {
    time: "10:30",
    title: "소매치기 신고",
    brief: "시장에서 지갑을 훔쳐 달아났대요.",
    goals: ["인상착의가 같은 사람을 화면마다 찾기"],
    tip: "CCTV 추적은 참을성 싸움이에요.",
    Comp: Cctv,
  },
  {
    time: "13:00",
    title: "112 신고 접수",
    brief: "전화가 쉬지 않고 울려요.",
    goals: ["신고를 급한 순서로 나누기", "바로 출동이면 가장 가까운 순찰차 보내기"],
    tip: "모든 신고가 급한 건 아니지만, 모든 신고는 그 사람에겐 급해요.",
    Comp: Dispatch,
  },
  {
    time: "15:00",
    title: "순경의 오후",
    brief: "오후에 생긴 일 3가지.",
    tip: "경찰 일의 절반은 법보다 사람 대하기예요.",
    Comp: (p) => {
      const cards = useMemo(
        () => (p.mem.afternoon ??= shuffle(afternoon).slice(0, 3).map((c) => ({ ...c, options: shuffle(c.options) }))) as EventCard[],
        [p.mem],
      );
      return <EventStage {...p} cards={cards} />;
    },
  },
  {
    time: "21:00",
    title: "야간 순찰",
    brief: "불 꺼진 골목을 걸어요.",
    goals: ["이상한 곳 4군데 찾기", "찾을 때마다 할 일 정하기"],
    tip: "교대는 아침이에요. 밤은 이제 시작이에요.",
    Comp: Night,
  },
];
