import { useMemo } from "react";
import { EventStage } from "../EventStage";
import { shuffle, type EventCard, type Stage } from "../types";
import Chop from "./Chop";
import Fridge from "./Fridge";
import Line from "./Line";
import Sauce from "./Sauce";
import "./chef.css";

const afternoon: EventCard[] = [
  {
    emoji: "🥜",
    title: "땅콩을 못 먹는 손님",
    text: "비빔국수를 시켰는데 조금만 먹어도 숨이 막힌대요.",
    options: [
      { label: "양념 재료를 확인하고 새 도구로 따로 만들기", d: { perf: 7, hp: -2, stress: 2 }, kind: "good", result: "양념에 땅콩 가루가 있어 빼고 만들었어요.", log: "알레르기 손님 음식을 따로 만들었어요." },
      { label: "위에 뿌린 땅콩만 걷어 내기", d: { perf: -11, stress: 8 }, kind: "bad", result: "손님 입술이 부어 병원에 갔어요.", log: "땅콩을 걷어 내기만 했어요." },
      { label: "아마 괜찮을 거라고 말하기", d: { perf: -10, stress: 7 }, kind: "bad", result: "뒤늦게 양념 속 땅콩을 발견해 급히 막았어요.", log: "재료를 확인하지 않고 답했어요." },
    ],
    real: "알레르기는 아주 적은 양에도 생길 수 있어 도구까지 따로 써요.",
    hard: "한 그릇에 손님의 건강이 달렸어요.",
  },
  {
    emoji: "🔪",
    title: "손가락을 베였어요",
    text: "양파를 썰다 피가 나요. 주문은 네 개가 밀렸어요.",
    options: [
      { label: "멈추고 치료한 뒤 피 묻은 재료와 도마 바꾸기", d: { perf: 6, hp: -4, stress: 3 }, kind: "good", result: "동료가 칼을 맡고 나는 불 앞으로 갔어요.", log: "베인 손을 바로 치료했어요." },
      { label: "휴지로 감고 계속 썰기", d: { perf: -9, hp: -7, stress: 6 }, kind: "bad", result: "양파에 피가 묻어 모두 버렸어요.", log: "다친 손으로 계속 썰었어요." },
      { label: "장갑만 끼고 계속 썰기", d: { perf: -5, hp: -6, stress: 5 }, kind: "bad", result: "장갑 안에 피가 고여 결국 멈췄어요.", log: "상처를 가리고 계속 일했어요." },
    ],
    real: "손에 상처가 있으면 음식에 균이 옮을 수 있어요.",
    hard: "바쁜데 손까지 다쳤어요.",
  },
  {
    emoji: "🔥",
    title: "기름에 불이 붙었어요",
    text: "튀김 냄비에서 불길이 올라와요.",
    options: [
      { label: "불을 끄고 뚜껑을 덮어 공기 막기", d: { perf: 7, stress: 5 }, kind: "good", result: "불길이 금방 잦아들었어요.", log: "기름 불을 뚜껑으로 덮어 껐어요." },
      { label: "물을 부어 끄기", d: { perf: -13, hp: -10, stress: 12 }, kind: "bad", result: "기름이 튀며 불길이 훨씬 커졌어요.", log: "기름 불에 물을 부었어요." },
      { label: "냄비를 들고 밖으로 뛰기", d: { perf: -9, hp: -10, stress: 10 }, kind: "bad", result: "뜨거운 기름이 손등에 쏟아졌어요.", log: "불붙은 냄비를 들고 뛰었어요." },
    ],
    real: "기름에 난 불은 물을 부으면 더 커져요.",
    hard: "불이 늘 위험하다는 걸 느꼈어요.",
  },
  {
    emoji: "😤",
    title: "음식에서 머리카락이 나왔대요",
    text: "손님이 그릇을 주방 앞까지 들고 왔어요.",
    options: [
      { label: "사과하고 새로 만든 뒤 모두 위생모 확인하기", d: { perf: 6, stress: 4 }, kind: "good", result: "손님이 새 음식을 다 먹고 갔어요.", log: "사과하고 음식을 새로 만들었어요." },
      { label: "머리카락만 빼고 다시 내기", d: { perf: -10, stress: 6 }, kind: "bad", result: "손님이 화를 내며 나갔어요.", log: "머리카락만 빼고 다시 냈어요." },
      { label: "우리 주방 것이 아니라고 하기", d: { perf: -8, stress: 7 }, kind: "bad", result: "가게에 큰 소리가 났어요.", log: "손님 말을 듣지 않았어요." },
    ],
    real: "주방에서는 머리카락이 떨어지지 않게 위생모를 써요.",
    hard: "정성껏 만든 음식으로 항의를 들었어요.",
  },
  {
    emoji: "🐟",
    title: "고등어가 다 떨어졌어요",
    text: "방금 생선구이 주문이 하나 더 들어왔어요.",
    options: [
      { label: "바로 알리고 다른 메뉴 권하기", d: { perf: 6, stress: 2 }, kind: "good", result: "손님이 제육볶음으로 바꿨어요.", log: "떨어진 재료를 바로 알렸어요." },
      { label: "냄새가 조금 나는 생선 굽기", d: { perf: -13, stress: 8 }, kind: "bad", result: "손님이 저녁에 배탈이 났어요.", log: "상한 생선을 구웠어요." },
      { label: "말없이 다른 생선으로 바꾸기", d: { perf: -6, stress: 5 }, kind: "bad", result: "손님이 맛을 보고 바로 알아챘어요.", log: "말없이 재료를 바꿨어요." },
    ],
    real: "재료가 떨어지면 바로 알려야 다음 주문이 꼬이지 않아요.",
    hard: "준비한 재료가 모자랐어요.",
  },
  {
    emoji: "🧑‍🍳",
    title: "막내가 국을 쏟았어요",
    text: "바닥이 미끄럽고 막내는 얼어붙었어요.",
    options: [
      { label: "데었는지 보고 바닥부터 함께 닦기", d: { perf: 7, hp: -3 }, kind: "good", result: "막내가 다시 자리로 돌아갔어요.", log: "막내가 다쳤는지 먼저 살폈어요." },
      { label: "큰 소리로 혼내기", d: { perf: -7, stress: 6 }, kind: "bad", result: "막내가 떨다가 접시까지 깼어요.", log: "실수한 막내를 크게 혼냈어요." },
      { label: "바쁘니 바닥은 나중에 닦기", d: { perf: -8, hp: -7, stress: 5 }, kind: "bad", result: "지나가던 동료가 미끄러졌어요.", log: "젖은 바닥을 그대로 뒀어요." },
    ],
    real: "주방 바닥에 물이나 기름이 있으면 바로 닦아야 해요.",
    hard: "내 일이 급한데 동료도 챙겨야 했어요.",
  },
  {
    emoji: "🍗",
    title: "닭이 덜 익은 것 같아요",
    text: "겉은 노릇한데 자르니 속이 분홍빛이에요. 손님은 재촉해요.",
    options: [
      { label: "늦는다고 알리고 속까지 다시 익히기", d: { perf: 7, stress: 4 }, kind: "good", result: "5분 늦었지만 손님이 맛있게 먹었어요.", log: "덜 익은 닭을 다시 익혔어요." },
      { label: "소스를 부어 가리고 내기", d: { perf: -13, stress: 8 }, kind: "bad", result: "손님이 분홍빛 속을 보고 돌려보냈어요.", log: "덜 익은 닭을 가리고 냈어요." },
      { label: "불을 가장 세게 올려 겉만 더 굽기", d: { perf: -6, stress: 5 }, kind: "bad", result: "겉은 타고 속은 그대로였어요.", log: "급하게 겉만 태웠어요." },
    ],
    real: "닭고기는 속까지 75도로 1분 넘게 익혀야 안전해요.",
    hard: "재촉을 받아도 서두를 수 없었어요.",
  },
  {
    emoji: "🎂",
    title: "쉬는 시간에 단체 전화가 왔어요",
    text: "겨우 앉아 늦은 점심을 뜨는데 30분 뒤 15명이 온대요.",
    options: [
      { label: "재료를 세어 보고 되는 메뉴만 받기", d: { perf: 6, hp: -5, stress: 4 }, kind: "good", result: "세 가지 메뉴로 15명이 제때 먹었어요.", log: "할 수 있는 만큼만 주문을 받았어요." },
      { label: "무조건 다 된다고 하기", d: { perf: -8, hp: -8, stress: 9 }, kind: "bad", result: "재료가 모자라 다섯 명이 굶고 갔어요.", log: "확인 없이 단체 주문을 받았어요." },
      { label: "밥을 마저 먹고 싶어 거절하기", d: { perf: -1, hp: 4 }, kind: "ok", result: "잠깐 쉬었지만 가게는 손님을 놓쳤어요." },
    ],
    real: "요리사는 손님이 뜸한 시간에 늦은 밥을 먹을 때가 많아요.",
    hard: "밥 먹을 때를 놓쳤어요.",
  },
];

export const chefStages: Stage[] = [
  {
    time: "09:00",
    title: "재료 썰기",
    brief: "문 열기 두 시간 전, 도마 소리로 하루가 시작돼요.",
    goals: ["재료마다 두께 맞추기"],
    tip: "재료를 미리 썰어 두어야 점심 주문을 따라갈 수 있어요.",
    Comp: Chop,
  },
  {
    time: "10:20",
    title: "제육 양념 만들기",
    brief: "오늘 가장 많이 나갈 음식의 양념이에요.",
    goals: ["맛을 보며 간 맞추기"],
    tip: "식당 음식은 어제와 오늘 맛이 같아야 해서 양념을 재며 만들어요.",
    Comp: Sauce,
  },
  {
    time: "12:00",
    title: "불 세 개, 주문 여섯 상",
    brief: "주문서가 줄줄이 붙기 시작해요.",
    goals: ["타거나 넘치지 않게 돌보기", "한 상을 함께 내기"],
    tip: "바쁜 주방에서는 서로 소리 내어 주문과 순서를 확인해요.",
    Comp: Line,
  },
  {
    time: "14:30",
    title: "숨 돌릴 틈의 사건들",
    brief: "주방에 일이 3가지 생겼어요.",
    tip: "빨리 만드는 것보다 안전한 음식이 먼저예요.",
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
    title: "냉장고 정리하기",
    brief: "마지막 손님이 나갔어요.",
    goals: ["음식을 알맞은 칸에 넣기", "못 쓰는 음식 버리기"],
    tip: "주방 청소와 정리까지 끝나야 요리사의 하루가 끝나요.",
    Comp: Fridge,
  },
];
