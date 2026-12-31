import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Job } from "./jobs";
import type { Journal } from "./store";
import { josa, type Stage } from "./types";

const MAX_NOTES = 4;

function Box({ title, color, children, className = "" }: { title: string; color?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-lg border border-[#1B2559]/40 px-3 py-2 ${className}`}>
      <h2 className="text-[10.5pt] font-bold" style={{ color }}>
        {title}
      </h2>
      <div className="mt-1">{children}</div>
    </section>
  );
}

function Items({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) return <p className="text-[#1B2559]/70">{empty}</p>;
  return (
    <ul className="list-disc space-y-0.5 pl-4">
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}

/** 인쇄할 때만 나오는 A4 한 장. 화면의 일지 대신 이 종이만 찍힌다 (styles.css의 @media print) */
export default function JournalSheet({
  job,
  journal,
  stages,
  fit,
  dateText,
  stamp,
}: {
  job: Job;
  journal: Journal;
  stages: Stage[];
  fit: boolean[];
  dateText: string;
  stamp: ReactNode;
}) {
  const by = (k: string) => [...new Set(journal.notes.filter((n) => n.kind === k).map((n) => n.text))].slice(0, MAX_NOTES);
  const stats: [string, number][] = [
    ["체력", journal.stats.hp],
    ["스트레스", journal.stats.stress],
    [job.perfLabel, journal.stats.perf],
  ];

  return createPortal(
    <div className="journal-sheet" aria-hidden>
      <header className="flex items-center gap-4 border-b-2 border-[#1B2559] pb-2">
        <div className="min-w-0 flex-1">
          <p className="text-[#1B2559]/70">
            {dateText} · {job.place}
          </p>
          <h1 className="font-display text-[22pt] leading-tight">{job.name} 퇴근 일지</h1>
          <p className="mt-1 text-[10.5pt]">
            <b>{journal.score}점</b>
            {stats.map(([label, v]) => (
              <span key={label}>
                {" · "}
                {label} {Math.round(v)}
              </span>
            ))}
          </p>
          <p className="mt-3 flex gap-6 text-[10.5pt]">
            <span className="flex flex-1 items-end gap-2">
              학년·반 <span className="flex-1 border-b border-[#1B2559]/50" />
            </span>
            <span className="flex flex-1 items-end gap-2">
              이름 <span className="flex-1 border-b border-[#1B2559]/50" />
            </span>
          </p>
        </div>
        <div className="size-[32mm] shrink-0">{stamp}</div>
      </header>

      <div className="grid grid-cols-2 gap-2">
        <Box title="오늘 한 일">
          <ol className="space-y-0.5">
            {stages.map((s) => (
              <li key={s.time} className="flex gap-2">
                <span className="shrink-0 font-semibold tabular-nums">{s.time}</span>
                <span>{s.title}</span>
              </li>
            ))}
          </ol>
        </Box>
        <Box title="오늘 겪은 고충">
          <Items items={by("hard")} empty="순조로운 하루였어요." />
        </Box>
        <Box title="잘한 판단" color="#1E8E55">
          <Items items={by("good")} empty="남은 기록이 없어요." />
        </Box>
        <Box title="아쉬운 판단" color="#C5301F">
          <Items items={by("bad")} empty="아쉬운 판단이 없었어요." />
        </Box>
      </div>

      <Box title={`진짜 ${josa(job.name, "은", "는")}요`}>
        <div className="grid grid-cols-2 gap-x-5 gap-y-1.5">
          <div>
            <h3 className="font-bold">하는 일</h3>
            <Items items={job.career.does} empty="" />
          </div>
          <div>
            <h3 className="font-bold">실제로 힘든 점</h3>
            <Items items={job.career.hardships} empty="" />
          </div>
          <div>
            <h3 className="font-bold">필요한 능력</h3>
            <p>{job.career.skills.join(", ")}</p>
          </div>
          <div>
            <h3 className="font-bold">{josa(job.name, "이", "가")} 되려면</h3>
            <Items items={job.career.path} empty="" />
          </div>
        </div>
      </Box>

      <Box title="나와 잘 맞을까?">
        <ul className="grid grid-cols-2 gap-x-5 gap-y-0.5">
          {job.career.fit.map((f, i) => (
            <li key={f} className="flex items-start gap-2">
              <span className="mt-[0.5mm] grid size-[3.6mm] shrink-0 place-items-center border border-[#1B2559] text-[8pt] font-bold leading-none">
                {fit[i] ? "✓" : ""}
              </span>
              {f}
            </li>
          ))}
        </ul>
      </Box>

      <div className="grid min-h-[34mm] flex-1 grid-cols-2 gap-2">
        {["해 보니 생각과 달랐던 점", "더 알아보고 싶은 것"].map((q) => (
          <section key={q} className="flex flex-col rounded-lg border border-[#1B2559]/40 px-3 py-2">
            <h2 className="text-[10.5pt] font-bold">{q}</h2>
            <div className="flex flex-1 flex-col pb-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <span key={n} className="flex-1 border-b border-[#1B2559]/30" />
              ))}
            </div>
          </section>
        ))}
      </div>

      <p className="text-[8pt] text-[#1B2559]/70">직업 체험 놀이터 · 직업 정보 출처: {job.career.source}</p>
    </div>,
    document.body,
  );
}
