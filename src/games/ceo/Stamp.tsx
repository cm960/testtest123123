import { useMemo, useRef, useState } from "react";
import { pick, shuffle, type StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";
import { Board, Guide, TimeBar, todayOf, useFrame } from "./Parts";

/** bad: 틀린 줄 번호(-1이면 맞는 서류) */
type Doc = { title: string; rows: [string, string][]; bad: number; why: string };
const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
const sum = (title: string, thing: string, unit: string, price: number, n: number) => (wrong: boolean): Doc => ({
  title,
  rows: [[thing, `${n}${unit}`], [`한 ${unit}에`, won(price)], ["모두 합해", won(wrong ? pick([price * n * 10, price * (n + 10), price * n + price * 5]) : price * n)]],
  bad: wrong ? 2 : -1,
  why: "합계가 틀렸어요",
});
const makers: ((wrong: boolean) => Doc)[] = [
  sum("재료 주문서", "스테인리스 컵", "개", 3000, pick([200, 300, 400])),
  sum("명절 선물 신청서", "선물 받을 직원", "명", 50000, 30),
  sum("택배비 신청서", "보낸 상자", "상자", 3000, pick([50, 60, 80])),
  (w) => ({ title: "카페 납품 계약서", rows: [["거래처", "카페 달빛"], ["시작하는 날", "2027년 2월 1일"], ["끝나는 날", w ? "2026년 7월 31일" : "2027년 7월 31일"]], bad: w ? 2 : -1, why: "끝나는 날이 시작보다 빨라요" }),
  (w) => ({ title: "광고비 신청서", rows: [["광고할 곳", "버스 정류장 6곳"], ["쓸 수 있는 돈", won(3000000)], ["쓰려는 돈", won(w ? 3800000 : 2800000)]], bad: w ? 2 : -1, why: "쓸 수 있는 돈을 넘었어요" }),
  (w) => ({ title: "기계 점검표", rows: [["점검한 기계", "컵 찍는 기계"], ["점검 결과", "이상 없음"], ["점검한 사람", w ? "" : "정하늘"]], bad: w ? 2 : -1, why: "점검한 사람이 없어요" }),
  (w) => ({ title: "환불 신청서", rows: [["손님이 산 것", "파란 컵 5개"], ["돌아온 것", "파란 컵 2개"], ["환불할 것", w ? "파란 컵 5개" : "파란 컵 2개"]], bad: w ? 2 : -1, why: "돌아온 것보다 많이 환불해요" }),
  (w) => ({ title: "출장비 신청서", rows: [["출장 기간", "월요일부터 수요일"], ["잠잘 곳", w ? "5박" : "2박"], ["함께 가는 사람", "2명"]], bad: w ? 1 : -1, why: "출장 기간보다 오래 묵어요" }),
];
const LIMIT = 72;

export default function Stamp({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const docs = useMemo(() => {
    const bad = shuffle([true, true, true, true, false, false, false, false]);
    return shuffle(makers).map((m, i) => {
      const d = m(bad[i]);
      // 틀린 줄이 늘 같은 자리에 있지 않게 줄 순서를 돌린다
      const turn = Math.floor(Math.random() * 3);
      const at = (k: number) => (k + turn) % 3;
      const rows = [...d.rows];
      d.rows.forEach((r, k) => (rows[at(k)] = r));
      return { ...d, rows, bad: d.bad < 0 ? -1 : at(d.bad) };
    });
  }, []);
  const [phase, setPhase] = useState<"ready" | "run" | "end">("ready");
  const [i, setI] = useState(0);
  const [mark, setMark] = useState<{ row: number; ok: boolean } | null>(null);
  const [, draw] = useState(0);
  const g = useRef({ left: LIMIT, hold: 0, ok: 0, passed: 0, blocked: 0 }).current;
  const d = docs[i];

  const finish = () => {
    setPhase("end");
    const miss = docs.length - g.ok;
    change({ perf: miss === 0 ? 14 : miss <= 2 ? 6 : miss <= 4 ? -3 : -10, hp: -4 - Math.round(day.hp / 2), stress: 3 + Math.min(6, miss) });
    if (miss <= 1) note("good", "서류를 꼼꼼히 읽고 결재했어요.");
    if (g.passed) note("bad", `틀린 서류 ${g.passed}장에 도장을 찍었어요.`);
    note("hard", "작은 글씨 하나까지 책임져야 했어요.");
  };
  useFrame(phase === "run", (dt) => {
    if (mark) {
      g.hold -= dt;
      if (g.hold <= 0) {
        setMark(null);
        if (i + 1 >= docs.length) return finish();
        setI(i + 1);
      }
      return;
    }
    g.left -= dt;
    if (g.left <= 0) return finish();
    draw((n) => n + 1);
  });
  /** row -1 = 도장 */
  const act = (row: number) => {
    if (phase !== "run" || mark) return;
    const ok = row === d.bad;
    if (ok) g.ok++;
    else if (row < 0) g.passed++;
    else g.blocked++;
    g.hold = ok ? 0.75 : 1.7;
    setMark({ row, ok });
  };
  const said = !mark ? "" : mark.ok ? (mark.row < 0 ? "결재했어요" : `${d.why} · 돌려보냈어요`) : d.bad < 0 ? "틀린 곳이 없는 서류였어요" : d.why;

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="맞는 서류엔 도장, 틀린 서류는 틀린 줄을 눌러요." />
      {phase === "ready" && <Btn tone="primary" className="self-end" onClick={() => setPhase("run")}>서류 펼치기</Btn>}
      {phase === "run" && (
        <>
          <Board><TimeBar left={g.left} total={LIMIT} /></Board>
          <div className="rounded-3xl border-2 border-[#1B2559] bg-[#B98A5E] p-3 shadow-[4px_4px_0_#1B2559] sm:p-6">
            <div key={i} data-doc={d.bad} className="ceo-paper relative mx-auto max-w-md rounded-md border-2 border-[#1B2559] bg-[#FFFDF6] p-4 sm:p-5">
              <div className="flex items-baseline justify-between border-b-2 border-[#1B2559] pb-2">
                <h3 className="text-xl font-bold">{d.title}</h3>
                <span className="text-sm">{i + 1} / {docs.length}</span>
              </div>
              <div className="grid">
                {d.rows.map(([k, v], r) => (
                  <button
                    key={k}
                    type="button"
                    data-row={r}
                    onClick={() => act(r)}
                    className={`flex min-h-14 items-center justify-between gap-3 border-b border-[#1B2559]/25 px-1 text-left focus-visible:outline-3 focus-visible:outline-[#3A7BFF] ${mark && d.bad === r ? "bg-[#FFD9D2]" : "hover:bg-[#E6ECF5]"}`}
                  >
                    <span className="text-sm">{k}</span>
                    <b className="tabular-nums">{v || <span className="sr-only">비어 있음</span>}</b>
                  </button>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-end gap-3">
                <span className="text-sm">대표</span>
                <span className="grid size-16 place-items-center rounded-lg border-2 border-dashed border-[#1B2559]/40">
                  {mark?.row === -1 && (
                    <svg viewBox="0 0 60 60" className="ceo-stamp size-15" aria-hidden>
                      <circle cx={30} cy={30} r={25} fill="none" stroke="#D3341F" strokeWidth={4} />
                      <path d="M18 31 l8 9 l17 -20" fill="none" stroke="#D3341F" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
              </div>
            </div>
          </div>
          <p role="status" className={`min-h-6 text-center font-semibold ${mark && !mark.ok ? "text-[#C22F1D]" : ""}`}>{said}</p>
          <Btn data-act="stamp" tone="primary" className="!py-5 text-lg" onClick={() => act(-1)}>도장 찍기</Btn>
        </>
      )}
      {phase === "end" && (
        <>
          <Result tone={g.ok >= 7 ? "good" : g.ok >= 5 ? "info" : "bad"} title={`서류 8장 중 ${g.ok}장을 바르게 처리했어요`}>
            틀린 채 통과한 서류 {g.passed}장 · 잘못 돌려보낸 서류 {g.blocked}장
          </Result>
          <Callout title="실제로는 이래요">대표가 도장을 찍으면 그 결정은 회사가 책임져요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>도장 넣기</Btn>
        </>
      )}
    </div>
  );
}
