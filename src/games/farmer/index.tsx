import { useMemo } from "react";
import { EventStage } from "../EventStage";
import { shuffle, type EventCard, type Stage } from "../types";
import Water from "./Water";
import Leaves from "./Leaves";
import Harvest from "./Harvest";
import Market from "./Market";

const afternoon: EventCard[] = [
  {
    emoji: "🌧️",
    title: "갑자기 소나기",
    text: "하우스 옆 노지 밭에 널어 둔 고추가 있어요.",
    options: [
      { label: "하던 일 멈추고 고추부터 걷기", d: { perf: 6, hp: -6 }, kind: "good", result: "비 맞기 전에 다 걷었어요.", log: "소나기 전에 고추를 걷었어요." },
      { label: "금방 그치겠지 하고 두기", d: { perf: -10, stress: 6 }, kind: "bad", result: "고추가 젖어 곰팡이가 났어요.", log: "소나기에 말리던 고추를 버렸어요." },
      { label: "비닐만 대충 덮기", d: { perf: -3, hp: -3 }, kind: "ok", result: "절반은 젖었어요.", log: "고추 절반이 비에 젖었어요." },
    ],
    real: "농부는 하늘을 수시로 봐요. 널어 둔 건 비 예보에 먼저 걷어요.",
    hard: "날씨가 하루 일을 뒤집어요.",
  },
  {
    emoji: "📞",
    title: "사겠다는 전화",
    text: "모르는 번호. \"토마토 한 번에 다 사겠다, 값은 경매보다 조금 싸게.\"",
    options: [
      { label: "이름·회사 확인하고 계약서 받기", d: { perf: 6, stress: 2 }, kind: "good", result: "확인하니 믿을 만한 업체였어요.", log: "거래처를 확인하고 계약했어요." },
      { label: "편하니까 바로 다 넘기기", d: { perf: -12, stress: 8 }, kind: "bad", result: "물건만 가져가고 돈이 안 들어왔어요.", log: "확인 없이 넘겼다가 돈을 못 받았어요." },
    ],
    real: "거래는 서류로. 수확철엔 이런 전화가 많아요.",
    hard: "농사만 잘 지어선 안 되고, 파는 것도 농부 일이에요.",
  },
  {
    emoji: "🐗",
    title: "멧돼지가 다녀갔어요",
    text: "밭 가장자리가 파헤쳐졌어요.",
    options: [
      { label: "전기 울타리 손보고 시청에 신고하기", d: { perf: 5, hp: -5 }, kind: "good", result: "울타리를 고치고 피해 신고를 했어요.", log: "멧돼지 피해를 신고하고 울타리를 고쳤어요." },
      { label: "밤에 직접 지키기", d: { hp: -14, stress: 8, perf: -2 }, kind: "bad", result: "밤을 새웠는데 안 왔어요.", log: "멧돼지를 지키느라 밤을 새웠어요." },
      { label: "그냥 두기", d: { perf: -8, stress: 5 }, kind: "bad", result: "다음 날 더 넓게 파였어요.", log: "멧돼지 피해를 두고 봤어요." },
    ],
    real: "야생동물 피해는 울타리와 신고로. 혼자 쫓다 다치는 일이 많아요.",
    hard: "짐승 피해는 농부가 막을 수 없는 일 중 하나예요.",
  },
  {
    emoji: "💧",
    title: "물이 안 나와요",
    text: "관수 펌프가 멈췄어요. 폭염에 한나절만 물이 끊겨도 잎이 시들어요.",
    options: [
      { label: "전원·필터부터 보고 안 되면 수리 부르기", d: { perf: 5, hp: -4 }, kind: "good", result: "필터가 막힌 거였어요. 30분 만에 고쳤어요.", log: "펌프 고장을 직접 찾아 고쳤어요." },
      { label: "손으로 물 길어 나르기", d: { hp: -15, perf: -2 }, kind: "ok", result: "한 동만 겨우 적셨어요.", log: "펌프가 서서 물을 손으로 날랐어요." },
      { label: "내일 고치기", d: { perf: -10, stress: 6 }, kind: "bad", result: "저녁에 잎이 축 처졌어요.", log: "물이 끊긴 채 하루를 넘겼어요." },
    ],
    real: "기계가 서면 농사가 서요. 간단한 수리는 농부가 직접 해요.",
    hard: "농사는 기계 고장과의 싸움이기도 해요.",
  },
  {
    emoji: "🧑‍🤝‍🧑",
    title: "일손이 안 와요",
    text: "오기로 한 일꾼 두 명이 안 왔어요. 오늘 딸 열매는 그대로예요.",
    options: [
      { label: "이웃에 품앗이 부탁하기", d: { perf: 5, hp: -4, stress: 3 }, kind: "good", result: "옆집이 와서 함께 땄어요. 다음 주에 갚기로 했어요.", log: "이웃과 품앗이로 수확을 마쳤어요." },
      { label: "혼자 밤까지 따기", d: { hp: -16, stress: 8, perf: 1 }, kind: "ok", result: "다 땄지만 허리가 아파요.", log: "일손 없이 혼자 밤까지 땄어요." },
      { label: "내일로 미루기", d: { perf: -8 }, kind: "bad", result: "내일은 물러진 열매가 늘어요.", log: "일손이 없어 수확을 미뤘어요." },
    ],
    real: "농촌은 사람 구하기가 제일 어려워요. 이웃과 서로 도와요.",
    hard: "수확철엔 사람 구하는 게 농사만큼 힘들어요.",
  },
  {
    emoji: "🧪",
    title: "약 치는 날",
    text: "진딧물이 번지고 있어요. 수확까지 5일 남았어요.",
    options: [
      { label: "수확 전 사용 가능 일수 확인하고 맞는 약만", d: { perf: 6, hp: -4 }, kind: "good", result: "수확 7일 전까지 쓰는 약은 빼고 골랐어요.", log: "수확 시기에 맞는 약만 썼어요." },
      { label: "제일 센 약 치기", d: { perf: -14, stress: 8 }, kind: "bad", result: "잔류 검사에 걸려 출하가 막혔어요.", log: "수확 전 금지 약을 써서 출하가 막혔어요." },
    ],
    real: "약마다 수확 며칠 전까지 쓸 수 있는지 정해져 있어요.",
    hard: "약 하나 잘못 쓰면 한 철 농사를 못 팔아요.",
  },
  {
    emoji: "📉",
    title: "값이 반으로",
    text: "전국에 토마토가 한꺼번에 나와 경매가가 뚝 떨어졌어요.",
    options: [
      { label: "일부는 직거래·가공으로 돌리기", d: { perf: 5, stress: 4 }, kind: "good", result: "단골에게 보내고 나머지는 주스 공장에 넘겼어요.", log: "값이 떨어져 판로를 나눴어요." },
      { label: "오를 때까지 창고에 두기", d: { perf: -10, stress: 7 }, kind: "bad", result: "토마토는 오래 못 버텨요. 절반을 버렸어요.", log: "값 오르길 기다리다 열매를 버렸어요." },
      { label: "그냥 경매에 다 내기", d: { perf: -3, stress: 5 }, kind: "ok", result: "애쓴 만큼은 못 받았어요.", log: "싼값에 다 넘겼어요." },
    ],
    real: "값은 농부가 정하지 못해요. 그래서 파는 길을 여러 개 둬요.",
    hard: "똑같이 일해도 값은 해마다 달라요.",
  },
  {
    emoji: "🏫",
    title: "아이 학교 상담",
    text: "오후 3시 상담 약속인데, 하우스 환기 창을 열 시간과 겹쳐요.",
    options: [
      { label: "환기 자동 타이머 맞추고 다녀오기", d: { perf: 2, stress: 2, hp: -2 }, kind: "good", result: "상담도 하고 하우스도 괜찮았어요.", log: "타이머를 맞추고 학교에 다녀왔어요." },
      { label: "상담 미루기", d: { stress: 8 }, kind: "ok", result: "아이가 서운해했어요.", log: "농사 때문에 아이 상담을 미뤘어요." },
      { label: "창 안 열고 다녀오기", d: { perf: -9, stress: 4 }, kind: "bad", result: "하우스 안이 뜨거워 잎이 탔어요.", log: "환기를 못 해 잎이 탔어요." },
    ],
    real: "작물은 기다려 주지 않아요. 자동 장치가 농부의 시간을 벌어 줘요.",
    hard: "농사엔 퇴근 시간이 없어요.",
  },
];

export const farmerStages: Stage[] = [
  {
    time: "05:30",
    title: "해 뜨기 전 물 주기",
    brief: "하우스 안은 아직 어둑해요.",
    goals: ["고랑마다 파란 선 사이까지 물 주기", "넘치면 뿌리가 썩어요"],
    tip: "흙을 만져 보면 물 줄 때를 알아요.",
    Comp: Water,
  },
  {
    time: "08:00",
    title: "잎 살피기",
    brief: "포기 사이를 천천히 걸어요.",
    goals: ["평소와 다른 포기 찾기", "증상에 맞게 돌보기"],
    tip: "병은 하루 먼저 보면 한 포기, 하루 늦게 보면 한 줄이에요.",
    Comp: Leaves,
  },
  {
    time: "10:30",
    title: "수확",
    brief: "열매는 보는 동안에도 익어요.",
    goals: ["알맞게 익은 열매만 따기"],
    tip: "토마토는 딴 뒤에도 조금 더 익어요.",
    Comp: Harvest,
  },
  {
    time: "14:00",
    title: "농부의 오후",
    brief: "오후에 생긴 일 3가지.",
    tip: "농사는 하늘과 사람과 기계가 다 맞아야 돼요.",
    Comp: (p) => {
      const cards = useMemo(
        () => (p.mem.afternoon ??= shuffle(afternoon).slice(0, 3).map((c) => ({ ...c, options: shuffle(c.options) }))) as EventCard[],
        [p.mem],
      );
      return <EventStage {...p} cards={cards} />;
    },
  },
  {
    time: "17:30",
    title: "선별과 출하",
    brief: "오늘 딴 열매를 상자에 나눠요.",
    goals: ["열매마다 맞는 상자에 담기"],
    tip: "밤새 경매장으로 가서 아침에 값이 정해져요.",
    Comp: Market,
  },
];
