import type { Stage } from "../types";

export const courierStages: Stage[] = [
  { time: "09:00", title: "준비 중", brief: "곧 만들어져요.", tip: "준비 중이에요.", Comp: ({ done }) => <button onClick={done}>다음</button> },
];
