import { Link } from "react-router";
import { jobs } from "../games/jobs";
import { stagesOf } from "../games/stages";

/** 개발자 전용: 직업·단계를 골라 바로 들어간다. 첫 화면에서 연결하지 않는다. */
export default function Dev() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-6">
      <nav className="mb-4 flex items-center justify-between text-sm">
        <Link to="/" className="font-semibold underline">
          ← 첫 화면
        </Link>
        <span className="rounded-full border-2 border-dashed border-[#E0412E] px-3 py-0.5 font-bold text-[#E0412E]">개발자 테스트</span>
      </nav>
      <h1 className="font-[Bagel_Fat_One] text-3xl text-[#1B2559]">단계 바로 가기</h1>
      <p className="mt-1 text-sm text-[#1B2559]/70">단계를 누르면 출근 화면 없이 그 단계부터 시작해요. 화면 위 빨간 띠로 다른 단계도 건너뛸 수 있어요.</p>
      <ul className="mt-5 space-y-3">
        {jobs.map((job) => (
          <li key={job.id} className="rounded-2xl border-2 border-[#1B2559] bg-white p-3 shadow-[4px_4px_0_#1B2559]">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-full border-2 border-[#1B2559] text-lg" style={{ background: job.color }}>
                {job.emoji}
              </span>
              <span className="font-bold text-[#1B2559]">{job.name}</span>
              <Link to={`/play/${job.id}`} className="ml-auto text-xs font-semibold underline">
                처음부터
              </Link>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {stagesOf[job.id].map((s, i) => (
                <Link
                  key={s.time}
                  to={`/play/${job.id}?stage=${i}`}
                  className="rounded-full border-2 border-[#1B2559] bg-[#F3F7FF] px-2.5 py-1 text-sm font-semibold text-[#1B2559] hover:bg-[#1B2559] hover:text-white"
                >
                  {i + 1}. {s.title}
                </Link>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
