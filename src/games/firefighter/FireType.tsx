import { useMemo, useRef, useState } from "react";
import { shuffle, type StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";
import { Countdown, useCountdown } from "./Fx";
import { Extinguish, type Method } from "./Extinguish";

const THINK_SEC = 12;

type Scene = { emoji: string; place: string; text: string; options: { t: string; ok: boolean }[]; why: string; miss: string; tool: string; method: Method };
const scenes: Scene[] = [
  {
    emoji: "🍳",
    place: "주방",
    text: "가스레인지 위 기름 냄비에서 불길이 확 올라와요.",
    options: [
      { t: "냄비 뚜껑이나 젖은 담요로 덮어 공기를 막는다", ok: true },
      { t: "컵에 물을 받아 냄비에 붓는다", ok: false },
      { t: "부채로 세게 부쳐 불을 날린다", ok: false },
    ],
    why: "기름 불에 물을 부으면 기름이 튀며 불이 더 커져요. 덮어서 공기를 막아요.",
    miss: "기름 냄비 불에는 물 대신 덮어서 공기를 막아야 해요.",
    tool: "🛏️ 담요로 덮기",
    method: "cover",
  },
  {
    emoji: "🔌",
    place: "거실",
    text: "멀티탭 콘센트에서 타닥타닥 불꽃이 튀고 작은 불이 붙었어요.",
    options: [
      { t: "전기를 먼저 차단하고 소화기를 쓴다", ok: true },
      { t: "바로 물을 뿌린다", ok: false },
      { t: "손으로 플러그를 잡아 뽑는다", ok: false },
    ],
    why: "전기가 흐르는 곳에 물을 뿌리면 감전돼요. 전기를 먼저 끊고 소화기로 꺼요.",
    miss: "전기 불에는 물보다 전기 차단이 먼저예요.",
    tool: "🧯 소화기 뿌리기",
    method: "hold",
  },
  {
    emoji: "📦",
    place: "창고",
    text: "종이 상자와 나무 의자에 불이 붙었어요. 전기나 기름은 없어요.",
    options: [
      { t: "물을 뿌려 불을 끄고 남은 불씨까지 식힌다", ok: true },
      { t: "모래를 한 줌만 뿌리고 나간다", ok: false },
      { t: "문을 활짝 열어 바람을 들인다", ok: false },
    ],
    why: "종이·나무 불은 물로 꺼요. 속에 불씨가 남을 수 있어 충분히 식혀요.",
    miss: "종이·나무 불은 물로 충분히 꺼야 해요.",
    tool: "💦 물 뿌리기",
    method: "tap",
  },
  {
    emoji: "🔥",
    place: "보일러실",
    text: "가스 냄새가 진하게 나고, 가스관 근처에서 불꽃이 보여요.",
    options: [
      { t: "가스 밸브를 먼저 잠근다", ok: true },
      { t: "환풍기 스위치를 켠다", ok: false },
      { t: "바로 물을 뿌린다", ok: false },
    ],
    why: "가스가 계속 새면 불이 다시 붙어요. 밸브부터 잠그고, 스위치는 켜지 않아요.",
    miss: "가스 불은 밸브부터 잠가야 해요.",
    tool: "🔧 밸브 돌리기",
    method: "turn",
  },
];

type Phase = "think" | "hose" | "result";

export default function FireType({ change, note, done }: StageProps) {
  const list = useMemo(() => scenes.map((s) => ({ ...s, options: shuffle(s.options) })), []);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>("think");
  const [verdict, setVerdict] = useState<"ok" | "wrong" | "late">("ok");
  const [prog, setProg] = useState(0);
  const [quake, setQuake] = useState(0);
  const rightRef = useRef(0);
  const [end, setEnd] = useState(false);
  const s = list[i];

  const fail = (late: boolean) => {
    setVerdict(late ? "late" : "wrong");
    setPhase("result");
    setQuake(Date.now());
    change({ hp: -3, perf: -4, stress: 4 });
    note("bad", late ? `${s.place}에서 망설이는 사이 불이 커졌어요.` : s.miss);
  };

  const left = useCountdown(THINK_SEC, phase === "think" && !end, () => fail(true), i);

  const choose = (k: number) => {
    if (phase !== "think") return;
    if (s.options[k].ok) {
      setProg(0);
      setPhase("hose");
    } else fail(false);
  };

  const putOut = () => {
    if (phase !== "hose") return;
    rightRef.current++;
    change({ hp: -2, perf: 3 });
    setVerdict("ok");
    setPhase("result");
  };

  const next = () => {
    setPhase("think");
    if (i + 1 >= list.length) {
      if (rightRef.current === list.length) note("good", "불의 종류마다 알맞은 방법으로 불을 껐어요.");
      setEnd(true);
    } else setI(i + 1);
  };

  if (end) {
    return (
      <div className="flex flex-col gap-4">
        <Result tone={rightRef.current === list.length ? "good" : rightRef.current >= 2 ? "info" : "bad"} title={`${list.length}곳 중 ${rightRef.current}곳 진압!`} emoji="🧯">
          기름은 덮고, 전기는 끊고, 가스는 잠그고, 종이·나무는 물로!
        </Result>
        <Btn tone="primary" onClick={done} className="self-end">
          안으로 들어가기
        </Btn>
      </div>
    );
  }

  const heat = phase === "think" ? 1 - left / THINK_SEC : phase === "hose" ? 1 - prog : verdict === "ok" ? 0 : 1;
  const fireSize = 2.6 + heat * 2.2;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-[#1B2559]/70">
        현장 {i + 1} / {list.length}
      </p>
      <p className="font-bold">{phase === "hose" ? `정답! 이제 ${s.tool}로 직접 꺼요` : "🔥 무엇이 타는지 보고 끄는 법을 골라요"}</p>

      <Panel key={quake} className={`relative overflow-hidden ${quake && phase === "result" && verdict !== "ok" ? "ff-quake" : ""}`}>
        <div className="flex items-center gap-4">
          <div className="relative grid size-24 shrink-0 place-items-center">
            {heat > 0 && (
              <span className="ff-grow absolute" aria-hidden style={{ fontSize: `${fireSize}rem`, filter: `drop-shadow(0 0 ${8 + heat * 14}px #FF7A1A)` }}>
                🔥
              </span>
            )}
            <span className="relative text-4xl" aria-hidden>
              {heat > 0 ? s.emoji : "💨"}
            </span>
          </div>
          <div className="min-w-0">
            <h3 className="text-xl font-bold">{s.place}</h3>
            <p className="mt-1 leading-relaxed break-keep">{s.text}</p>
          </div>
        </div>
        {phase === "think" && (
          <div className="mt-3">
            <Countdown left={left} total={THINK_SEC} label="불이 커지고 있어요" />
          </div>
        )}
        {phase === "hose" && (
          <div className="mt-3">
            <div className="flex items-baseline justify-between text-sm font-semibold">
              <span>🔥 불길 세기</span>
              <span className="text-xl tabular-nums">{Math.round((1 - prog) * 100)}%</span>
            </div>
            <div className="mt-1 h-3 overflow-hidden rounded-full border-2 border-[#1B2559] bg-white">
              <div className="h-full bg-[#FF7A1A] transition-[width] duration-150" style={{ width: `${(1 - prog) * 100}%` }} />
            </div>
          </div>
        )}
      </Panel>

      {phase === "think" && (
        <div className="grid gap-3">
          {s.options.map((op, k) => (
            <Btn key={op.t} onClick={() => choose(k)} className="text-left">
              {op.t}
            </Btn>
          ))}
        </div>
      )}

      {phase === "hose" && <Extinguish key={`ex-${i}`} method={s.method} target={s.emoji} onProgress={setProg} onDone={putOut} />}

      {phase === "result" && (
        <>
          <Result
            tone={verdict === "ok" ? "good" : "bad"}
            title={verdict === "ok" ? "불이 잡혔어요!" : verdict === "late" ? "너무 늦었어요! 불이 번졌어요" : "불이 더 커졌어요!"}
            emoji={verdict === "ok" ? "💧" : verdict === "late" ? "⏰" : "🔥"}
          >
            {s.why}
          </Result>
          <Btn tone="primary" onClick={next} className="self-end">
            {i + 1 >= list.length ? "판단 마치기" : "다음 방"}
          </Btn>
        </>
      )}
    </div>
  );
}
