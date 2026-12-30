import { useMemo, useRef, useState } from "react";
import type { StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";
import { Guide, TimeBar, Tomato, todayOf, useTick } from "./Parts";

type Box = "special" | "normal" | "juice";
type Item = { size: number; flaw: boolean; answer: Box };
const LIMIT = 30;
const BOXES: { id: Box; name: string; rule: string }[] = [
  { id: "special", name: "특", rule: "크고 흠 없음" },
  { id: "normal", name: "상", rule: "보통·작은 크기" },
  { id: "juice", name: "가공용", rule: "흠집" },
];

/** 딴 열매를 하나씩 보고 상자에 나누기. 흠집은 크기와 상관없이 가공용. */
export default function Market({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const total = Math.min(12, Number(mem.harvest ?? 10));
  const items = useMemo<Item[]>(
    () =>
      Array.from({ length: total }, () => {
        const flaw = Math.random() < 0.3;
        const size = Math.random();
        return { size, flaw, answer: flaw ? "juice" : size > 0.62 ? "special" : "normal" };
      }),
    [total],
  );
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<"run" | "end">("run");
  const [log, setLog] = useState<boolean[]>([]);
  const [flash, setFlash] = useState<"ok" | "no" | null>(null);
  const t = useRef(0);
  const [, draw] = useState(0);

  const finish = (l: boolean[]) => {
    setPhase("end");
    const right = l.filter(Boolean).length;
    const wrong = l.length - right;
    const unsorted = total - l.length;
    const good = right >= Math.max(1, total - 1);
    change({ perf: good ? 13 : right > 0 && wrong + unsorted <= 3 ? 4 : -6, hp: -3, stress: wrong + unsorted > 3 ? 5 : 1 });
    if (good) note("good", "선별을 거의 틀리지 않았어요.");
    if (wrong >= 3) note("bad", `선별 ${wrong}개가 상자를 잘못 갔어요.`);
    if (unsorted >= 3) note("bad", `열매 ${unsorted}개를 시간 안에 못 담았어요.`);
    note("hard", "저녁까지 상자를 채워 경매장에 보냈어요.");
  };

  useTick(total > 0 && phase === "run", 100, () => {
    t.current += 0.1;
    if (t.current >= LIMIT) finish(log);
    draw((n) => n + 1);
  });

  const put = (b: Box) => {
    const ok = items[i].answer === b;
    const next = [...log, ok];
    setLog(next);
    setFlash(ok ? "ok" : "no");
    setTimeout(() => setFlash(null), 350);
    if (i + 1 >= total) finish(next);
    else setI(i + 1);
  };

  if (total === 0 || phase === "end") {
    const right = log.filter(Boolean).length;
    const tone = right >= Math.max(1, total - 1) ? "good" : right >= Math.max(1, total - 3) || total === 0 ? "info" : "bad";
    return (
      <div className="flex flex-col gap-4">
        <Result tone={tone} title={total === 0 ? "선별할 열매가 없어요" : `바르게 담음 ${right} / ${total}`} emoji="📦" />
        {total > 0 && <Callout title="실제로는">등급이 섞이면 상자 전체가 낮은 값을 받아요.</Callout>}
        <Btn tone="primary" onClick={done} className="self-end">
          퇴근
        </Btn>
      </div>
    );
  }

  const it = items[i];
  return (
    <div className="flex flex-col gap-3">
      <Guide mem={mem} goal={`담은 열매 ${log.length} / ${total}`} />
      <TimeBar left={LIMIT - t.current} total={LIMIT} />
      <div className={`flex flex-col items-center gap-2 rounded-3xl border-2 border-[#1B2559] bg-white p-5 shadow-[4px_4px_0_#1B2559] ${flash === "no" ? "shake" : ""}`}>
        <div className="relative">
          <Tomato r={0.75} size={56 + it.size * 60} />
          {it.flaw && <span className="absolute right-1 top-4 h-3 w-5 rotate-12 rounded-full bg-[#3E2A1E]" aria-hidden />}
        </div>
        <p className="text-sm font-semibold text-[#1B2559]/70">
          {it.size > 0.62 ? "큼" : it.size > 0.3 ? "보통" : "작음"}
          {it.flaw ? " · 흠집" : ""}
        </p>
        {day.name === "장마" && i === 0 && <p className="text-sm text-[#1B2559]/70">비 온 뒤라 흠집이 많아요.</p>}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {BOXES.map((b) => (
          <Btn key={b.id} onClick={() => put(b.id)} className="flex flex-col py-3">
            <span className="font-bold">{b.name}</span>
            <span className="text-xs font-normal text-[#1B2559]/70">{b.rule}</span>
          </Btn>
        ))}
      </div>
    </div>
  );
}
