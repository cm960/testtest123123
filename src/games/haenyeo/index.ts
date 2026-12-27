import type { Stage } from "../types";
import { seaDay } from "./model";
import { Equipment, SeaCheck, GroundMap } from "./Shore";
import { Explore, Harvest, Surface } from "./Water";
import { ReturnToShore, SortCatch, CloseShift } from "./Landing";

const postponed: NonNullable<Stage["skip"]> = (mem) => seaDay(mem)?.postponed ?? false;

export const haenyeoStages: Stage[] = [
  { time: "07:00", title: "물질 준비", brief: "불턱에서 오늘 쓸 물질 장비를 골라요.", tip: "테왁은 물에 뜨는 도구이고, 테왁에 달린 망사리에는 채취한 해산물을 담아요.", Comp: Equipment },
  { time: "07:20", title: "바다 상태 확인", brief: "동료가 오늘의 바다 관측표를 가져왔어요.", tip: "실제 현장에서는 바다 상태와 동료의 판단을 함께 살펴요.", Comp: SeaCheck },
  { time: "08:00", title: "작업 장소 이동", brief: "같은 날이어도 어장마다 물빛이 달라요.", tip: "물이 맑아 보여도 맑기만으로 안전이나 오염 여부를 판단할 수 없어요.", Comp: GroundMap, skip: postponed },
  { time: "08:25", title: "잠수 및 해산물 탐색", brief: "바닷속 바위와 해조류 사이를 살펴 해산물을 찾아요.", tip: "해녀는 물질을 하면서 바다 생물과 바닷속 환경에 관한 지식을 쌓아요.", Comp: Explore, skip: postponed },
  { time: "08:45", title: "해산물 채취", brief: "발견한 해산물이 있는 곳으로 가요.", tip: "전복을 떼어낼 때는 빗창이라는 도구를 써요.", Comp: Harvest, skip: postponed },
  { time: "09:00", title: "수면 위로 올라와 호흡", brief: "수면으로 돌아와 숨을 고르고 동료와 주변 바다를 살펴요.", tip: "해녀가 수면에 올라와 숨을 고를 때 나는, 휘파람 같은 소리를 ‘숨비소리’라고 해요.", Comp: Surface, skip: postponed },
  { time: "11:50", title: "채취 작업 마무리", brief: "어느덧 정오가 가까워요.", tip: "수확량과 별개로 동료와 무사히 돌아오는 것까지가 물질이에요.", Comp: ReturnToShore, skip: postponed },
  { time: "12:10", title: "해산물 분류 및 손질", brief: "해안 작업대에 망사리를 내려놓았어요.", tip: "물에서 나온 뒤에는 잡은 해산물도 종류별로 손질해요.", Comp: SortCatch, skip: postponed },
  { time: "13:00", title: "판매 및 정리", brief: "해산물을 판매하거나 보관하고, 장비를 정리해 하루를 마쳐요.", tip: "제주해녀는 바다에서 해산물을 채취해 생계를 꾸리고, 함께 바다밭을 관리해요.", Comp: CloseShift },
];
