import { useMemo, useRef, useState, type PointerEvent as PE } from "react";
import { pick, shuffle, type StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { Guide, Math as M } from "./Guide";
import { mistakes, rightPapers, type Paper } from "./data";

type Pt = { x: number; y: number };
const names = shuffle(["도윤", "서아", "시우", "하린", "준우", "지안", "은호", "유나"]);

/** 그은 선이 동그라미(true)인지 빗금(false)인지. 너무 짧으면 null */
function readMark(p: Pt[]): boolean | null {
  let len = 0;
  for (let i = 1; i < p.length; i++) len += Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y);
  if (len < 40) return null;
  const gap = Math.hypot(p[p.length - 1].x - p[0].x, p[p.length - 1].y - p[0].y);
  return len > gap * 1.8;
}

export default function Grading({ change, note, done, mem }: StageProps) {
  const today = useMemo(() => pick(mistakes), []);
  const papers = useMemo<Paper[]>(() => shuffle([...today.wrong, ...shuffle(rightPapers).slice(0, 5)]), [today]);
  const plans = useMemo(() => shuffle(mistakes), []);
  const [i, setI] = useState(0);
  const [marks, setMarks] = useState<boolean[]>([]);
  const [ink, setInk] = useState<Pt[]>([]);
  const [stamp, setStamp] = useState<boolean | null>(null);
  const [hint, setHint] = useState("");
  const [plan, setPlan] = useState<number | null>(null);
  const [phase, setPhase] = useState<"mark" | "plan">("mark");
  const pointer = useRef<number | null>(null);
  const line = useRef<Pt[]>([]);
  const locked = useRef(false);

  const mark = (v: boolean) => {
    if (locked.current) return;
    locked.current = true;
    setHint("");
    setStamp(v);
    const next = [...marks, v];
    window.setTimeout(() => {
      locked.current = false;
      line.current = [];
      setMarks(next);
      setInk([]);
      setStamp(null);
      if (next.length < papers.length) return setI(next.length);
      const wrong = next.filter((m, k) => m !== papers[k].ok).length;
      change({ hp: -5, perf: wrong ? 4 - wrong * 2 : 5, stress: wrong ? 3 : 0 });
      if (wrong) note("bad", `시험지 ${wrong}장을 잘못 채점했어요.`);
      else note("good", "시험지를 한 장도 틀리지 않고 채점했어요.");
      note("hard", "아이들이 돌아간 뒤에도 채점과 내일 수업 준비가 남아 있었어요.");
      setPhase("plan");
    }, 550);
  };

  const at = (e: PE<HTMLElement>): Pt => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const end = (e: PE) => {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    const v = readMark(line.current);
    if (v !== null) return mark(v);
    line.current = [];
    setInk([]);
    setHint("조금 더 크게 그어요.");
  };
  const cancel = (e: PE) => {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    line.current = [];
    setInk([]);
  };

  const choose = (k: number) => {
    setPlan(k);
    const ok = plans[k] === today;
    change(ok ? { perf: 7, stress: -3 } : { perf: -5, stress: 3 });
    note(ok ? "good" : "bad", ok ? `틀린 답에서 공통된 실수를 찾아 내일 수업에 넣었어요: ${today.name}` : "아이들이 왜 틀렸는지 제대로 찾지 못했어요.");
  };

  const p = papers[i];
  const wrongMarks = marks.filter((m, k) => m !== papers[k].ok).length;

  if (phase === "mark")
    return (
      <div className="flex flex-col gap-4">
        <Guide mem={mem} goal={<>빨간펜으로 맞으면 ○, 틀리면 ／ 를 그어요.</>} />
        <p className="font-semibold tabular-nums">시험지 {i + 1} / {papers.length}</p>
        <div
          key={i}
          data-testid="paper"
          data-ok={p.ok}
          onPointerDown={(e) => {
            if (locked.current || pointer.current !== null) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            pointer.current = e.pointerId;
            line.current = [at(e)];
            setInk(line.current);
          }}
          onPointerMove={(e) => {
            if (pointer.current !== e.pointerId) return;
            line.current = [...line.current, at(e)];
            setInk(line.current);
          }}
          onPointerUp={end}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
          className="slide-in relative h-64 cursor-crosshair touch-none select-none overflow-hidden rounded-lg border-2 border-[#1B2559] bg-white p-5 shadow-[4px_4px_0_#1B2559]"
        >
          <p className="border-b-2 border-[#1B2559]/20 pb-2 text-sm">4학년 2반 이름: <b>{names[i]}</b></p>
          <p className="mt-7 text-center text-2xl font-bold"><M text={p.q} /></p>
          <p className="mt-5 text-center text-3xl font-bold text-[#51608F]">답: <M text={p.a} /></p>
          <svg className="pointer-events-none absolute inset-0 size-full" aria-hidden>
            <polyline points={ink.map((q) => `${q.x},${q.y}`).join(" ")} fill="none" stroke="#E0412E" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {stamp !== null && !ink.length && <span className="result-in pointer-events-none absolute inset-0 grid place-items-center text-[10rem] leading-none text-[#E0412E]" aria-hidden>{stamp ? "○" : "／"}</span>}
        </div>
        <p className="min-h-6 text-sm font-semibold" role="status">{hint}</p>
        <div className="flex justify-center gap-3">
          <Btn onClick={() => mark(true)} disabled={stamp !== null}>○ 맞았어요</Btn>
          <Btn onClick={() => mark(false)} disabled={stamp !== null}>／ 틀렸어요</Btn>
        </div>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="틀린 답을 보고, 내일 다시 가르칠 것을 정해요." />
      <Result tone={!wrongMarks ? "good" : wrongMarks > 2 ? "bad" : "info"} title={wrongMarks ? `${wrongMarks}장을 잘못 채점했어요` : "채점이 모두 정확해요"} />
      <Panel>
        <p className="font-bold">아이들이 틀린 답</p>
        <ul className="mt-3 grid gap-3">
          {today.wrong.map((w) => (
            <li key={w.q} className="flex flex-wrap items-center gap-x-4 text-lg">
              <span><M text={w.q} /></span>
              <span className="font-bold text-[#C22F1E]">쓴 답 <M text={w.a} /></span>
              {plan !== null && <span className="font-bold text-[#1E8E55]">맞는 답 <M text={w.fix!} /></span>}
            </li>
          ))}
        </ul>
      </Panel>
      <p className="font-semibold">내일 수업에서 무엇을 먼저 할까요?</p>
      <div className="grid gap-3">
        {plans.map((m, k) => (
          <Btn key={m.name} tone={plan === k ? "on" : "plain"} disabled={plan !== null} className={`text-left ${plan === k ? "!opacity-100" : ""}`} onClick={() => choose(k)}>{m.plan}</Btn>
        ))}
      </div>
      {plan !== null && (
        <>
          <Result tone={plans[plan] === today ? "good" : "bad"}>{plans[plan] === today ? `맞아요. ${today.name}.` : `다시 보면, ${today.name}.`}</Result>
          <Callout title="실제로는 이래요">채점은 점수를 매기는 일로 끝나지 않아요. 어디서 왜 틀렸는지 찾아서 다음 수업을 바꾸는 게 교사의 일이에요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>교실 불 끄기</Btn>
        </>
      )}
    </div>
  );
}
