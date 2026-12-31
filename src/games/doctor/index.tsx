import type { Stage } from "../types";
import { ClinicChoices, HandoffChoices } from "./Choices";
import { Imaging } from "./Imaging";
import { Stethoscope } from "./Stethoscope";
import { Suture } from "./Suture";

export const doctorStages: Stage[] = [
  {
    time: "09:00",
    title: "청진기로 심박수 재기",
    brief: "첫 환자가 의자에 앉아요.",
    goals: ["박동을 세어 분당 심박수 기록하기"],
    tip: "15초 동안 센 박동수에 4를 곱하면 1분 심박수를 구할 수 있어요.",
    Comp: Stethoscope,
  },
  {
    time: "10:30",
    title: "검사 영상 비교",
    brief: "새 영상이 진료실에 도착했어요.",
    goals: ["이전 영상에서 달라진 부위 표시하기"],
    tip: "이전 영상과 비교하면 새로 보이거나 달라진 부분을 찾는 데 도움이 돼요.",
    Comp: Imaging,
  },
  {
    time: "14:00",
    title: "상처 모형 봉합",
    brief: "실습실에 연습용 모형이 놓여 있어요.",
    goals: ["모형의 양쪽 표시를 맞춰 실 잇기"],
    tip: "봉합은 벌어진 상처 가장자리를 모으는 처치예요.",
    Comp: Suture,
  },
  {
    time: "18:00",
    title: "검사 뒤 상담",
    brief: "진료실 밖에 환자가 기다리고 있어요.",
    goals: ["환자와 검사 결과를 확인할 방법 정하기"],
    tip: "결과가 나오는 때와 연락 방법을 함께 정하면 환자가 결과를 확인하기 쉬워요.",
    Comp: ClinicChoices,
  },
  {
    time: "22:00",
    title: "밤 당직 인수인계",
    brief: "다음 당직 의사가 도착했어요.",
    goals: ["교대 뒤 남은 일을 다음 의사에게 넘기기"],
    tip: "누가 언제 확인할지 짚어 두면 교대 뒤에도 남은 일을 이어갈 수 있어요.",
    Comp: HandoffChoices,
  },
];
