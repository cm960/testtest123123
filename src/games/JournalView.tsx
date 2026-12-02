import { useState } from "react";
import { Link } from "react-router";
import type { Job } from "./jobs";
import type { Journal } from "./store";
import { josa, type Stage } from "./types";
import { Btn, Callout, Meter, Panel } from "./ui";

function List({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) return <p className="text-[#1B2559]/60">{empty}</p>;
  return (
    <ul className="list-disc space-y-1.5 pl-5 leading-relaxed">
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}

export default function JournalView({
  job,
  journal,
  stages,
  isBest,
  onAgain,
}: {
  job: Job;
  journal: Journal;
  stages: Stage[];
  isBest?: boolean;
  onAgain?: () => void;
}) {
  const [fit, setFit] = useState<boolean[]>(() => job.career.fit.map(() => false));
  const fitCount = fit.filter(Boolean).length;
  const by = (k: string) => journal.notes.filter((n) => n.kind === k).map((n) => n.text);
  const d = new Date(journal.date);
  const dateText = `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;

  return (
    <section className="mt-6 flex flex-col gap-5">
      <div className="flex flex-col items-center text-center">
        <div className="hero flex flex-col items-center sm:flex-row sm:items-center">
          <div
            className="stamp grid size-40 shrink-0 place-items-center rounded-full border-4 border-dashed border-[#1B2559]"
            style={{ background: job.color }}
          >
            <div>
              <span className="block text-5xl" aria-hidden>{job.emoji}</span>
              <span className="mt-1 block font-display text-lg">{journal.grade}</span>
            </div>
          </div>
          <div className="score-in mt-5 shrink-0 overflow-hidden sm:mt-0">
            {(() => {
              const c = journal.score >= 70 ? "#1E8E55" : journal.score >= 50 ? "#E09B00" : "#E0412E";
              const msg = journal.score >= 70 ? "아주 잘했어요!" : journal.score >= 50 ? "꽤 잘했어요" : "다음엔 더 잘할 수 있어요";
              return (
                <div className="whitespace-nowrap rounded-3xl border-2 border-[#1B2559] bg-white px-7 py-4 text-left shadow-[4px_4px_0_#1B2559]">
                  <p className="text-sm font-semibold text-[#1B2559]/70">오늘 점수</p>
                  <p className="flex items-baseline gap-1">
                    <span className="font-display text-6xl leading-none tabular-nums" style={{ color: c }}>
                      {journal.score}
                    </span>
                    <span className="text-lg font-semibold text-[#1B2559]/60">/ 100</span>
                  </p>
                  <div className="mt-2 h-2 w-44 overflow-hidden rounded-full bg-[#1B2559]/10">
                    <div className="score-bar h-full rounded-full" style={{ width: `${journal.score}%`, background: c }} />
                  </div>
                  <p className="mt-2 text-sm font-bold" style={{ color: c }}>
                    {msg}
                    {isBest && <span className="ml-2 rounded-full bg-[#FFC93C] px-2 py-0.5 text-xs text-[#1B2559]">최고 기록</span>}
                  </p>
                </div>
              );
            })()}
          </div>
        </div>
        <h1 className="stamp-fade mt-6 font-display text-3xl tracking-[-0.02em] sm:text-4xl">{job.name} 퇴근 일지</h1>
        <p className="stamp-fade mt-1 text-[#1B2559]/70">
          {dateText} · {job.place}
        </p>
      </div>

      <Panel>
        <div className="flex gap-3">
          <Meter label="남은 체력" value={journal.stats.hp} />
          <Meter label="스트레스" value={journal.stats.stress} bad />
          <Meter label={job.perfLabel} value={journal.stats.perf} />
        </div>
      </Panel>

      <Panel>
        <h2 className="text-xl font-bold">오늘 한 일</h2>
        <ol className="mt-3 space-y-1.5">
          {stages.map((s) => (
            <li key={s.time} className="flex gap-3">
              <span className="w-14 shrink-0 font-semibold tabular-nums text-[#3A7BFF]">{s.time}</span>
              <span>{s.title}</span>
            </li>
          ))}
        </ol>
      </Panel>

      <div className="grid gap-5 sm:grid-cols-2">
        <Panel>
          <h2 className="text-xl font-bold text-[#1E8E55]">잘한 판단</h2>
          <div className="mt-3">
            <List items={by("good")} empty="다음엔 더 잘할 수 있어요." />
          </div>
        </Panel>
        <Panel>
          <h2 className="text-xl font-bold text-[#E0412E]">아쉬운 판단</h2>
          <div className="mt-3">
            <List items={by("bad")} empty="아쉬운 판단이 하나도 없었어요!" />
          </div>
        </Panel>
      </div>

      <Panel>
        <h2 className="text-xl font-bold">오늘 겪은 고충</h2>
        <div className="mt-3">
          <List items={by("hard")} empty="순조로운 하루였어요." />
        </div>
      </Panel>

      <Panel className="bg-[#F3F8FF]">
        <h2 className="font-display text-2xl">진짜 {josa(job.name, "은", "는")}요</h2>
        <h3 className="mt-4 font-bold">하는 일</h3>
        <div className="mt-2">
          <List items={job.career.does} empty="" />
        </div>
        <h3 className="mt-5 font-bold">필요한 능력</h3>
        <ul className="mt-2 flex flex-wrap gap-2">
          {job.career.skills.map((s) => (
            <li key={s} className="rounded-full border-2 border-[#1B2559] bg-white px-3 py-1 text-sm">
              {s}
            </li>
          ))}
        </ul>
        <h3 className="mt-5 font-bold">실제로 힘든 점</h3>
        <div className="mt-2">
          <List items={job.career.hardships} empty="" />
        </div>
        <h3 className="mt-5 font-bold">{josa(job.name, "이", "가")} 되려면</h3>
        <div className="mt-2">
          <List items={job.career.path} empty="" />
        </div>
        <p className="mt-5 text-sm text-[#1B2559]/60">출처: {job.career.source}. 자세한 조건은 바뀔 수 있으니 커리어넷에서 다시 확인해 보세요.</p>
      </Panel>

      <Panel>
        <h2 className="text-xl font-bold">나와 잘 맞을까?</h2>
        <p className="mt-1 text-[#1B2559]/70">나에게 해당하는 문장을 눌러 보세요.</p>
        <div className="mt-3 grid gap-2">
          {job.career.fit.map((f, i) => (
            <button
              key={f}
              onClick={() => setFit((p) => p.map((v, j) => (j === i ? !v : v)))}
              aria-pressed={fit[i]}
              className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${
                fit[i] ? "border-[#1B2559] bg-[#1B2559] text-white" : "border-[#1B2559]/30 bg-white"
              }`}
            >
              <span aria-hidden>{fit[i] ? "✔" : "○"}</span>
              {f}
            </button>
          ))}
        </div>
        {fitCount > 0 && (
          <div className="mt-4">
            <Callout tone={fitCount >= 3 ? "good" : "info"}>
              {fitCount >= 3
                ? `${josa(job.name, "과", "와")} 잘 맞는 점이 많아요! 이 직업을 더 알아봐도 좋겠어요.`
                : fitCount === 2
                  ? `${josa(job.name, "과", "와")} 맞는 점이 꽤 있어요. 다른 직업도 체험해 보고 비교해 봐요.`
                  : "맞는 점이 하나 있어요. 직업은 여러 가지니까 다른 직업도 해봐요."}
            </Callout>
          </div>
        )}
      </Panel>

      <div className="flex flex-wrap justify-center gap-3 pt-2">
        {onAgain && (
          <Btn tone="primary" onClick={onAgain} className="rounded-full px-8">
            하루 다시 해보기
          </Btn>
        )}
        <Link
          to="/"
          className="rounded-full border-2 border-[#1B2559] bg-white px-8 py-3 font-semibold shadow-[3px_3px_0_#1B2559] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF]"
        >
          다른 직업 체험하기
        </Link>
      </div>
    </section>
  );
}
