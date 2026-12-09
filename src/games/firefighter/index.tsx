import type { Stage } from "../types";
import Dispatch from "./Dispatch";
import FireType from "./FireType";
import Investigate from "./Investigate";
import Report from "./Report";
import Rescue from "./Rescue";
import Shift from "./Shift";

export const firefighterStages: Stage[] = [
  {
    time: "08:50",
    title: "출동 지령",
    brief: "119 신고를 나누고, 벨이 울리면 장비를 빠르게 갖춰요.",
    goals: ["8초 안에 신고를 화재·구조·구급으로 나누기", "벨이 울리면 장비를 1번부터 순서대로 입기", "15초 안에 끝내고 소방차 타기"],
    tip: "소방관은 자다가도 벨이 울리면 몇 분 안에 출동해요. 그래서 장비 착용을 반복 훈련해요.",
    Comp: Dispatch,
  },
  {
    time: "09:10",
    title: "현장 판단: 불의 종류",
    brief: "아파트 네 곳의 불을 알맞은 방법으로 꺼요.",
    goals: ["불이 커지기 전에 끄는 방법 고르기", "맞으면 버튼을 연타해 직접 끄기"],
    tip: "불은 타는 물건에 따라 끄는 법이 달라요. 집 소화기가 어디 있는지 가족과 알아 두세요.",
    Comp: FireType,
  },
  {
    time: "09:25",
    title: "진압과 구조",
    brief: "연기 속에 남은 사람 3명을 출구로 데려와요.",
    goals: ["흰 테두리 방을 눌러 빠르게 이동하기", "소리쳐 부르면 주위 8칸 사람 확인", "불난 방은 눌러서 물 뿌리기", "사람을 찾으면 출구로 데려가기", "공기 경보가 울리면 바로 탈출"],
    tip: "불이 난 곳에서는 사람을 구하는 게 가장 먼저예요. 연기 속에서는 벽을 짚으며 방을 하나씩 찾아요.",
    Comp: Rescue,
  },
  {
    time: "13:00",
    title: "쉴 틈 없는 하루",
    brief: "오후부터 새벽까지. 쉬려고만 하면 벨이 울려요.",
    goals: ["벨이 울리면 10초 안에 행동 고르기", "결과와 '실제로는'을 확인하기"],
    tip: "소방관은 화재뿐 아니라 구조·구급 출동도 많이 해요. 밤낮없이 신고가 와서 교대 근무를 해요.",
    Comp: Shift,
  },
  {
    time: "16:40",
    title: "화재 원인 조사",
    brief: "아침에 불을 끈 3층 주방으로 돌아가 불이 어디서 시작됐는지 찾아요.",
    goals: ["돋보기 자리를 눌러 단서 4개 이상 모으기", "집주인 이야기도 듣고 추리 3문제 풀기"],
    tip: "불을 끈 뒤에도 일은 남아요. 원인을 밝혀야 같은 불을 막을 수 있어서, 소방관은 현장을 다시 살펴 기록해요.",
    Comp: Investigate,
  },
  {
    time: "17:30",
    title: "복귀: 장비 점검",
    brief: "소방서로 돌아와 다음 출동을 위해 장비를 챙겨요.",
    goals: ["해야 할 일만 골라 누르기", "하면 안 되는 일은 건너뛰기"],
    tip: "소방관은 불 끄기 말고도 장비 점검, 화재 원인 조사와 보고, 건물 소방시설 점검도 해요.",
    Comp: Report,
  },
];
