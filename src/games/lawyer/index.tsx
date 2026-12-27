import type { Stage } from "../types";
import Consultation from "./Consultation";
import Hearing from "./Hearing";
import Investigation from "./Investigation";
import Preparation from "./Preparation";

export const lawyerStages: Stage[] = [
  {
    time: "09:00",
    title: "의뢰인 상담",
    brief: "복구비를 돌려받고 싶은 공방 주인이 찾아왔어요.",
    goals: ["세 가지 질문으로 누수 시점, 지출 자료, 원하는 해결 확인하기"],
    tip: "상담 기록에는 의뢰인이 직접 본 사실과 추측을 나눠 적어요.",
    Comp: Consultation,
  },
  {
    time: "10:30",
    title: "누수 현장 조사",
    brief: "공방 위층에서 배관을 교체한 날 천장에 물이 샜어요.",
    goals: ["세 곳까지 조사해 누수 시각과 원인을 확인할 자료 모으기"],
    tip: "현장 사진을 남길 때는 찍은 시각과 위치도 함께 기록해요.",
    Comp: Investigation,
  },
  {
    time: "13:30",
    title: "변론 준비",
    brief: "재판을 앞두고 모은 자료를 책상 위에 펼쳤어요.",
    goals: ["시간 순서, 누수 원인, 실제 지출을 각각 뒷받침할 자료 고르기"],
    tip: "변론을 준비할 때 근거가 부족한 주장은 따로 표시해 더 확인해요.",
    Comp: Preparation,
  },
  {
    time: "16:00",
    title: "법정 변론",
    brief: "합의가 이루어지지 않아 민사 법정에 나왔어요.",
    goals: ["재판장의 질문에 확보한 자료를 근거로 답하기"],
    tip: "법정에서는 자료로 확인한 범위까지만 말해요.",
    Comp: Hearing,
  },
];
