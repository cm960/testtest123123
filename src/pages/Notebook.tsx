import { useState } from "react";
import { Link } from "react-router";
import { jobs } from "../games/jobs";
import { useJournals } from "../games/store";

/** 첫 화면의 '내 직업 수첩'. 닫힌 수첩을 누르면 표지가 넘어가며 직업 배지가 나온다. */
export default function Notebook() {
  const all = useJournals();
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const stamped = jobs.filter((j) => all[j.id]).length;

  return (
    <div className="w-full sm:w-[340px]" style={{ perspective: "1200px" }}>
      <div className="relative h-[232px]">
        {/* 펼친 속지 */}
        <div
          className={`absolute inset-0 rounded-2xl border-2 border-[#1B2559] bg-[#FFFDF5] px-4 py-3 shadow-[4px_4px_0_#1B2559] transition-opacity duration-500 ${open ? "opacity-100 delay-200" : "pointer-events-none opacity-0"}`}
          style={{ backgroundImage: "repeating-linear-gradient(transparent 0 27px, #E6DFC8 27px 28px)" }}
          aria-hidden={!open}
        >
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">직업 배지 {stamped} / {jobs.length}</p>
            <button type="button" onClick={() => { setOpen(false); setSel(null); }} className="rounded-full border-2 border-[#1B2559] bg-white px-2.5 py-0.5 text-xs font-semibold shadow-[2px_2px_0_#1B2559]">
              덮기
            </button>
          </div>
          <ul className="mt-3 flex flex-wrap gap-2" onMouseLeave={() => setSel(null)}>
            {jobs.map((j, idx) => {
              const s = all[j.id];
              const on = sel === j.id;
              const col = idx % 6;
              const pos = col === 0 ? "left-0" : col === 5 ? "right-0" : "left-1/2 -translate-x-1/2";
              return (
                <li key={j.id} className="relative">
                  <button
                    type="button"
                    aria-label={s ? `${j.name} 최고 등급 ${s.best.grade}, ${s.best.score}점` : `${j.name}, 아직 체험 전`}
                    onMouseEnter={() => setSel(j.id)}
                    onFocus={() => setSel(j.id)}
                    onClick={() => setSel(j.id)}
                    className={`grid size-10 place-items-center rounded-full border-2 text-xl transition-transform focus-visible:outline-3 focus-visible:outline-[#3A7BFF] ${
                      s ? "border-[#1B2559] shadow-[2px_2px_0_#1B2559]" : "border-dashed border-[#1B2559]/30 opacity-40 grayscale"
                    } ${on ? "-translate-y-1 scale-110" : ""}`}
                    style={{ background: s ? j.color : "transparent" }}
                  >
                    {j.emoji}
                  </button>
                  {on && (
                    <div role="tooltip" className={`absolute top-full z-10 mt-2 w-max max-w-[200px] rounded-xl ${pos} border-2 border-[#1B2559] bg-white px-3 py-2 text-left text-sm shadow-[3px_3px_0_#1B2559]`}>
                      <p className="font-bold">{j.name}</p>
                      {s ? (
                        <>
                          <p className="text-[#1B2559]/80">{s.best.grade}</p>
                          <p className="font-display text-2xl leading-none text-[#3A7BFF]">{s.best.score}<span className="ml-0.5 text-sm text-[#1B2559]/60">점</span></p>
                          <Link to={`/journal/${j.id}`} className="mt-1 inline-block text-xs font-semibold underline">퇴근 일지</Link>
                        </>
                      ) : (
                        <p className="text-[#1B2559]/60">아직 체험 전</p>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        {/* 표지 */}
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-label="내 직업 수첩 펼치기"
          className={`absolute inset-0 flex flex-col justify-between rounded-2xl border-2 border-[#1B2559] bg-[#3A7BFF] p-5 text-left text-white shadow-[4px_4px_0_#1B2559] transition-transform duration-700 ease-in-out focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1B2559] ${open ? "pointer-events-none" : "hover:-translate-y-0.5"}`}
          style={{ transformOrigin: "left center", transform: open ? "rotateY(-150deg)" : "rotateY(0deg)", backfaceVisibility: "hidden", transformStyle: "preserve-3d" }}
        >
          <span className="absolute inset-y-3 left-3 w-1.5 rounded-full bg-white/30" aria-hidden />
          <span className="absolute right-4 top-4 rounded-full border-2 border-white/60 px-2 py-0.5 text-xs font-semibold">{stamped} / {jobs.length}</span>
          <span className="pl-4">
            <span className="block font-display text-3xl leading-tight">내 직업 수첩</span>
            <span className="mt-1 block text-xs font-semibold text-white/75">체험한 직업의 배지와 최고 기록</span>
          </span>
          <span className="pl-4 text-sm font-semibold text-white/85">눌러서 펼치기 →</span>
        </button>
      </div>
    </div>
  );
}
