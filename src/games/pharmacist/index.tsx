import { useMemo } from "react";
import { EventStage } from "../EventStage";
import { shuffle, type EventCard, type Stage } from "../types";
import Closing from "./Closing";
import Counsel from "./Counsel";
import Fill from "./Fill";
import Review from "./Review";

const afternoon: EventCard[] = [
  {
    emoji: "🙏",
    title: "항생제만 그냥 주세요",
    text: "\"지난번이랑 똑같이 아파요. 병원 갈 시간이 없어요.\"",
    options: [
      { label: "처방이 필요한 까닭을 말하고 가까운 병원 알려 주기", d: { perf: 6, stress: 3 }, kind: "good", result: "투덜대던 손님이 진료를 받고 돌아왔어요.", log: "처방 없이 항생제를 주지 않았어요." },
      { label: "단골이니 이번만 이틀 치 주기", d: { perf: -11, stress: 5 }, kind: "bad", result: "이번에는 전혀 다른 병이었어요.", log: "처방 없이 항생제를 줬어요." },
    ],
    real: "처방이 필요한 약은 단골에게도 그냥 줄 수 없어요.",
    hard: "사정이 딱해도 거절해야 했어요.",
  },
  {
    emoji: "👥",
    title: "이름이 같은 손님",
    text: "\"김민수 님\" 하고 부르자 두 사람이 일어났어요.",
    options: [
      { label: "생년월일을 묻고 처방전과 맞춰 보기", d: { perf: 6, hp: -1 }, kind: "good", result: "먼저 손을 내민 사람의 약이 아니었어요.", log: "이름이 같은 손님을 구분했어요." },
      { label: "먼저 온 사람에게 건네기", d: { perf: -10, stress: 7 }, kind: "bad", result: "문을 나선 손님을 뛰어가 붙잡았어요.", log: "다른 사람의 약을 건넸어요." },
    ],
    real: "약을 건넬 때는 이름 말고도 한 가지를 더 확인해요.",
    hard: "약이 뒤바뀔까 봐 늘 긴장했어요.",
  },
  {
    emoji: "😤",
    title: "왜 이렇게 오래 걸려요",
    text: "의사와 통화가 안 돼 20분째 기다리는 손님이에요.",
    options: [
      { label: "무엇을 확인 중인지 말하고 걸릴 시간 알려 주기", d: { perf: 6, stress: 3 }, kind: "good", result: "손님이 자리에 앉아 기다려 줬어요.", log: "늦는 까닭을 솔직히 말했어요." },
      { label: "확인을 건너뛰고 약 주기", d: { perf: -11, stress: 6 }, kind: "bad", result: "뒤늦게 의사가 양이 틀렸다고 했어요.", log: "재촉에 밀려 확인을 건너뛰었어요." },
      { label: "\"기다리세요\"라고만 하기", d: { perf: -3, stress: 6 }, kind: "ok", result: "손님의 한숨이 점점 커졌어요." },
    ],
    real: "처방이 의심스러우면 확인한 뒤에 조제해야 해요.",
    hard: "안전을 지키느라 싫은 소리를 들었어요.",
  },
  {
    emoji: "🤕",
    title: "두통약을 또 사러 왔어요",
    text: "이번 주만 세 번째예요. \"요즘 매일 먹어요.\"",
    options: [
      { label: "언제부터 아팠는지 묻고 진료 권하기", d: { perf: 6, hp: -1 }, kind: "good", result: "손님이 다음 날 병원을 예약했어요.", log: "매일 먹는 두통약을 살폈어요." },
      { label: "더 센 약을 권하기", d: { perf: -8, stress: 3 }, kind: "bad", result: "두통은 그대로고 속까지 쓰려졌어요.", log: "까닭을 묻지 않고 센 약을 권했어요." },
      { label: "말없이 팔기", d: { perf: -5 }, kind: "bad", result: "손님은 다음 주에도 두통약을 사러 왔어요.", log: "잦은 두통을 그냥 넘겼어요." },
    ],
    real: "두통약을 너무 자주 먹으면 오히려 두통이 심해질 수 있어요.",
    hard: "약을 파는 것보다 말리는 게 어려웠어요.",
  },
  {
    emoji: "📭",
    title: "처방된 약이 떨어졌어요",
    text: "이름은 다르지만 성분과 양이 같은 약이 있어요.",
    options: [
      { label: "손님에게 설명하고 동의를 받은 뒤 의사에게도 알리기", d: { perf: 6, hp: -2 }, kind: "good", result: "손님이 안심하고 약을 받아 갔어요.", log: "약을 바꿀 때 동의를 받았어요." },
      { label: "성분이 같으니 말없이 바꾸기", d: { perf: -8, stress: 5 }, kind: "bad", result: "약 모양이 달라 손님이 놀라 전화했어요.", log: "말없이 약을 바꿨어요." },
    ],
    real: "성분이 같아도 약을 바꾸면 환자와 의사에게 알려요.",
    hard: "필요한 약이 늘 있지는 않았어요.",
  },
  {
    emoji: "😨",
    title: "잘못 나간 약",
    text: "정리하다 보니 한 손님에게 약이 하루치 덜 나갔어요.",
    options: [
      { label: "바로 전화해 사과하고 약 챙겨 주기", d: { perf: 6, stress: 4 }, kind: "good", result: "손님이 저녁 약을 거르지 않았어요.", log: "내 실수를 바로 알렸어요." },
      { label: "손님이 연락할 때까지 기다리기", d: { perf: -10, stress: 9 }, kind: "bad", result: "손님은 약이 끝난 줄 알고 먹지 않았어요.", log: "실수를 알고도 기다렸어요." },
    ],
    real: "실수를 빨리 알릴수록 환자가 안전해요.",
    hard: "작은 실수도 손님의 건강이 걸려 있었어요.",
  },
  {
    emoji: "📞",
    title: "아이가 약을 삼켰대요",
    text: "\"할머니 혈압약을 먹은 것 같아요. 어떡해요.\"",
    options: [
      { label: "119에 연락하고 약 봉투를 챙겨 응급실로 가게 하기", d: { perf: 8, stress: 5 }, kind: "good", result: "의사가 약 봉투를 보고 바로 치료했어요.", log: "약을 삼킨 아이를 응급실로 보냈어요." },
      { label: "집에서 토하게 하라고 하기", d: { perf: -11, stress: 8 }, kind: "bad", result: "아이가 토하다 숨이 막힐 뻔했어요.", log: "위험한 응급 방법을 알려 줬어요." },
      { label: "괜찮은지 지켜보라고 하기", d: { perf: -10, stress: 7 }, kind: "bad", result: "한 시간 뒤 아이가 축 처졌어요.", log: "약을 삼킨 아이를 지켜보게 했어요." },
    ],
    real: "아이가 약을 삼키면 억지로 토하게 하지 말고 바로 병원에 가요.",
    hard: "전화 한 통에 아이의 안전이 걸려 있었어요.",
  },
  {
    emoji: "🗑️",
    title: "남은 약 한 봉지",
    text: "\"집에 묵은 약이 많은데 변기에 버리면 되죠?\"",
    options: [
      { label: "폐의약품 수거함에 버리는 법 알려 주기", d: { perf: 5 }, kind: "good", result: "손님이 묵은 약을 모두 모아 가져왔어요.", log: "남은 약 버리는 법을 알려 줬어요." },
      { label: "그렇게 버려도 된다고 하기", d: { perf: -7, stress: 2 }, kind: "bad", result: "약 성분이 물에 섞여 흘러갔어요.", log: "약을 변기에 버리게 했어요." },
      { label: "아까우니 두었다 먹으라고 하기", d: { perf: -9, stress: 2 }, kind: "bad", result: "손님이 유효기간이 지난 약을 먹었어요.", log: "묵은 약을 먹게 했어요." },
    ],
    real: "남은 약은 폐의약품 수거함에 따로 버려요.",
    hard: "조제 말고도 물어보는 일이 많았어요.",
  },
];

export const pharmacistStages: Stage[] = [
  {
    time: "09:00",
    title: "처방전 검토",
    brief: "문을 열자마자 처방전이 쌓였어요.",
    goals: ["손님 기록과 처방 비교하기", "위험한 약 막기"],
    tip: "약사는 처방이 이상하면 의사에게 확인한 뒤에 조제해요.",
    Comp: Review,
  },
  {
    time: "10:30",
    title: "약 조제",
    brief: "조제실 안쪽에 약 상자가 가득해요.",
    goals: ["알약 나눠 담기", "가루약 똑같이 나누기"],
    tip: "이름이나 모양이 비슷한 약은 서로 떨어뜨려 보관해요.",
    Comp: Fill,
  },
  {
    time: "11:40",
    title: "복약지도",
    brief: "설명을 들은 손님이 이해한 대로 다시 말해요.",
    tip: "약사는 약을 줄 때 먹는 방법을 꼭 설명해야 해요.",
    Comp: Counsel,
  },
  {
    time: "14:00",
    title: "바쁜 오후",
    brief: "약국에 일이 3가지 생겼어요.",
    tip: "동네 약국은 몸이 불편할 때 가장 먼저 찾는 곳이기도 해요.",
    Comp: (p) => {
      const cards = useMemo(
        () => (p.mem.afternoon ??= shuffle(afternoon).slice(0, 3).map((c) => ({ ...c, options: shuffle(c.options) }))) as EventCard[],
        [p.mem],
      );
      return <EventStage {...p} cards={cards} />;
    },
  },
  {
    time: "18:30",
    title: "마감 점검",
    brief: "마지막 손님이 나갔어요.",
    goals: ["선반의 약 확인하기", "남은 알약 세기"],
    tip: "수면제처럼 엄격히 관리하는 약은 따로 잠가 두고 기록해요.",
    Comp: Closing,
  },
];
