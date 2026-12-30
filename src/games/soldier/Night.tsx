import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { pick, shuffle, type StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { Guide, TimeBar, todayOf, useTick } from "./Parts";

type Kind = "deer" | "bag" | "hiker" | "right" | "wrong";
type Act = "watch" | "ask" | "report";
const LOOK = 14;
const words: [string, string][] = [["강물", "등대"], ["참새", "우산"], ["바위", "연필"], ["국수", "기차"]];
const seen: Record<Kind, string> = {
  deer: "고라니가 풀을 뜯고 있어요",
  bag: "비닐봉지가 나뭇가지에 걸렸어요",
  hiker: "등산복 차림의 사람이 헤매고 있어요",
  right: "군복 입은 사람이 다가와요",
  wrong: "군복 입은 사람이 다가와요",
};
const answer: Record<Kind, Act> = { deer: "watch", bag: "watch", hiker: "report", right: "ask", wrong: "ask" };
const acts: { id: Act; label: string }[] = [
  { id: "watch", label: "기록만 하고 계속 지켜보기" },
  { id: "ask", label: "멈추게 하고 암구호 묻기" },
  { id: "report", label: "멈추게 하고 상황실에 보고하기" },
];

function Thing({ kind }: { kind: Kind }) {
  const s = { stroke: "#1B2559", strokeWidth: 0.6, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  if (kind === "deer")
    return (
      <g {...s} fill="#B98A5A">
        <path d="M-4 3 V8 M-2 3 V8 M3 3 V8 M5 3 V8" strokeWidth={1.1} />
        <ellipse cx={0.5} cy={1} rx={6} ry={3} />
        <path d="M-4 0 L-7 -5 L-4.5 -5.5 L-1.5 -1 Z" />
        <ellipse cx={-7} cy={-6} rx={2.6} ry={1.7} />
        <path d="M-6 -7.4 L-5.2 -10 L-4.4 -7 Z" />
        <circle cx={-7.6} cy={-6.3} r={0.35} fill="#1B2559" />
      </g>
    );
  if (kind === "bag")
    return (
      <g {...s}>
        <path d="M-9 -7 Q0 -4 9 -8" fill="none" strokeWidth={1.4} stroke="#5A4632" />
        <path d="M-3 -5.5 Q-6 3 -3 5 Q1 7 4 4 Q6 0 3 -6 Q1 -3 0 -5 Q-1 -2 -3 -5.5Z" fill="#F4F6FA" />
      </g>
    );
  const army = kind !== "hiker";
  return (
    <g {...s}>
      {!army && <rect x={-5.2} y={-4} width={5} height={8} rx={1.6} fill="#E09B00" />}
      <path d="M-2 4 V10 M2 4 V10" strokeWidth={2.4} stroke={army ? "#5D6B42" : "#3F4C7A"} />
      <path d="M-3.4 5 Q-4 -3.5 0 -3.5 Q4 -3.5 3.4 5Z" fill={army ? "#7C8B57" : "#D9534A"} />
      <circle cy={-6} r={2.7} fill="#FFDFC4" />
      {army ? <path d="M-3.4 -6.4 Q-3 -10.2 0 -10.2 Q3 -10.2 3.4 -6.4Z" fill="#5D6B42" /> : <path d="M-4.4 -7 H4.4 L2.4 -7.4 Q2 -9.8 0 -9.8 Q-2 -9.8 -2.4 -7.4Z" fill="#F3E3A8" />}
      <circle cx={-0.9} cy={-5.6} r={0.35} fill="#1B2559" />
      <circle cx={1} cy={-5.6} r={0.35} fill="#1B2559" />
    </g>
  );
}

export default function Night({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const [ask, reply] = useMemo(() => pick(words), []);
  const lie = useMemo(() => pick(words.filter((w) => w[0] !== ask))[1], [ask]);
  const rounds = useMemo(
    () => shuffle<Kind>([pick<Kind>(["deer", "bag"]), "hiker", "right", "wrong"]).map((kind) => ({ kind, x: 12 + Math.random() * 76, y: 32 + Math.random() * 16 })),
    [],
  );
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<"ready" | "look" | "act" | "reply" | "end">("ready");
  const [res, setRes] = useState<{ ok: boolean; title: string; text: string } | null>(null);
  const [right, setRight] = useState(0);
  const [, draw] = useState(0);
  const g = useRef({ x: 50, y: 20, left: LOOK, on: 0 }).current;
  const r = rounds[i];
  const last = i + 1 >= rounds.length;
  const lit = phase === "act" || phase === "reply" || phase === "end";
  const size = lit ? 17 : day.light;

  const close = (ok: boolean, title: string, text: string, bad?: string) => {
    setRes({ ok, title, text });
    if (ok) setRight((n) => n + 1);
    change(ok ? { perf: 5, hp: -1, stress: 1 } : { perf: -7, hp: -1, stress: 5 });
    if (bad) note("bad", bad);
    setPhase("end");
  };

  useTick(phase === "look", 100, () => {
    g.left -= 0.1;
    const near = Math.hypot(g.x - r.x, g.y - r.y) < size * 0.75;
    g.on = near ? g.on + 0.1 : 0;
    if (g.on >= 0.7) return setPhase("act");
    if (g.left <= 0) return close(false, "소리의 정체를 못 찾았어요", seen[r.kind], "밤에 난 소리를 확인하지 못했어요.");
    draw((n) => n + 1);
  });

  const act = (a: Act) => {
    if (a !== answer[r.kind]) {
      if (r.kind === "deer" || r.kind === "bag") return close(false, "부대가 잠에서 깼어요", "사람이 아니었어요", "사람이 아닌 소리에 부대를 깨웠어요.");
      if (r.kind === "hiker") return close(false, "길 잃은 사람을 돕지 못했어요", a === "ask" ? "민간인은 암구호를 몰라요" : "더 깊은 산으로 들어갔어요", "길 잃은 등산객을 바로 돕지 못했어요.");
      if (a === "watch") return close(false, "확인 없이 지나갔어요", "군복만 보고는 누군지 알 수 없어요", "암구호를 묻지 않고 보냈어요.");
      return close(false, "순서가 바뀌었어요", "군복을 입었다면 암구호부터 물어요");
    }
    if (a === "ask") return setPhase("reply");
    close(true, r.kind === "hiker" ? "등산객이 무사히 내려갔어요" : "조용히 지켜봤어요", r.kind === "hiker" ? "상황실에서 사람이 와서 데려갔어요" : "사람이 아니라 근무 일지에만 적었어요");
  };
  const judge = (pass: boolean) => {
    const ok = pass === (r.kind === "right");
    if (r.kind === "right") close(ok, ok ? "교대할 병사였어요" : "우리 병사를 붙잡았어요", `답은 "${reply}"가 맞았어요`, ok ? undefined : "맞는 암구호를 잘못 들었어요.");
    else close(ok, ok ? "모르는 사람을 막았어요" : "모르는 사람이 들어왔어요", `맞는 답은 "${reply}"였어요`, ok ? undefined : "틀린 암구호를 그냥 보냈어요.");
  };
  const next = () => {
    if (last) {
      if (right === rounds.length) note("good", "밤에 다가온 것을 모두 바르게 확인했어요.");
      note("hard", "졸음을 참으며 어둠을 지켜봤어요.");
      return done();
    }
    Object.assign(g, { left: LOOK, on: 0, x: 50, y: 20 });
    setRes(null);
    setI(i + 1);
    setPhase("look");
  };

  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (phase !== "look") return;
    const b = e.currentTarget.getBoundingClientRect();
    g.x = ((e.clientX - b.left) / b.width) * 100;
    g.y = ((e.clientY - b.top) / b.height) * 62;
    draw((n) => n + 1);
  };
  const key = (e: KeyboardEvent) => {
    const d = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.key];
    if (!d || phase !== "look") return;
    e.preventDefault();
    g.x = Math.max(0, Math.min(100, g.x + d[0]));
    g.y = Math.max(0, Math.min(62, g.y + d[1]));
  };
  const side = r.x < 37 ? "왼쪽" : r.x > 63 ? "오른쪽" : "앞쪽";

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="소리가 난 곳을 비추고 알맞게 대응해요." />
      {phase === "ready" ? (
        <>
          <Panel>
            <p className="font-semibold">오늘 밤 암구호</p>
            <p className="mt-2 text-2xl font-bold leading-relaxed">
              "{ask}" 하고 물으면 "{reply}"
            </p>
            <p className="mt-2">근무 중에는 다시 볼 수 없어요.</p>
          </Panel>
          <Btn tone="primary" className="self-end" onClick={() => setPhase("look")}>외웠어요, 경계 서기</Btn>
        </>
      ) : (
        <>
          <p className="text-sm text-[#1B2559]/70">상황 {i + 1} / {rounds.length}</p>
          {phase === "look" && <TimeBar left={g.left} total={LOOK} />}
          <div className="overflow-hidden rounded-3xl border-2 border-[#1B2559] bg-[#0E1638] shadow-[4px_4px_0_#1B2559]">
            <svg
              viewBox="0 0 100 62"
              className="block w-full touch-none select-none focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-[#FFC93C]"
              tabIndex={0}
              role="application"
              aria-label="어두운 숲. 끌거나 화살표 키로 손전등을 움직여요"
              data-night={JSON.stringify(r)}
              onPointerDown={move}
              onPointerMove={move}
              onKeyDown={key}
            >
              <defs>
                <radialGradient id="beam">
                  <stop offset="0.55" stopColor="#fff" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </radialGradient>
                <mask id="torch">
                  <circle cx={lit ? r.x : g.x} cy={lit ? r.y : g.y} r={size * 1.25} fill="url(#beam)" />
                </mask>
              </defs>
              <Woods dark />
              <g mask="url(#torch)">
                <Woods />
                <g transform={`translate(${r.x} ${r.y})`}>
                  <Thing kind={r.kind} />
                </g>
              </g>
            </svg>
          </div>
        </>
      )}
      {phase === "look" && (
        <p role="status" className="text-lg font-bold">
          {side}에서 부스럭 소리가 나요{i === 0 ? ". 손가락으로 숲을 비춰요" : ""}
        </p>
      )}
      {phase === "act" && (
        <>
          <p className="text-lg font-bold">{seen[r.kind]}</p>
          <div className="grid gap-3">
            {acts.map((a) => (
              <Btn key={a.id} data-act={a.id} className="text-left" onClick={() => act(a.id)}>{a.label}</Btn>
            ))}
          </div>
        </>
      )}
      {phase === "reply" && (
        <>
          <Panel>
            <p>나: "{ask}"</p>
            <p className="mt-1 text-xl font-bold">상대: "{r.kind === "right" ? reply : lie}"</p>
          </Panel>
          <div className="grid gap-3 sm:grid-cols-2">
            <Btn data-act="pass" onClick={() => judge(true)}>맞는 답이니 보내기</Btn>
            <Btn data-act="stop" onClick={() => judge(false)}>틀린 답이니 보고하기</Btn>
          </div>
        </>
      )}
      {phase === "end" && res && (
        <>
          <Result tone={res.ok ? "good" : "bad"} title={res.title}>{res.text}</Result>
          {last && <Callout title="실제로는 이래요">어두울 땐 얼굴을 알아보기 어려워 암구호로 우리 편인지 확인해요.</Callout>}
          <Btn tone="primary" className="self-end" onClick={next}>{last ? "근무 교대하기" : "계속 경계 서기"}</Btn>
        </>
      )}
    </div>
  );
}

const trees: [number, number][] = [[6, 1], [19, 0.8], [30, 1.1], [44, 0.75], [57, 1], [70, 0.85], [83, 1.15], [95, 0.9]];
function Woods({ dark }: { dark?: boolean }) {
  return (
    <g>
      <rect width={100} height={62} fill={dark ? "#121B42" : "#CFC98F"} />
      <path d="M0 40 Q25 34 50 40 T100 38 V62 H0Z" fill={dark ? "#0D1433" : "#A9B36B"} />
      {trees.map(([x, k]) => (
        <g key={x} transform={`translate(${x} 41) scale(${k})`}>
          <rect x={-1.1} y={-8} width={2.2} height={10} fill={dark ? "#0A102B" : "#7A5B3C"} />
          <path d="M0 -34 L7 -19 H4 L9 -7 H-9 L-4 -19 H-7Z" fill={dark ? "#0A102B" : "#5F8050"} />
        </g>
      ))}
      <path d="M0 58 H100 M0 53 H100" stroke={dark ? "#26315F" : "#6A708A"} strokeWidth={0.5} />
      {[8, 24, 40, 56, 72, 88].map((x) => (
        <path key={x} d={`M${x} 50 V62`} stroke={dark ? "#26315F" : "#6A708A"} strokeWidth={1.1} />
      ))}
    </g>
  );
}
