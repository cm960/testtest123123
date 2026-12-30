import { useMemo } from "react";
import { EventStage } from "../EventStage";
import { shuffle, type EventCard, type Stage } from "../types";
import Bells from "./Bells";
import Drop from "./Drop";
import Handover from "./Handover";
import Meds from "./Meds";
import Vitals from "./Vitals";

const afternoon: EventCard[] = [
  {
    emoji: "🚨",
    title: "환자가 넘어졌어요",
    text: "화장실 앞에 할머니가 주저앉아 있어요. \"괜찮아, 일으켜 줘.\"",
    options: [
      { label: "일으키지 않고 다친 곳부터 살핀 뒤 의사에게 알리기", d: { perf: 7, hp: -3 }, kind: "good", result: "손목이 부어 있어 바로 검사했어요.", log: "넘어진 환자를 먼저 살폈어요." },
      { label: "얼른 부축해서 침대로 옮기기", d: { perf: -9, stress: 6 }, kind: "bad", result: "움직이자 손목 통증이 더 심해졌어요.", log: "넘어진 환자를 바로 일으켰어요." },
      { label: "보호자가 올 때까지 옆에서 기다리기", d: { perf: -6, stress: 4 }, kind: "bad", result: "기다리는 동안 손목이 더 부었어요.", log: "넘어진 환자를 알리지 않고 기다렸어요." },
    ],
    real: "환자가 넘어지면 상태를 살피고 의사에게 알린 뒤 보고서도 써요.",
    hard: "잠깐 사이에 환자가 넘어졌어요.",
  },
  {
    emoji: "💉",
    title: "바늘에 손가락을 찔렸어요",
    text: "환자에게 썼던 주삿바늘이에요. 다음 주사 시간이 코앞이에요.",
    options: [
      { label: "바로 물과 비누로 씻고 보고하기", d: { perf: 5, stress: 4 }, kind: "good", result: "동료가 주사를 맡고, 나는 검사를 받았어요.", log: "바늘에 찔리고 바로 보고했어요." },
      { label: "밴드만 붙이고 주사부터 놓기", d: { hp: -8, stress: 9 }, kind: "bad", result: "감염됐을까 봐 하루 종일 불안했어요.", log: "바늘에 찔린 걸 숨겼어요." },
      { label: "씻기만 하고 아무에게도 말하지 않기", d: { hp: -3, stress: 7 }, kind: "bad", result: "필요한 검사를 받을 때를 놓쳤어요.", log: "바늘에 찔린 걸 보고하지 않았어요." },
    ],
    real: "바늘에 찔리면 바로 씻고 소독한 뒤 꼭 보고해요.",
    hard: "환자를 돌보다 내가 다쳤어요.",
  },
  {
    emoji: "☎️",
    title: "급한 전화 처방",
    text: "수술 중인 의사의 전화예요. \"그 환자 진통제 반 알 줘요!\"",
    options: [
      { label: "받아 적고, 환자 이름과 약을 다시 읽어 확인하기", d: { perf: 7, hp: -1 }, kind: "good", result: "다시 읽다가 다른 환자였다는 걸 알았어요.", log: "전화 처방을 되읽어 실수를 막았어요." },
      { label: "급하니까 들은 대로 바로 주기", d: { perf: -10, stress: 8 }, kind: "bad", result: "다른 환자에게 줄 뻔한 걸 동료가 막았어요.", log: "전화 처방을 확인하지 않았어요." },
      { label: "수술이 끝날 때까지 미루기", d: { perf: -5, stress: 4 }, kind: "bad", result: "환자가 두 시간을 더 아파했어요.", log: "급한 처방을 미뤘어요." },
    ],
    real: "전화로 받은 처방은 받아 적고 다시 읽어서 확인해요.",
    hard: "급할수록 더 정확해야 했어요.",
  },
  {
    emoji: "😡",
    title: "보호자가 소리를 질러요",
    text: "\"벨을 누른 지가 언젠데 이제 와요!\"",
    options: [
      { label: "사과하고, 환자부터 살핀 뒤 늦은 까닭 말하기", d: { perf: 6, stress: 5 }, kind: "good", result: "보호자가 목소리를 낮추고 걱정을 털어놓았어요.", log: "화난 보호자를 차분히 대했어요." },
      { label: "\"저도 바빠요\" 하고 돌아서기", d: { perf: -9, stress: 7 }, kind: "bad", result: "복도까지 큰 소리가 이어졌어요.", log: "화난 보호자를 두고 돌아섰어요." },
      { label: "말없이 듣고만 있기", d: { perf: -2, stress: 9 }, kind: "ok", result: "환자가 왜 벨을 눌렀는지 묻지 못했어요." },
    ],
    real: "심한 욕이나 위협은 혼자 참지 않고 동료와 병원에 알려요.",
    hard: "바쁜데 화난 말까지 들었어요.",
  },
  {
    emoji: "😣",
    title: "진통제를 더 달래요",
    text: "약을 먹은 지 한 시간밖에 안 됐는데 배가 더 아프대요.",
    options: [
      { label: "어디가 얼마나 아픈지 묻고 의사에게 알리기", d: { perf: 7, hp: -2 }, kind: "good", result: "배가 단단해져 있어 의사가 바로 왔어요.", log: "심해진 통증을 의사에게 알렸어요." },
      { label: "안쓰러우니 한 알 더 주기", d: { perf: -10, stress: 6 }, kind: "bad", result: "처방에 없는 약이라 큰일 날 뻔했어요.", log: "처방 없이 약을 더 주려 했어요." },
      { label: "\"조금만 참으세요\" 하기", d: { perf: -8, stress: 4 }, kind: "bad", result: "한 시간 뒤 상태가 더 나빠졌어요.", log: "심해진 통증을 넘겼어요." },
    ],
    real: "갑자기 심해진 통증은 몸이 보내는 신호일 수 있어요.",
    hard: "아픈 사람에게 바로 약을 줄 수 없었어요.",
  },
  {
    emoji: "🧼",
    title: "손 씻을 틈이 없어요",
    text: "한 환자의 상처를 보고 나왔는데 옆 환자가 급히 불러요.",
    options: [
      { label: "손을 소독하고 들어가기", d: { perf: 5, hp: -1 }, kind: "good", result: "잠깐이면 됐고, 균도 옮기지 않았어요.", log: "바빠도 손 소독을 지켰어요." },
      { label: "장갑을 꼈었으니 그냥 가기", d: { perf: -8, stress: 3 }, kind: "bad", result: "수간호사가 급히 불러 세웠어요.", log: "손 소독을 건너뛰었어요." },
      { label: "장갑만 새것으로 바꿔 끼기", d: { perf: -3 }, kind: "ok", result: "수간호사가 손 소독도 해야 한다고 알려 줬어요." },
    ],
    real: "장갑을 벗은 뒤에도, 환자가 바뀔 때도 손을 씻거나 소독해요.",
    hard: "하루에 수십 번 손을 씻었어요.",
  },
  {
    emoji: "🍙",
    title: "아직 점심을 못 먹었어요",
    text: "오후 1시가 넘었어요. 손이 조금 떨려요.",
    options: [
      { label: "동료에게 환자를 부탁하고 잠깐 먹기", d: { hp: 12, stress: -5 }, kind: "good", result: "10분 만에 먹고 나니 정신이 들었어요.", log: "동료와 교대해 끼니를 챙겼어요." },
      { label: "굶고 계속 일하기", d: { hp: -12, stress: 6 }, kind: "bad", result: "약 이름을 두 번이나 잘못 읽었어요.", log: "굶고 일하다 집중력이 떨어졌어요." },
      { label: "말없이 먹으러 가기", d: { hp: 8, perf: -7 }, kind: "bad", result: "그사이 울린 벨을 아무도 몰랐어요.", log: "말없이 자리를 비웠어요." },
    ],
    real: "자리를 비울 땐 동료에게 내 환자를 꼭 부탁해요.",
    hard: "밥 먹을 시간도 내기 어려웠어요.",
  },
  {
    emoji: "📝",
    title: "내 실수를 발견했어요",
    text: "오전 9시에 줄 약을 아직 안 줬어요. 아무도 몰라요.",
    options: [
      { label: "바로 의사에게 알리고 환자 살피기", d: { perf: 6, stress: 5 }, kind: "good", result: "의사가 약 시간을 다시 정해 줬어요.", log: "내 실수를 바로 알렸어요." },
      { label: "지금 주고 9시에 줬다고 적기", d: { perf: -10, stress: 9 }, kind: "bad", result: "다음 약과 시간이 너무 가까워졌어요.", log: "기록을 사실과 다르게 적었어요." },
      { label: "다음 약 시간에 두 배로 주기", d: { perf: -10, stress: 7 }, kind: "bad", result: "약이 너무 많다며 동료가 급히 막았어요.", log: "놓친 약을 두 배로 주려 했어요." },
    ],
    real: "실수를 바로 알려야 환자도 지키고 같은 실수도 막아요.",
    hard: "작은 실수도 크게 느껴졌어요.",
  },
];

export const nurseStages: Stage[] = [
  {
    time: "07:30",
    title: "아침 순회: 환자 상태 재기",
    brief: "오늘 맡은 환자 3명이 기다려요.",
    goals: ["맥박 재기", "이상한 수치 찾기"],
    tip: "간호사는 환자의 작은 변화를 가장 먼저 발견하는 사람이에요.",
    Comp: Vitals,
  },
  {
    time: "09:00",
    title: "약 주는 시간",
    brief: "약 카트가 병실 앞에 섰어요.",
    goals: ["처방과 다른 약 막기", "수액 속도 맞추기"],
    tip: "약을 주기 전에는 환자에게 이름과 생년월일을 직접 물어요.",
    Comp: Meds,
  },
  {
    time: "11:00",
    title: "호출벨이 울려요",
    brief: "여섯 병실의 벨이 울리기 시작해요.",
    goals: ["급한 병실부터 가기"],
    tip: "혼자 다 갈 수 없을 땐 동료에게 도움을 청하는 것도 실력이에요.",
    Comp: Bells,
  },
  {
    time: "12:10",
    title: "하던 일을 놓아야 할 때",
    brief: "겨우 일을 시작했는데 벨이 또 울려요.",
    goals: ["급한 벨인지 판단하기", "급하면 하던 일 놓고 가기"],
    tip: "못 끝낸 일을 적어 두면 급한 일이 끝난 뒤 이어서 할 수 있어요.",
    Comp: Drop,
  },
  {
    time: "13:10",
    title: "쉴 틈 없는 오후",
    brief: "병동에 일이 3가지 생겼어요.",
    tip: "간호사는 환자뿐 아니라 보호자의 불안도 함께 돌봐요.",
    Comp: (p) => {
      const cards = useMemo(
        () => (p.mem.afternoon ??= shuffle(afternoon).slice(0, 3).map((c) => ({ ...c, options: shuffle(c.options) }))) as EventCard[],
        [p.mem],
      );
      return <EventStage {...p} cards={cards} />;
    },
  },
  {
    time: "14:40",
    title: "인계: 다음 간호사에게",
    brief: "저녁 근무 간호사가 왔어요.",
    goals: ["환자마다 꼭 필요한 내용 전하기"],
    tip: "병동은 24시간 돌아가서 간호사들이 낮, 저녁, 밤을 나눠 맡아요.",
    Comp: Handover,
  },
];
