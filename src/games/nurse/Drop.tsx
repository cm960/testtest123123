import { useEffect, useMemo, useRef, useState } from "react";
import { shuffle, type StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { Guide } from "./Parts";

type Urgent = { text: string; act: string; wrong: [string, string]; after: string; oops: string; late: string };
const urgents: Urgent[] = [
  { text: "숨이 차서 말을 못 하겠어요", act: "윗몸을 세워 앉히고 산소 수치 재기", wrong: ["물 한 컵 먹이기", "똑바로 눕히고 불 끄기"], after: "숨이 편해졌고 의사가 바로 왔어요", oops: "숨이 더 가빠져 동료가 자세를 바꿔 줬어요", late: "숨이 더 가빠진 뒤에야 동료가 발견했어요" },
  { text: "아버지가 불러도 대답이 없어요", act: "도움을 부르고 숨 쉬는지 확인하기", wrong: ["깰 때까지 옆에서 기다리기", "보호자에게 병 이력부터 묻기"], after: "의료진이 바로 모여 치료를 시작했어요", oops: "그사이 시간이 흘러 동료가 도움을 불렀어요", late: "치료가 늦게 시작됐어요" },
  { text: "주사 자리에서 피가 계속 나요", act: "거즈로 꾹 눌러 피부터 멈추기", wrong: ["피 묻은 이불부터 갈기", "닦기만 하고 지켜보기"], after: "피가 멈췄고 새 거즈를 붙였어요", oops: "피가 계속 나서 동료가 눌러 줬어요", late: "이불이 젖을 만큼 피가 났어요" },
  { text: "주사를 맞는데 온몸이 가렵고 목이 부어요", act: "주사를 멈추고 의사 부르기", wrong: ["가려운 곳에 연고 바르기", "주사를 빨리 끝내기"], after: "알레르기였어요. 바로 치료를 받았어요", oops: "목이 더 부어 동료가 주사를 멈췄어요", late: "주사가 계속 들어가 목이 더 부었어요" },
];
const tasks = ["침대 시트 갈기", "물품 상자 정리하기", "간호 기록 쓰기", "면회 안내문 붙이기"];
const calms = ["텔레비전 소리가 안 나와요", "창문 좀 닫아 주세요"];

type Round = { kind: "cut" | "both" | "calm"; task: string; call: string; urgent?: Urgent; ringAt: number };
type End = "saved" | "slip" | "missed" | "kept" | "left";

const WORK = 5; // 하던 일을 끝까지 하는 시간(초)
const WAIT = 8; // 벨을 듣고 움직일 수 있는 시간(초)

export default function Drop({ change, note, done, mem }: StageProps) {
  const rounds = useMemo<Round[]>(() => {
    const u = shuffle(urgents);
    const t = shuffle(tasks);
    const make = (kind: Round["kind"], i: number): Round => ({
      kind,
      task: t[i],
      call: kind === "calm" ? shuffle(calms)[0] : u[i].text,
      urgent: kind === "calm" ? undefined : u[i],
      ringAt: 0.3 + Math.random() * 0.25,
    });
    return [make("cut", 0), ...shuffle([make("both", 1), make("calm", 2), make("cut", 3)])];
  }, []);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<"work" | "act" | "end">("work");
  const [hold, setHold] = useState(false);
  const [end, setEnd] = useState<End | null>(null);
  const [ends, setEnds] = useState<End[]>([]);
  const [, draw] = useState(0);
  const g = useRef({ work: 0, left: WAIT, rang: false, closed: false }).current;
  const r = rounds[i];
  const last = i + 1 >= rounds.length;
  const both = r.kind === "both";
  const ringing = g.rang || both;
  const acts = useMemo(() => (r.urgent ? shuffle([r.urgent.act, ...r.urgent.wrong]) : []), [r]);

  const close = (e: End) => {
    if (g.closed) return;
    g.closed = true;
    setHold(false);
    setEnd(e);
    setEnds((s) => [...s, e]);
    change(
      e === "saved" ? { perf: 6, hp: -3, stress: 2 }
      : e === "slip" ? { perf: -4, hp: -3, stress: 5 }
      : e === "missed" ? { perf: -10, stress: 8 }
      : e === "kept" ? { perf: 4, hp: -1 }
      : { perf: -3, hp: -2, stress: 3 },
    );
    if (e === "missed") note("bad", `${r.task}, 그사이 급한 환자를 놓쳤어요.`);
    if (e === "slip") note("bad", "급한 환자에게 맞지 않는 처치를 했어요.");
    if (e === "left") note("bad", "급하지 않은 벨에 하던 일을 놓았어요.");
    setPhase("end");
  };

  useEffect(() => {
    if (phase !== "work") return;
    const t = window.setInterval(() => {
      if (hold && !both) g.work += 0.1 / WORK;
      if (!g.rang && !both && g.work >= r.ringAt) g.rang = true;
      if (g.work >= 1) return close(r.kind === "calm" ? "kept" : "missed");
      if (ringing && r.kind !== "calm") {
        g.left -= 0.1;
        if (g.left <= 0) return close("missed");
      }
      draw((n) => n + 1);
    }, 100);
    return () => window.clearInterval(t);
  });

  useEffect(() => {
    const stop = () => setHold(false);
    const evs = ["pointerup", "pointercancel", "blur"];
    evs.forEach((e) => window.addEventListener(e, stop));
    return () => evs.forEach((e) => window.removeEventListener(e, stop));
  }, []);

  const go = () => {
    if (g.closed) return;
    setHold(false);
    if (r.urgent) setPhase("act");
    else close("left");
  };
  const next = () => {
    if (last) {
      const saved = ends.filter((e) => e === "saved").length;
      if (saved === 3) note("good", "하던 일을 놓고 급한 환자에게 먼저 갔어요.");
      note("hard", "하던 일을 끝맺지 못하고 뛰어야 했어요.");
      return done();
    }
    Object.assign(g, { work: 0, left: WAIT, rang: false, closed: false });
    setEnd(null);
    setPhase("work");
    setI(i + 1);
  };

  const u = r.urgent;
  const view: Record<End, { tone: "good" | "bad" | "info"; title: string; text?: string }> = {
    saved: { tone: "good", title: "제때 도왔어요", text: u?.after },
    slip: { tone: "bad", title: "처치가 맞지 않았어요", text: u?.oops },
    missed: { tone: "bad", title: "급한 환자를 놓쳤어요", text: u?.late },
    kept: { tone: "good", title: "하던 일을 끝냈어요", text: "급하지 않은 벨이라 끝내고 가도 괜찮았어요" },
    left: { tone: "info", title: "안 놓아도 됐어요", text: "급하지 않은 벨이었어요" },
  };

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="급한 벨이면 하던 일을 놓고 가요." />
      <p className="text-sm text-[#1B2559]/70">
        상황 {i + 1} / {rounds.length}
      </p>

      {phase === "work" && (
        <div key={i} className="slide-in grid gap-4 sm:grid-cols-2">
          <Panel className="flex flex-col">
            <p className="text-sm font-semibold text-[#1B2559]/70">{both ? "부탁받은 일" : "하던 일"}</p>
            <p className="mt-1 flex-1 text-xl font-bold">{r.task}</p>
            <span className="my-3 block h-4 w-full overflow-hidden rounded-full border-2 border-[#1B2559] bg-white" aria-hidden>
              <span className="block h-full bg-[#1E8E55]" style={{ width: `${Math.min(100, g.work * 100)}%` }} />
            </span>
            {both ? (
              <Btn data-act="task" onClick={() => close("missed")}>이 일 먼저 하기</Btn>
            ) : (
              <button
                type="button"
                data-act="task"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setHold(true);
                }}
                onContextMenu={(e) => e.preventDefault()}
                onKeyDown={(e) => {
                  if (e.key !== " " && e.key !== "Enter") return;
                  e.preventDefault();
                  setHold(true);
                }}
                onKeyUp={() => setHold(false)}
                onBlur={() => setHold(false)}
                className={`touch-none select-none rounded-2xl border-2 border-[#1B2559] py-4 font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${hold ? "translate-y-0.5 bg-[#1B2559] text-white" : "bg-white shadow-[3px_3px_0_#1B2559]"}`}
              >
                {hold ? "하는 중" : "꾹 눌러 일하기"}
              </button>
            )}
          </Panel>
          <Panel className={`flex min-h-52 flex-col ${ringing ? "!bg-[#FFF6D6]" : ""}`}>
            <p className="flex items-center justify-between text-sm font-semibold text-[#1B2559]/70">
              호출벨
              <span className={`size-4 rounded-full border-2 border-[#1B2559] ${ringing ? "bg-[#E0412E]" : "bg-white"}`} aria-hidden />
            </p>
            <p className="mt-1 flex-1 text-xl font-bold" role="status">{ringing ? `"${r.call}"` : ""}</p>
            {ringing && (
              <Btn data-act="go" tone="primary" className="mt-3" onClick={go}>
                {both ? "이 환자에게 먼저 가기" : "하던 일 놓고 가기"}
              </Btn>
            )}
          </Panel>
        </div>
      )}

      {phase === "act" && u && (
        <>
          <Panel className="slide-in">
            <p className="text-xl font-bold">"{u.text}"</p>
            <p className="mt-1">가장 먼저 무엇을 할까요?</p>
          </Panel>
          <div className="grid gap-3">
            {acts.map((a) => (
              <Btn key={a} className="text-left" onClick={() => close(a === u.act ? "saved" : "slip")}>
                {a}
              </Btn>
            ))}
          </div>
        </>
      )}

      {phase === "end" && end && (
        <>
          <Result tone={view[end].tone} title={view[end].title}>
            {view[end].text}
          </Result>
          {(end === "saved" || end === "slip" || end === "left") && <p className="font-semibold">못 끝낸 일: {r.task}</p>}
          {last && <Callout title="실제로는 이래요">급한 환자가 생기면 하던 일은 미루거나 동료에게 부탁해요.</Callout>}
          <Btn tone="primary" className="self-end" onClick={next}>
            {last ? "한숨 돌리기" : "다음 상황"}
          </Btn>
        </>
      )}
    </div>
  );
}
