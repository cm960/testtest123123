import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import JournalSheet from "./JournalSheet";
import type { Job } from "./jobs";
import type { Journal } from "./store";
import { josa, type Stage } from "./types";
import { Btn, Callout, Meter, Panel } from "./ui";

/** 커리어넷 직업백과 상세 페이지 번호와 그곳의 직업 이름 (2026-12-31 확인) */
const careernet: Record<string, [number, string]> = {
  barista: [180, "바리스타"],
  firefighter: [385, "소방관"],
  doctor: [1440, "일반의사"],
  courier: [371, "택배원"],
  teacher: [410, "초등학교교사"],
  lawyer: [375, "변호사"],
  nurse: [354, "간호사"],
  pharmacist: [23, "약사 및 한약사"],
  soldier: [407, "직업군인"],
  chef: [173, "조리사 및 주방장"],
  ceo: [238, "기업고위임원"],
  pilot: [150, "비행기조종사"],
  diplomat: [233, "외교관"],
  farmer: [1154, "채소 및 특용작물재배자"],
  "tax-accountant": [224, "세무사"],
};

/** 스크롤해서 보이면 투명 → 불투명으로 올라오며 나타난다 */
function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setOn(true);
          io.disconnect();
        }
      },
      { threshold: 0.25, rootMargin: "0px 0px -35% 0px" },
    );
    io.observe(el);
    // 페이지 맨 아래에 있는 칸은 화면 가운데까지 못 올라오니, 끝까지 내리면 켠다
    const onScroll = () => {
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24) {
        setOn(true);
        io.disconnect();
        window.removeEventListener("scroll", onScroll);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  return (
    <div ref={ref} className={`reveal ${on ? "reveal-on" : ""} ${className}`}>
      {children}
    </div>
  );
}

/** 직업 색을 도장 잉크처럼 진하게 */
function ink(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(v * 0.55);
  return `rgb(${f(n >> 16)} ${f((n >> 8) & 255)} ${f(n & 255)})`;
}

/** 고무도장: 바깥 굵은 테두리, 점선 띠, 위아래 둥근 글씨, 별, 가운데 등급 */
function Stamp({ job, grade, dateText }: { job: Job; grade: string; dateText: string }) {
  const c = ink(job.color);
  const uid = useId();
  return (
    <svg viewBox="0 0 200 200" className="size-full" role="img" aria-label={`${grade} 도장`} style={{ color: c, mixBlendMode: "multiply" }}>
      <defs>
        <filter id={`${uid}ink-grain`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="1.1" />
        </filter>
        <path id={`${uid}arc-top`} d="M30,100 A70,70 0 0,1 170,100" />
        <path id={`${uid}arc-bottom`} d="M20,100 A80,80 0 0,0 180,100" />
      </defs>
      <g>
        <g fill="none" stroke="currentColor" filter={`url(#${uid}ink-grain)`}>
          <circle cx="100" cy="100" r="96" strokeWidth="7" />
          <circle cx="100" cy="100" r="87" strokeWidth="2" strokeDasharray="2 4" />
          <circle cx="100" cy="100" r="60" strokeWidth="3" />
        </g>
        <g fill="currentColor" fontWeight="800" textAnchor="middle">
          <text fontSize="14">
            <textPath href={`#${uid}arc-top`} startOffset="50%">★ 직업 체험 놀이터 ★</textPath>
          </text>
          <text fontSize="13.5">
            <textPath href={`#${uid}arc-bottom`} startOffset="50%">★ 하루 근무 완료 ★</textPath>
          </text>
                    <text x="100" y="92" fontSize="42">{job.emoji}</text>
          <text x="100" y="124" fontSize="25" fontWeight="900" className="font-display" letterSpacing="1">{grade}</text>
          <line x1="62" y1="132" x2="138" y2="132" stroke="currentColor" strokeWidth="1.5" />
          <text x="100" y="145" fontSize="9.5" fontWeight="700">{dateText}</text>
        </g>
      </g>
    </svg>
  );
}

/** 퇴근 일지 첫 장: 종이 카드 위에 도장이 찍히고 점수가 올라간다 */
function JournalCard({ job, journal, stages, isBest, dateText }: { job: Job; journal: Journal; stages: Stage[]; isBest?: boolean; dateText: string }) {
  const c = journal.score >= 70 ? "#1E8E55" : journal.score >= 50 ? "#E09B00" : "#E0412E";
  const msg = journal.score >= 70 ? "아주 잘했어요!" : journal.score >= 50 ? "꽤 잘했어요" : "다음엔 더 잘할 수 있어요";
  return (
    <div className="card-in relative mx-auto mt-6 w-full max-w-2xl">
      <article className="overflow-hidden rounded-3xl border-2 border-[#1B2559] bg-white shadow-[6px_6px_0_#1B2559]">
        <div className="h-3" style={{ background: job.color }} />
        <div className="px-6 pb-6 pt-5 sm:px-8">
          <p className="pr-36 text-sm font-semibold text-[#1B2559]/60 sm:pr-48">
            {dateText} · {job.place}
          </p>
          <h1 className="mt-1 pr-36 font-display text-3xl tracking-[-0.02em] sm:pr-48 sm:text-4xl">{job.name} 퇴근 일지</h1>
          <p className="mt-1 text-[#1B2559]/70">
            {!journal.skippedStageTimes?.length
              ? `근무 ${stages[0].time} ~ ${stages[stages.length - 1].time} · ${stages.length}가지 일`
              : `물질 보류 · 해안 업무 ${stages.length}가지`}
          </p>

          <div className="mt-6 flex flex-col gap-6 border-t-2 border-dashed border-[#1B2559]/20 pt-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-[#1B2559]/60">오늘 점수</p>
              <p className="flex items-baseline gap-2">
                <span className="score-slam inline-block font-display text-7xl leading-none tabular-nums" style={{ color: c }}>
                  {journal.score}
                </span>
                <span className="font-semibold text-[#1B2559]/50">/ 100</span>
              </p>
              <p className="mt-1 font-bold" style={{ color: c }}>
                {msg}
              </p>
            </div>
            <div className="flex w-full gap-3 sm:w-72">
              <Meter label="체력" value={journal.stats.hp} />
              <Meter label="스트레스" value={journal.stats.stress} bad />
              <Meter label={job.perfLabel} value={journal.stats.perf} />
            </div>
          </div>
        </div>
      </article>

      <div className="stamp-slam absolute -top-6 right-1 size-36 sm:-top-9 sm:right-4 sm:size-48">
        <Stamp job={job} grade={journal.grade} dateText={dateText} />
      </div>
      {isBest && (
        <span className="best-in absolute -bottom-3 left-6 rounded-full border-2 border-[#1B2559] bg-[#FFC93C] px-3 py-1 text-sm font-bold shadow-[2px_2px_0_#1B2559]">
          최고 기록!
        </span>
      )}
    </div>
  );
}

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
  const completed = stages.filter((s) => !journal.skippedStageTimes?.includes(s.time));
  const d = new Date(journal.date);
  const dateText = `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;

  // 인쇄 창에서 PDF로 저장할 때 파일 이름이 된다
  const print = () => {
    const title = document.title;
    document.title = `${job.name} 퇴근 일지 ${dateText}`;
    window.addEventListener("afterprint", () => (document.title = title), { once: true });
    window.print();
  };

  return (
    <section className="mt-6 flex flex-col gap-5">
      <JournalSheet
        job={job}
        journal={journal}
        stages={completed}
        fit={fit}
        dateText={dateText}
        stamp={<Stamp job={job} grade={journal.grade} dateText={dateText} />}
      />
      <JournalCard job={job} journal={journal} stages={completed} isBest={isBest} dateText={dateText} />

      <Reveal>
        <Panel>
          <h2 className="text-xl font-bold">오늘 한 일</h2>
          <ol className="mt-3 space-y-1.5">
            {completed.map((s) => (
              <li key={s.time} className="flex gap-3">
                <span className="w-14 shrink-0 font-semibold tabular-nums text-[#3A7BFF]">{s.time}</span>
                <span>{s.title}</span>
              </li>
            ))}
          </ol>
        </Panel>
      </Reveal>

      <Reveal>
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
      </Reveal>

      <Reveal>
        <Panel>
          <h2 className="text-xl font-bold">오늘 겪은 고충</h2>
          <div className="mt-3">
            <List items={by("hard")} empty="순조로운 하루였어요." />
          </div>
        </Panel>
      </Reveal>

      <Reveal>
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
          {careernet[job.id] && (
            <a
              href={`https://www.career.go.kr/cloud/w/job/view?seq=${careernet[job.id][0]}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 flex items-center justify-between gap-3 rounded-2xl border-2 border-[#1B2559] bg-[#3A7BFF] px-4 py-3.5 text-white shadow-[4px_4px_0_#1B2559] hover:bg-[#5A91FF] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#FFC93C]"
            >
              <span className="min-w-0">
                <b className="block text-lg">커리어넷에서 더 알아보기</b>
                <span className="block text-sm">직업백과 ‘{careernet[job.id][1]}’ · 새 창으로 열려요</span>
                <span className="mt-1 block break-all rounded-lg bg-white px-2 py-0.5 text-sm font-semibold text-[#1B2559]">www.career.go.kr/cloud/w/job/view?seq={careernet[job.id][0]}</span>
              </span>
              <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-lg text-[#1B2559]">↗</span>
            </a>
          )}
          <p className="mt-5 text-sm text-[#1B2559]/60">출처: {job.career.source}. 자세한 조건은 바뀔 수 있으니 커리어넷에서 다시 확인해 보세요.</p>
        </Panel>
      </Reveal>

      <Reveal>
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
                <span aria-hidden>{fit[i] ? "✓" : "○"}</span>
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
      </Reveal>

      <Reveal>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          {onAgain && (
            <Btn tone="primary" onClick={onAgain} className="rounded-full px-8">
              하루 다시 해보기
            </Btn>
          )}
          <Btn onClick={print} className="rounded-full px-8">
            일지 인쇄·PDF 저장
          </Btn>
          <Link
            to="/jobs"
            className="rounded-full border-2 border-[#1B2559] bg-white px-8 py-3 font-semibold shadow-[3px_3px_0_#1B2559] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF]"
          >
            다른 직업 체험하기
          </Link>
        </div>
      </Reveal>

    </section>
  );
}
