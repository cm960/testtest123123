import { EventStage } from "../EventStage";
import { shuffle, type EventCard, type Stage } from "../types";
import Case from "./Case";
import { caseOf } from "./cases";
import Triage from "./Triage";

const evening: EventCard[] = [
  {
    emoji: "😤",
    title: "화가 난 보호자",
    text: "대기실에서 보호자가 소리를 높여요. \"왜 우리 애보다 늦게 온 사람을 먼저 봐요!\"",
    options: [
      { label: "위급한 환자부터 보는 이유를 차분히 설명하고, 기다릴 시간을 알려 드린다", d: { perf: 8, stress: 6 }, kind: "good", result: "보호자가 \"그런 거였군요\" 하며 자리에 앉았어요.", log: "항의하는 보호자에게 중증도 분류를 차분히 설명했어요." },
      { label: "시끄러우니 순서를 바꿔 준다", d: { perf: -12, stress: 4 }, kind: "bad", result: "더 위급한 환자의 진료가 늦어졌어요.", log: "항의에 밀려 진료 순서를 바꿔서 위급한 환자가 늦어졌어요." },
      { label: "못 들은 척 지나간다", d: { perf: -8, stress: 8 }, kind: "bad", result: "보호자가 더 화가 나서 대기실이 시끄러워졌어요.", log: "항의하는 보호자를 무시해서 일이 더 커졌어요." },
    ],
    real: "응급실은 위급한 정도(KTAS 5단계)로 순서를 정해요. 기다리는 사람에게 이유를 알려 주는 것도 의료진의 일이에요.",
    hard: "기다림에 지친 보호자의 화를 마주해야 했어요.",
  },
  {
    emoji: "🥱",
    title: "벌써 눈이 감겨요",
    text: "아침 9시부터 쉬지 못했어요. 곧 밤 당직도 시작돼요.",
    options: [
      { label: "급한 환자가 없는지 확인하고 동료에게 맡긴 뒤 15분 쪽잠", d: { hp: 15, perf: 2 }, kind: "good", result: "잠깐이지만 머리가 맑아졌어요.", log: "너무 피곤할 때 동료에게 부탁하고 잠깐 쉬었어요." },
      { label: "커피를 세 잔 연달아 마신다", d: { hp: 5, stress: 10 }, kind: "ok", result: "잠은 깼지만 가슴이 두근거려요." },
      { label: "의사는 참아야 한다며 그냥 버틴다", d: { hp: -10, stress: 6, perf: -5 }, kind: "bad", result: "차트의 같은 줄을 세 번 읽었어요. 피곤하면 실수해요.", log: "너무 피곤한데 쉬지 않고 버티다가 집중이 흐려졌어요." },
    ],
    real: "수련 중인 의사는 밤새 당직을 서는 일이 많아요. 피로를 관리하고 서로 돕는 게 환자를 지키는 일이기도 해요.",
    hard: "낮 진료를 마치고 밤 당직까지 서야 했어요.",
  },
  {
    emoji: "📱",
    title: "인터넷에서 봤어요!",
    text: "환자가 휴대폰을 내밀어요. \"인터넷에서 이 치료가 최고래요!\" 하지만 이 환자에겐 맞지 않는 치료예요.",
    options: [
      { label: "왜 맞지 않는지 쉽게 설명하고, 할 수 있는 치료를 함께 고른다", d: { perf: 10, stress: 4 }, kind: "good", result: "환자가 \"제 몸에 맞는 게 따로 있군요\" 하며 함께 정했어요.", log: "인터넷 정보를 믿는 환자에게 근거를 들어 설명하고 함께 결정했어요." },
      { label: "환자가 원하니 그대로 처방한다", d: { perf: -12, stress: 2 }, kind: "bad", result: "효과도 없고 부작용이 걱정돼요.", log: "환자가 조르는 대로 맞지 않는 치료를 처방했어요." },
      { label: "\"제가 의사예요!\" 하고 화를 낸다", d: { perf: -10, stress: 8 }, kind: "bad", result: "환자가 마음을 닫고 다른 병원에 가겠대요.", log: "환자에게 화를 내서 믿음을 잃었어요." },
    ],
    real: "의사는 치료를 혼자 정하지 않고 환자와 함께 정해요. 인터넷 정보는 그 사람에게 맞지 않을 때가 있어요.",
    hard: "인터넷 정보를 믿는 환자를 설득해야 했어요.",
  },
  {
    emoji: "💉",
    title: "간호사의 전화",
    text: "\"처방하신 약이 평소보다 열 배 많아요. 맞나요?\"",
    options: [
      { label: "처방을 바로 확인해 고치고, 알려 줘서 고맙다고 한다", d: { perf: 8, stress: 3 }, kind: "good", result: "약이 들어가기 전에 숫자를 고쳤어요.", log: "간호사의 확인을 듣고 처방을 고쳤어요." },
      { label: "바쁘니 적힌 대로 주사하라고 한다", d: { perf: -14, stress: 8 }, kind: "bad", result: "간호사가 다시 막아 큰 사고를 피했어요.", log: "처방을 다시 보지 않았어요." },
      { label: "일단 멈추고, 회진이 끝난 뒤에 보겠다고 한다", d: { perf: -3, stress: 4 }, kind: "ok", result: "사고는 없었지만 환자가 약을 늦게 맞았어요." },
    ],
    real: "병원에서는 의사·간호사·약사가 처방을 서로 확인해요.",
    hard: "숫자 하나가 환자를 위험하게 할 수 있었어요.",
  },
  {
    emoji: "🛋️",
    title: "나쁜 소식을 전해야 해요",
    text: "검사에서 큰 병이 의심돼요. 환자가 복도에서 결과를 물어요.",
    options: [
      { label: "조용한 방으로 옮겨, 결과와 다음 검사를 천천히 말한다", d: { perf: 9, stress: 7 }, kind: "good", result: "환자가 한참 뒤 궁금한 것을 물었어요.", log: "조용한 곳에서 결과를 설명했어요." },
      { label: "복도에서 바로 결과를 말하고 다음 환자에게 간다", d: { perf: -9, stress: 6 }, kind: "bad", result: "환자가 복도에 혼자 남았어요.", log: "복도에서 나쁜 소식을 전했어요." },
      { label: "별일 아니라고 안심시키고 결과는 말하지 않는다", d: { perf: -12, stress: 6 }, kind: "bad", result: "환자가 다음 검사를 미루려고 해요.", log: "검사 결과를 숨겼어요." },
    ],
    real: "의사는 듣기 힘든 결과도 환자가 이해하도록 설명해요.",
    hard: "환자에게 나쁜 소식을 전해야 했어요.",
  },
  {
    emoji: "☎️",
    title: "친척이라는 전화",
    text: "\"이모인데요, 입원한 조카 병명이 뭐예요?\" 환자에게 들은 말은 없어요.",
    options: [
      { label: "환자 동의 없이는 말할 수 없다고 하고, 환자에게 전화를 알린다", d: { perf: 8, stress: 3 }, kind: "good", result: "환자가 직접 이모에게 전화했어요.", log: "환자의 정보를 지켰어요." },
      { label: "가족이니 병명과 치료 계획을 자세히 알려 준다", d: { perf: -12, stress: 6 }, kind: "bad", result: "환자가 왜 말했느냐며 속상해했어요.", log: "동의 없이 환자 정보를 말했어요." },
      { label: "병명은 빼고 심한 병은 아니라고만 말한다", d: { perf: -7, stress: 4 }, kind: "bad", result: "환자가 숨기고 싶던 입원 사실이 알려졌어요.", log: "환자 상태를 허락 없이 전했어요." },
    ],
    real: "의사는 진료하며 알게 된 환자의 비밀을 지켜야 해요.",
    hard: "걱정하는 가족에게도 답하지 못할 때가 있었어요.",
  },
];

function eveningCards(mem: Record<string, unknown>) {
  if (!mem.doctorEvening) mem.doctorEvening = shuffle(evening).slice(0, 3).map((card) => ({ ...card, options: shuffle(card.options) }));
  return mem.doctorEvening as EventCard[];
}

export const doctorStages: Stage[] = [
  {
    time: "09:00",
    title: "오전 외래: 첫 환자",
    brief: "아이가 보호자 손을 잡고 들어와요.",
    goals: ["질문 3개를 골라 단서(🔎) 찾기", "꼭 필요한 검사만 고르기", "진단·치료를 고르고 쉬운 말로 설명하기"],
    tip: "진단의 출발점은 질문(문진)이에요. 환자 이야기를 듣고, 진찰하고, 검사로 확인해요.",
    Comp: (p) => <Case {...p} data={caseOf(p.mem, "first")} />,
  },
  {
    time: "10:30",
    title: "오전 외래: 두 번째 환자",
    brief: "아파서 얼굴을 찡그린 환자가 들어와요.",
    goals: ["어디가 어떻게 아픈지 묻기", "원인을 볼 수 있는 검사 고르기", "쉬운 말로 설명하기"],
    tip: "검사는 많이 할수록 좋은 게 아니에요. 꼭 필요한 검사만 해야 환자가 덜 기다려요.",
    Comp: (p) => <Case {...p} data={caseOf(p.mem, "second")} />,
  },
  {
    time: "14:00",
    title: "응급실 지원: 누구를 먼저 볼까?",
    brief: "기다리는 환자 네 명의 진료 순서를 정해요.",
    goals: ["가장 위급한 환자부터 차례로 누르기", "'이 순서로 진료하기' 누르기"],
    tip: "응급실은 먼저 온 순서가 아니라 더 위급한 환자부터 봐요. 그래서 먼저 상태를 살피고 순서를 정해요.",
    Comp: Triage,
  },
  {
    time: "18:00",
    title: "쉴 틈 없는 병원",
    brief: "저녁에 생긴 일 3가지, 어떻게 할까요?",
    goals: ["상황을 읽고 행동 고르기", "결과와 '실제로는'을 확인하기"],
    tip: "의사가 되려면 의대 6년 뒤 국가시험에 합격해야 해요. 전문의는 인턴 1년, 레지던트 3~4년을 더 수련해요.",
    Comp: (p) => <EventStage {...p} cards={eveningCards(p.mem)} />,
  },
  {
    time: "22:00",
    title: "밤 당직: 응급 환자",
    brief: "밤늦게 응급실 문이 열려요.",
    goals: ["빠르게 질문해 단서 찾기", "가장 급한 검사 고르기", "지체 없이 치료 시작하기"],
    tip: "응급 환자는 치료가 늦을수록 위험해서 꼭 필요한 검사부터 해요.",
    Comp: (p) => <Case {...p} data={caseOf(p.mem, "night")} />,
  },
];
