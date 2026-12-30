import type { Stage } from "../types";
import Calculation from "./Calculation";
import Consultation from "./Consultation";
import Expenses from "./Expenses";
import Filing from "./Filing";
import Sales from "./Sales";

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
    title: "부가세 계산",
    brief: "장부와 증빙이 책상에 놓여 있어요.",
    goals: ["납부세액에 더할 항목과 뺄 항목을 배치하기"],
    tip: "일반과세자의 납부세액은 매출세액에서 공제할 매입세액을 빼서 구해요.",
    Comp: Calculation,
  },
  {
    time: "17:30",
    title: "신고서 검토와 접수",
    brief: "신고 마감이 다가와요.",
    goals: ["검산표와 신고서를 대조한 뒤 모의 신고하기"],
    tip: "신고서를 보낸 뒤에는 접수 내역을 확인하고 의뢰인에게 세액을 안내해요.",
    Comp: Filing,
  },
];
