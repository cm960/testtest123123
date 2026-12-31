import { useCallback, useRef, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router";
import { jobById, type Job } from "../games/jobs";
import { gradeOf, saveJournal, type Journal } from "../games/store";
import { clamp, type Note, type NoteKind, type Stats } from "../games/types";
import { stagesOf } from "../games/stages";
import { Btn, Callout, Delta, Meter, Panel, Result, Todo } from "../games/ui";
import JournalView from "../games/JournalView";

type Phase = "intro" | "brief" | "work" | "tip" | "end";
type Pop = { id: number; text: string; good: boolean };
const start: Stats = { hp: 100, stress: 10, perf: 50 };
const statName = { hp: "체력", stress: "스트레스", perf: "" } as const;

export default function Play() {
  const { id } = useParams();
  const job = jobById(id);
  const [params] = useSearchParams();
  if (!job) {
    return (
      <main className="grid min-h-dvh place-items-center bg-[#DCEBFF] p-6 text-center text-[#1B2559]">
        <div>
          <p className="text-xl font-semibold">찾는 직업이 없어요.</p>
          <Link to="/jobs" className="mt-4 inline-block font-semibold text-[#3A7BFF] underline">
            직업 고르러 가기
          </Link>
        </div>
      </main>
    );
  }

  const devStage = params.get("stage");
  if (devStage !== null && (!/^\d+$/.test(devStage) || Number(devStage) >= stagesOf[job.id].length)) {
    return <Navigate to="/dev" replace />;
  }

  const previewIndex = devStage === null ? null : Number(devStage);
  return <Shift key={`${job.id}-${previewIndex === null ? "play" : "preview"}`} job={job} previewIndex={previewIndex} />;
}

function Shift({ job, previewIndex }: { job: Job; previewIndex: number | null }) {
  const [, setParams] = useSearchParams();
  const dev = previewIndex !== null;
  const [phase, setPhase] = useState<Phase>(dev ? "brief" : "intro");
  const [previousPreviewIndex, setPreviousPreviewIndex] = useState(previewIndex);
  const [normalIndex, setNormalIndex] = useState(0);
  const idx = previewIndex ?? normalIndex;
  const [stats, setStats] = useState<Stats>(start);
  const [pops, setPops] = useState<Pop[]>([]);
  const [journal, setJournal] = useState<Journal | null>(null);
  const [isBest, setIsBest] = useState(false);
  const statsRef = useRef<Stats>(start);
  const notes = useRef<Note[]>([]);
  const mem = useRef<Record<string, unknown>>({});
  const popId = useRef(0);
  const [run, setRun] = useState(0);
  const stageStart = useRef<Stats>(start);
  const finishing = useRef(false);

  const pop = useCallback((text: string, good: boolean) => {
    const pid = ++popId.current;
    setPops((p) => [...p.slice(-2), { id: pid, text, good }]);
    window.setTimeout(() => setPops((p) => p.filter((x) => x.id !== pid)), 1400);
  }, []);

  const note = useCallback((kind: NoteKind, text: string) => {
    if (!notes.current.some((n) => n.kind === kind && n.text === text)) notes.current.push({ kind, text });
  }, []);

  const change = useCallback(
    (d: Partial<Stats>) => {
      const cur = statsRef.current;
      const next = { ...cur };
      (Object.keys(d) as (keyof Stats)[]).forEach((k) => {
        const v = d[k] ?? 0;
        if (!v) return;
        next[k] = clamp(cur[k] + v);
        const name = k === "perf" ? job.perfLabel : statName[k];
        const good = k === "stress" ? v < 0 : v > 0;
        pop(`${name} ${v > 0 ? "+" : ""}${v}`, good);
      });
      if (next.hp <= 0 && cur.hp > 0) note("hard", "체력이 바닥날 만큼 힘든 하루였어요.");
      statsRef.current = next;
      setStats(next);
    },
    [job, pop, note],
  );

  const stages = stagesOf[job.id];
  const stage = stages[idx];

  // 주소로 단계를 바꿔도 새 단계의 안내부터 보여 준다.
  if (previewIndex !== previousPreviewIndex) {
    setPreviousPreviewIndex(previewIndex);
    setJournal(null);
    setPhase("brief");
  }

  const goToStage = (i: number) => {
    if (dev) setParams({ stage: String(i) }, { replace: true });
    else setNormalIndex(i);
    setPhase("brief");
    window.scrollTo({ top: 0 });
  };

  const begin = () => {
    statsRef.current = start;
    setStats(start);
    notes.current = [];
    mem.current = {};
    setRun((r) => r + 1);
    goToStage(0);
  };

  const finish = async () => {
    if (finishing.current || phase === "end") return;
    finishing.current = true;
    const s = statsRef.current;
    const { score, grade } = gradeOf(s);
    const skippedStageTimes = stages.filter((s) => s.skip?.(mem.current)).map((s) => s.time);
    const j: Journal = {
      jobId: job.id, date: new Date().toISOString(), stats: s, score, grade, notes: notes.current,
      ...(skippedStageTimes.length ? { skippedStageTimes } : {}),
    };
    setIsBest(!dev && await saveJournal(j));
    setJournal(j);
    setPhase("end");
    finishing.current = false;
    window.scrollTo({ top: 0 });
  };

  let nextIdx = idx + 1;
  while (stages[nextIdx]?.skip?.(mem.current)) nextIdx += 1;

  const nextStage = () => {
    if (nextIdx >= stages.length) void finish();
    else goToStage(nextIdx);
  };

  const working = phase === "brief" || phase === "work" || phase === "tip";

  /** 개발자 모드: 아무 단계로 바로 건너뛴다(게이지·메모는 그대로). */
  const jumpTo = (i: number) => {
    setJournal(null);
    setRun((r) => r + 1);
    goToStage(i);
  };

  return (
    <main className="min-h-dvh bg-[#DCEBFF] text-[#1B2559]" style={{ wordBreak: "keep-all" }}>
      <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-4 pb-10 pt-4">
        <nav className="flex items-center justify-between gap-3">
          <Link to="/jobs" className="rounded-full px-3 py-2 font-semibold hover:bg-white/60 focus-visible:outline-3 focus-visible:outline-[#3A7BFF]">
            ‹ 직업 고르기
          </Link>
          <span className="flex items-center gap-2 font-display text-xl">
            <span aria-hidden>{job.emoji}</span>
            {job.name}
          </span>
        </nav>

        {dev && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 rounded-xl border-2 border-dashed border-[#E0412E] bg-[#FFF1EE] px-3 py-2 text-sm">
            <span className="mr-1 font-bold text-[#E0412E]">개발자</span>
            {stages.map((s, i) => (
              <button key={s.time} type="button" onClick={() => jumpTo(i)} className={`rounded-full border-2 border-[#1B2559] px-2.5 py-0.5 font-semibold ${i === idx && phase !== "end" ? "bg-[#1B2559] text-white" : "bg-white"}`}>
                {i + 1}. {s.title}
              </button>
            ))}
            <button type="button" onClick={finish} className="rounded-full border-2 border-[#1B2559] bg-white px-2.5 py-0.5 font-semibold">
              퇴근 일지
            </button>
            <Link to="/dev" className="ml-auto font-semibold underline">
              목록
            </Link>
          </div>
        )}

        {phase === "intro" && (
          <section className="mt-6 flex flex-col items-center text-center">
            <span
              className="grid size-32 place-items-center rounded-full border-4 border-[#1B2559] text-6xl shadow-[6px_6px_0_#1B2559]"
              style={{ background: job.color }}
              aria-hidden
            >
              {job.emoji}
            </span>
            <h1 className="mt-6 font-display text-4xl tracking-[-0.02em] sm:text-5xl">{job.name}의 하루</h1>
            <p className="mt-2 text-lg">오늘 근무지: {job.place}</p>
            <Panel className="mt-6 w-full max-w-lg text-left">
              <p className="font-bold">오늘 일과</p>
              <ol className="mt-3 space-y-2">
                {stages.map((s) => (
                  <li key={s.time} className="flex gap-3">
                    <span className="w-14 shrink-0 font-semibold tabular-nums text-[#3A7BFF]">{s.time}</span>
                    <span>{s.title}</span>
                  </li>
                ))}
              </ol>
            </Panel>
            <ul className="mt-4 grid w-full max-w-lg gap-2 text-left sm:grid-cols-3">
              {[
                ["🎯", `${job.perfLabel} 올리기`],
                ["💪", "체력 아끼기"],
                ["😮‍💨", "스트레스 줄이기"],
              ].map(([e, t]) => (
                <li key={t} className="flex items-center gap-2 rounded-2xl border-2 border-[#1B2559] bg-white px-3 py-2 font-semibold">
                  <span aria-hidden>{e}</span>
                  {t}
                </li>
              ))}
            </ul>
            <Btn tone="primary" onClick={begin} className="mt-8 rounded-full px-10 py-4 text-xl">
              출근하기
            </Btn>
          </section>
        )}

        {working && (
          <>
            <div className="sticky top-0 z-20 -mx-4 mt-2 bg-[#DCEBFF]/95 px-4 pb-3 pt-2 backdrop-blur">
              <ol className="flex gap-1" aria-label="오늘 일과 진행">
                {stages.map((s, i) => (
                  <li
                    key={s.time}
                    title={`${s.time} ${s.title}${s.skip?.(mem.current) ? " (건너뜀)" : ""}`}
                    className={`h-2 flex-1 rounded-full ${s.skip?.(mem.current) ? "bg-[#1B2559]/20" : i < idx ? "bg-[#1B2559]" : i === idx ? "bg-[#3A7BFF]" : "bg-white"}`}
                  />
                ))}
              </ol>
              <div className="mt-3 flex gap-3">
                <Meter label="체력" value={stats.hp} />
                <Meter label="스트레스" value={stats.stress} bad />
                <Meter label={job.perfLabel} value={stats.perf} />
              </div>
            </div>

            <div className="pointer-events-none flex h-11 items-start justify-center gap-2 overflow-hidden pt-1" aria-live="polite">
              {pops.map((p) => (
                <span key={p.id} className={`pop whitespace-nowrap rounded-full border-2 border-[#1B2559] px-3 py-1 font-display text-lg leading-none text-white shadow-[2px_2px_0_#1B2559] ${p.good ? "bg-[#1E8E55]" : "bg-[#E0412E]"}`}>
                  {p.text}
                </span>
              ))}
            </div>

            <div className="flex items-baseline gap-3">
              <span className="font-display text-2xl tabular-nums text-[#3A7BFF]">{stage.time}</span>
              <h2 className="font-display text-2xl tracking-[-0.01em]">{stage.title}</h2>
            </div>

            {phase === "brief" && (
              <section className="mt-4 flex flex-col gap-4">
                <p className="slide-in text-lg leading-relaxed">{stage.brief}</p>
                {stage.goals && <Todo items={stage.goals} />}
                {stats.hp < 30 && <p className="font-semibold text-[#E0412E]">몸이 많이 지쳤어요. 실수하기 쉬워요.</p>}
                <Btn
                  tone="primary"
                  onClick={() => {
                    stageStart.current = statsRef.current;
                    setPhase("work");
                  }}
                  className="self-end"
                >
                  시작하기
                </Btn>
              </section>
            )}

            {phase === "work" && (
              <section className="slide-in mt-4">
                <stage.Comp key={`${run}-${idx}`} stats={stats} change={change} note={note} mem={mem.current} done={() => setPhase("tip")} />
              </section>
            )}

            {phase === "tip" && (() => {
              const d = {
                perf: stats.perf - stageStart.current.perf,
                hp: stats.hp - stageStart.current.hp,
                stress: stats.stress - stageStart.current.stress,
              };
              const tone = d.perf >= 5 ? "good" : d.perf < 0 ? "bad" : "info";
              return (
                <section className="mt-4 flex flex-col gap-4">
                  <Result tone={tone} title={tone === "good" ? "이 일을 잘 해냈어요!" : tone === "bad" ? "아쉬운 점이 있었어요" : "무난하게 넘겼어요"}>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Delta label={job.perfLabel} value={d.perf} />
                      <Delta label="체력" value={d.hp} />
                      <Delta label="스트레스" value={d.stress} goodWhenUp={false} />
                      {!d.perf && !d.hp && !d.stress && <span className="text-sm">변화 없음</span>}
                    </div>
                  </Result>
                  <Callout title="현장 한마디">{stage.tip}</Callout>
                  <Btn tone="primary" onClick={nextStage} className="self-end">
                    {nextIdx >= stages.length ? "퇴근하기" : `다음 일: ${stages[nextIdx].title}`}
                  </Btn>
                </section>
              );
            })()}
          </>
        )}

        {phase === "end" && journal && (
          <JournalView job={job} journal={journal} stages={stages} isBest={isBest} onAgain={begin} />
        )}
      </div>
    </main>
  );
}
