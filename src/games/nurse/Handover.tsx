import { useMemo, useState } from "react";
import { shuffle, type StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { Guide, Who } from "./Parts";
import { patientsOf } from "./data";

const PICK = 2;

export default function Handover({ change, note, done, mem }: StageProps) {
  const list = patientsOf(mem);
  const charts = useMemo(() => list.map((p) => shuffle(p.chart)), [list]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [told, setTold] = useState(false);
  const [perfect, setPerfect] = useState(0);
  const p = list[i];
  const missed = p.chart.filter((c) => c.key && !picked.includes(c.t));
  const last = i + 1 >= list.length;

  const toggle = (t: string) => setPicked((s) => (s.includes(t) ? s.filter((x) => x !== t) : s.length < PICK ? [...s, t] : s));
  const tell = () => {
    setTold(true);
    change(missed.length ? { perf: -5 * missed.length, stress: 3 } : { perf: 5, hp: -1 });
    if (missed.length) note("bad", `${p.name} 님 인계에서 중요한 걸 빠뜨렸어요.`);
    else setPerfect((n) => n + 1);
  };
  const next = () => {
    if (last) {
      if (perfect === list.length) note("good", "꼭 필요한 내용만 정확히 인계했어요.");
      note("hard", "인계가 끝나야 퇴근할 수 있었어요.");
      return done();
    }
    setPicked([]);
    setTold(false);
    setI(i + 1);
  };

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal={`다음 간호사가 꼭 알아야 할 ${PICK}가지를 전해요.`} />
      <Panel key={i} className="slide-in">
        <Who p={p} n={i + 1} total={list.length} />
        <div className="mt-4 grid gap-2">
          {charts[i].map((c) => {
            const on = picked.includes(c.t);
            const look = told
              ? c.key
                ? on
                  ? "border-[#1E8E55] bg-[#E3F7EC]"
                  : "border-[#E0412E] bg-[#FFE9E5]"
                : "border-[#1B2559]/20 bg-white text-[#1B2559]/70"
              : on
                ? "border-[#1B2559] bg-[#1B2559] text-white"
                : "border-[#1B2559] bg-white";
            return (
              <button
                key={c.t}
                type="button"
                aria-pressed={on}
                disabled={told}
                data-key={c.key}
                onClick={() => toggle(c.t)}
                className={`flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${look}`}
              >
                {c.t}
                {told && c.key && <span className="shrink-0 text-sm">{on ? "전함" : "빠뜨림"}</span>}
              </button>
            );
          })}
        </div>
      </Panel>
      {!told ? (
        <Btn tone="primary" className="self-end" disabled={picked.length < PICK} onClick={tell}>
          인계하기 {picked.length} / {PICK}
        </Btn>
      ) : (
        <>
          <Result tone={missed.length ? "bad" : "good"} title={missed.length ? `${missed.length}가지를 빠뜨렸어요` : "빠짐없이 전했어요"} />
          {last && <Callout title="실제로는 이래요">인계에서 빠진 한 줄이 다음 근무 때 사고로 이어질 수 있어요.</Callout>}
          <Btn tone="primary" className="self-end" onClick={next}>
            {last ? "인계 마치기" : "다음 환자"}
          </Btn>
        </>
      )}
    </div>
  );
}
