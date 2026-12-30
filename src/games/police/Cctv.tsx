import { useMemo, useRef, useState } from "react";
import { pick, shuffle, type StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { describe, Guide, HATS, Person, TimeBar, TOPS, todayOf, useTick, type Look } from "./Parts";

const SCENES = ["시장 입구", "버스 정류장", "지하상가", "공원 앞", "지하철 입구"];
const PER = 12; // 화면마다 주어지는 시간
const FIRST_EXTRA = 3; // 첫 화면은 인상착의를 읽을 시간을 더 준다

const randomLook = (): Look => ({ hat: pick(HATS).v, top: pick(TOPS).v, bag: Math.random() < 0.5 });
const same = (a: Look, b: Look) => a.hat === b.hat && a.top === b.top && a.bag === b.bag;

/** 소매치기 신고. CCTV 다섯 화면에서 인상착의가 같은 사람을 따라간다. */
export default function Cctv({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const suspect = useMemo(() => randomLook(), []);
  const scenes = useMemo(
    () =>
      SCENES.map(() => {
        const people: Look[] = [suspect];
        while (people.length < day.crowd) {
          const l = randomLook();
          if (!same(l, suspect)) people.push(l);
        }
        return shuffle(people).map((look, i) => ({ look, speed: 9 + Math.random() * 6, delay: -(i * 1.7) - Math.random() * 3, y: 8 + Math.random() * 40 }));
      }),
    [suspect, day.crowd],
  );
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<"find" | "end">("find");
  const [wrong, setWrong] = useState(0);
  const [lost, setLost] = useState(0);
  const [shake, setShake] = useState(false);
  const t = useRef(0);
  const [, draw] = useState(0);

  const next = (miss: boolean) => {
    const w = wrong;
    const l = lost + (miss ? 1 : 0);
    if (miss) setLost(l);
    t.current = 0;
    if (i + 1 >= scenes.length) finish(w, l);
    else setI(i + 1);
  };

  const finish = (w: number, l: number) => {
    setPhase("end");
    mem.cctvLost = l;
    change({ perf: l === 0 && w <= 1 ? 14 : l <= 1 ? 5 : -6, hp: -3, stress: l + w > 2 ? 7 : 2 });
    if (l === 0) note("good", "CCTV로 용의자를 끝까지 따라갔어요.");
    else note("bad", `화면 ${l}개에서 용의자를 놓쳤어요.`);
    if (w >= 3) note("bad", "엉뚱한 사람을 자주 눌렀어요.");
    note("hard", "작은 화면을 한참 들여다봤어요.");
  };

  useTick(phase === "find", 100, () => {
    t.current += 0.1;
    if (t.current >= PER + (i === 0 ? FIRST_EXTRA : 0)) next(true);
    draw((n) => n + 1);
  });

  const tap = (look: Look) => {
    if (same(look, suspect)) next(false);
    else {
      setWrong(wrong + 1);
      setShake(true);
      setTimeout(() => setShake(false), 350);
    }
  };

  if (phase === "end")
    return (
      <div className="flex flex-col gap-4">
        <Result tone={lost === 0 && wrong <= 1 ? "good" : lost <= 1 ? "info" : "bad"} title={`따라간 화면 ${scenes.length - lost} / ${scenes.length} · 잘못 누름 ${wrong}`} emoji="📹" />
        <Callout title="실제로는">얼굴보다 옷·가방·걸음을 보고 쫓아요. 영상은 정해진 절차로만 봐요.</Callout>
        <Btn tone="primary" onClick={done} className="self-end">
          다음
        </Btn>
      </div>
    );

  return (
    <div className="flex flex-col gap-3">
      <Guide mem={mem} goal={<span>{describe(suspect)} · 이 사람을 찾아 눌러요</span>} />
      <TimeBar left={PER + (i === 0 ? FIRST_EXTRA : 0) - t.current} total={PER + (i === 0 ? FIRST_EXTRA : 0)} />
      <Panel>
        <div className="mb-2 flex items-center justify-between text-sm font-semibold">
          <span>
            CAM {i + 1} · {SCENES[i]}
          </span>
          <span className="text-[#1B2559]/60">{i + 1} / {scenes.length}</span>
        </div>
        <div className={`relative h-56 overflow-hidden rounded-xl border-2 border-[#1B2559] bg-[#3A4150] ${shake ? "shake" : ""}`}>
          <div className="absolute inset-x-0 bottom-0 h-10 bg-[#5A6170]" />
          {scenes[i].map((p, k) => (
            <button
              key={k}
              type="button"
              onClick={() => tap(p.look)}
              aria-label={describe(p.look)}
              className="walk absolute focus-visible:outline-3 focus-visible:outline-[#3A7BFF]"
              style={{ top: `${p.y}%`, animationDuration: `${p.speed}s`, animationDelay: `${p.delay}s` }}
            >
              <Person look={p.look} size={40} />
            </button>
          ))}
          <style>{`@keyframes walk-x { from { left: -12%; } to { left: 104%; } } .walk { animation-name: walk-x; animation-timing-function: linear; animation-iteration-count: infinite; }`}</style>
        </div>
      </Panel>
    </div>
  );
}
