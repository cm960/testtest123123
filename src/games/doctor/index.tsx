import type { Stage } from "../types";
import { Imaging } from "./Imaging";
import { ClinicQuiz, HandoffQuiz } from "./Quiz";
import { Suture } from "./Suture";
import { Timeline } from "./Timeline";

export const doctorStages: Stage[] = [
  {
    time: "09:00",
    title: "증상 시간표 만들기",
    brief: "첫 환자가 의자에 앉아요.",
    goals: ["환자 이야기를 듣고 증상이 나타난 순서대로 기록하기"],
    tip: "증상이 언제 시작되고 어떻게 바뀌었는지 기록하면 경과를 살피기 쉬워요.",
    Comp: Timeline,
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
    title: "진료실 상황 퀴즈",
    brief: "저녁 진료가 끝났어요.",
    goals: ["진료실에서 생긴 세 가지 상황에 알맞은 대응 고르기"],
    tip: "환자가 이해한 내용을 자기 말로 설명하면 놓친 부분을 확인할 수 있어요.",
    Comp: ClinicQuiz,
  },
  {
    time: "22:00",
    title: "당직 인수인계 퀴즈",
    brief: "다음 당직 의사가 도착했어요.",
    goals: ["기록에서 다음 의료진에게 전할 내용 고르기"],
    tip: "담당자가 바뀔 때는 환자 상태의 변화와 남은 일을 함께 전해요.",
    Comp: HandoffQuiz,
  },
];
