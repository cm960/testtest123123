import type { Stage } from "../types";
import Consultation from "./Consultation";
import Expenses from "./Expenses";
import Filing from "./Filing";
import Sales from "./Sales";
import Surprise from "./Surprise";

export const taxAccountantStages: Stage[] = [
  {
    time: "09:00",
    title: "의뢰인 상담",
    brief: "가게 부가세 신고를 맡았어요.",
    goals: ["점주에게 필요한 자료를 요청하기"],
    tip: "처음 상담에서 어디서 결제를 받는지 물으면 빠진 매출 자료를 찾기 쉬워요.",
    Comp: Consultation,
  },
  {
    time: "10:30",
    title: "매출 장부 대조",
    brief: "앱 정산서에 금액이 여럿 적혀 있어요.",
    goals: ["결제 자료와 장부를 비교해 빠진 금액과 잘못 적힌 금액을 고치기"],
    tip: "가게 매출에는 고객 결제액을 기록하고 플랫폼 수수료는 따로 살펴요.",
    Comp: Sales,
  },
  {
    time: "13:00",
    title: "비용 증빙 분류",
    brief: "영수증이 한 봉투에 섞여 있어요.",
    goals: ["부가세를 공제할 수 있는 증빙을 가려내기"],
    tip: "사업에 쓴 돈이라도 부가세를 공제하려면 요건에 맞는 증빙이 필요해요.",
    Comp: Expenses,
  },
  {
    time: "15:00",
    title: "전화가 쉬지 않는 오후",
    brief: "신고 마감이 다가오자 전화가 이어져요.",
    goals: ["신고 중 생기는 돌발 상황에 대응하기"],
    tip: "세무사는 의뢰인의 비밀을 지키고, 거짓 신고를 도우면 안 돼요.",
    Comp: Surprise,
  },
  {
    time: "17:00",
    title: "부가세 계산과 신고",
    brief: "장부와 증빙이 책상에 놓여 있어요.",
    goals: ["납부세액 계산에 더할 항목과 뺄 항목 고르기", "신고서를 검토하고 모의 신고하기"],
    tip: "신고한 뒤에도 잘못을 찾으면 고쳐서 다시 신고할 수 있어요.",
    Comp: Filing,
  },
];
