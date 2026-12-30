import { useState } from "react";
import { EventStage } from "../EventStage";
import { shuffle, type EventCard, type StageProps } from "../types";

const cards: EventCard[] = [
  {
    emoji: "🤫",
    title: "현금 매출은 빼 주세요",
    text: "의뢰인이 목소리를 낮춰요. \"현금으로 받은 건 아무도 모르잖아요.\"",
    options: [
      { label: "뺄 수 없다고 말하고, 거짓 신고의 위험을 설명한다", d: { perf: 9, stress: 5 }, kind: "good", result: "의뢰인이 현금 매출 자료를 마저 보냈어요.", log: "매출을 숨기자는 부탁을 거절했어요." },
      { label: "금액이 작으니 이번 한 번만 빼 준다", d: { perf: -16, stress: 9 }, kind: "bad", result: "현금영수증 기록과 달라 세무서가 설명을 요구했어요.", log: "현금 매출을 빼고 신고하려 했어요." },
      { label: "의뢰인이 책임진다는 말을 듣고 그대로 적는다", d: { perf: -13, stress: 7 }, kind: "bad", result: "거짓 신고를 도운 세무사도 책임을 지게 됐어요.", log: "거짓 자료인 줄 알고도 받아 적었어요." },
    ],
    real: "거짓 신고를 도운 세무사는 징계나 처벌을 받을 수 있어요.",
    hard: "매출을 숨겨 달라는 부탁을 거절해야 했어요.",
  },
  {
    emoji: "🛍️",
    title: "마감 날 온 영수증 봉투",
    text: "오늘이 신고 마감인데 다른 의뢰인이 영수증 한 봉투를 들고 왔어요.",
    options: [
      { label: "금액이 큰 매출과 매입부터 확인하고, 빠진 자료를 바로 묻는다", d: { hp: -8, perf: 7, stress: 5 }, kind: "good", result: "저녁에 신고를 마쳤어요.", log: "급한 자료를 중요한 순서로 확인했어요." },
      { label: "지난번 신고와 비슷할 테니 그 숫자를 옮겨 적는다", d: { hp: -2, perf: -12, stress: 6 }, kind: "bad", result: "올해 새로 산 기계가 빠졌어요.", log: "자료를 보지 않고 지난 숫자를 썼어요." },
      { label: "너무 늦었으니 다음 달에 하자고 돌려보낸다", d: { perf: -9, stress: 3 }, kind: "bad", result: "의뢰인이 늦게 신고해 세금을 더 냈어요.", log: "마감 날 의뢰인을 돌려보냈어요." },
    ],
    real: "신고 기한을 넘기면 세금이 더 붙어요.",
    hard: "마감 날에도 자료가 한꺼번에 들어왔어요.",
  },
  {
    emoji: "👂",
    title: "옆 가게는 얼마나 벌어요?",
    text: "의뢰인이 물어요. \"옆 가게도 여기 맡기죠? 매출만 살짝 알려 줘요.\"",
    options: [
      { label: "다른 의뢰인의 정보는 말할 수 없다고 한다", d: { perf: 8, stress: 2 }, kind: "good", result: "의뢰인이 \"내 것도 안 새겠네요\" 했어요.", log: "다른 의뢰인의 비밀을 지켰어요." },
      { label: "금액은 빼고 요즘 잘된다고만 말한다", d: { perf: -8, stress: 4 }, kind: "bad", result: "옆 가게 사장님이 그 말을 전해 들었어요.", log: "의뢰인의 가게 사정을 흘렸어요." },
    ],
    real: "세무사는 일하며 알게 된 비밀을 지켜야 해요.",
    hard: "친한 의뢰인에게도 말할 수 없는 일이 있었어요.",
  },
  {
    emoji: "😠",
    title: "세금이 왜 이렇게 많아요?",
    text: "의뢰인이 신고서를 보고 화를 내요. \"통장에 돈도 없는데요!\"",
    options: [
      { label: "손님에게 받은 부가세를 내는 것임을 장부로 보여 준다", d: { perf: 8, stress: 4 }, kind: "good", result: "의뢰인이 다음부터 부가세를 따로 모으기로 했어요.", log: "세금이 나온 까닭을 장부로 설명했어요." },
      { label: "계산이 맞으니 그대로 내라고 하고 전화를 끊는다", d: { perf: -7, stress: 6 }, kind: "bad", result: "의뢰인이 다른 사무소를 알아봤어요.", log: "까닭을 설명하지 않고 전화를 끊었어요." },
      { label: "화를 풀려고 공제할 영수증을 더 찾은 것처럼 적는다", d: { perf: -15, stress: 8 }, kind: "bad", result: "증빙이 없어 신고를 다시 해야 했어요.", log: "없는 증빙을 적으려 했어요." },
    ],
    real: "세금이 나온 까닭을 쉽게 설명하는 것도 세무사의 일이에요.",
    hard: "세금에 놀란 의뢰인의 화를 들어야 했어요.",
  },
  {
    emoji: "🔎",
    title: "지난 신고에서 찾은 실수",
    text: "지난 신고서에서 내가 빠뜨린 매출을 찾았어요. 의뢰인은 아직 몰라요.",
    options: [
      { label: "의뢰인에게 알리고, 바른 금액으로 고쳐 신고한다", d: { perf: 7, stress: 7 }, kind: "good", result: "일찍 고쳐서 더 낼 세금이 줄었어요.", log: "내 실수를 먼저 알리고 고쳤어요." },
      { label: "세무서에서 연락이 올 때까지 기다린다", d: { perf: -12, stress: 9 }, kind: "bad", result: "고치는 날이 늦어져 낼 돈이 늘었어요.", log: "찾은 실수를 알리지 않았어요." },
      { label: "이번 신고 매출에 몰래 더해서 맞춘다", d: { perf: -11, stress: 7 }, kind: "bad", result: "두 번의 신고가 모두 틀리게 됐어요.", log: "지난 매출을 이번 신고에 섞었어요." },
    ],
    real: "덜 낸 세금은 스스로 일찍 고쳐 신고하면 부담이 줄어요.",
    hard: "내 실수를 의뢰인에게 먼저 말해야 했어요.",
  },
  {
    emoji: "📮",
    title: "세무서에서 온 안내문",
    text: "의뢰인이 놀라서 전화했어요. \"매출이 다르다고 설명하래요!\"",
    options: [
      { label: "안내문을 받아 장부와 맞춰 보고, 증빙을 모아 답한다", d: { hp: -5, perf: 8, stress: 4 }, kind: "good", result: "날짜가 달라 생긴 차이를 자료로 설명했어요.", log: "안내문을 장부와 맞춰 보고 답했어요." },
      { label: "흔한 안내문이니 답하지 않아도 된다고 한다", d: { perf: -11, stress: 6 }, kind: "bad", result: "설명할 기한이 지나 일이 커졌어요.", log: "세무서 안내문을 넘겼어요." },
      { label: "장부를 보지 않고 우리 쪽이 틀렸다고 답한다", d: { perf: -8, stress: 4 }, kind: "bad", result: "맞는 신고까지 고칠 뻔했어요.", log: "확인하지 않고 잘못을 인정했어요." },
    ],
    real: "세무서에 의뢰인 대신 설명하는 일도 세무사가 해요.",
    hard: "놀란 의뢰인을 안심시키며 자료를 찾아야 했어요.",
  },
  {
    emoji: "📖",
    title: "바로 답하기 어려운 질문",
    text: "\"트럭을 사면 부가세를 돌려받아요?\" 최근에 바뀐 내용이 있는지 헷갈려요.",
    options: [
      { label: "차 종류와 쓰임을 묻고, 법을 확인한 뒤 답한다", d: { hp: -3, perf: 8, stress: 2 }, kind: "good", result: "의뢰인이 차를 사기 전에 정확히 알게 됐어요.", log: "법을 확인한 뒤 답했어요." },
      { label: "예전에 된 적이 있으니 된다고 바로 답한다", d: { perf: -10, stress: 5 }, kind: "bad", result: "의뢰인이 공제가 안 되는 차를 계약했어요.", log: "확인하지 않고 된다고 답했어요." },
    ],
    real: "세법은 자주 바뀌어서 세무사도 계속 공부해요.",
    hard: "바뀐 세법을 계속 확인해야 했어요.",
  },
  {
    emoji: "🌙",
    title: "눈이 침침해요",
    text: "숫자 7과 1이 헷갈려요. 오늘 검토할 신고서가 두 건 남았어요.",
    options: [
      { label: "10분 쉬고, 동료와 신고서를 바꿔 검토한다", d: { hp: 10, perf: 4, stress: -4 }, kind: "good", result: "동료가 빠진 0 하나를 찾아 줬어요.", log: "쉬고 나서 동료와 서로 검토했어요." },
      { label: "빨리 끝내려고 합계만 보고 넘긴다", d: { hp: -3, perf: -9, stress: 4 }, kind: "bad", result: "한 줄이 다른 가게 숫자였어요.", log: "피곤해서 합계만 보고 넘겼어요." },
      { label: "커피를 마시고 혼자 두 번씩 확인한다", d: { hp: -8, perf: 3, stress: 6 }, kind: "ok", result: "틀린 곳은 없었지만 밤 10시에 끝났어요." },
    ],
    real: "신고가 몰리는 때에는 늦게까지 일하는 날이 많아요.",
    hard: "신고철에는 늦게까지 숫자를 봐야 했어요.",
  },
];

export default function Surprise(props: StageProps) {
  const [picked] = useState(() => shuffle(cards).slice(0, 3).map((card) => ({ ...card, options: shuffle(card.options) })));
  return <EventStage {...props} cards={picked} />;
}
