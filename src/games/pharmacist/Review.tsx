import { useMemo, useState } from "react";
import { josa, shuffle, type StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";
import { drawRx, todayOf } from "./data";
import { Guide, Who } from "./Parts";

const actions = [
  { t: "처방한 의사에게 전화해 확인하기", ok: true, res: "" },
  { t: "문제 되는 약을 내가 고쳐서 조제하기", ok: false, res: "약사 혼자 처방을 바꿀 수 없어요." },
  { t: "조심하라고 말하고 그대로 주기", ok: false, res: "위험한 약이 그대로 나갈 뻔했어요." },
];

export default function Review({ change, note, done, mem }: StageProps) {
  const list = useMemo(() => drawRx(todayOf(mem).rx), [mem]);
  const [i, setI] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [ans, setAns] = useState<number | "ok" | null>(null);
  const [act, setAct] = useState<number | null>(null);
  const acts = useMemo(() => shuffle(actions), [i]);
  const rx = list[i];
  const right = ans === (rx.bad ?? "ok");
  const needCall = ans !== null && right && rx.bad !== null;

  const judge = (a: number | "ok") => {
    setAns(a);
    if (a === (rx.bad ?? "ok")) change({ perf: 2, hp: -2 });
    else if (rx.bad === null) {
      change({ perf: -3, hp: -2, stress: 3 });
      note("bad", "괜찮은 처방을 의심했어요.");
    } else {
      change({ perf: a === "ok" ? -6 : -3, hp: -2, stress: 5 });
      note("bad", `${rx.meds[rx.bad].name}의 위험을 놓쳤어요.`);
    }
  };
  const decide = (k: number) => {
    setAct(k);
    if (acts[k].ok) {
      change({ perf: 2, stress: 2 });
      note("good", `${rx.meds[rx.bad!].name}의 위험을 막았어요.`);
    } else {
      change({ perf: -4, stress: 3 });
      note("bad", "의사에게 확인하지 않았어요.");
    }
  };
  const next = () => {
    if (i + 1 >= list.length) {
      note("hard", "손님이 기다려도 처방을 다 읽어야 했어요.");
      return done();
    }
    setI(i + 1);
    setOpen(null);
    setAns(null);
    setAct(null);
  };
  const over = ans !== null && (!needCall || act !== null);

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="손님에게 위험한 약이 있는지 찾아요." />
      <Panel key={i} className="slide-in">
        <Who p={rx.who} sub={rx.why} n={i + 1} total={list.length} />
        <dl className="mt-4 grid gap-1 rounded-2xl bg-[#E4F8D3] px-4 py-3">
          {rx.record.map(([k, v]) => (
            <div key={k} className="flex gap-3">
              <dt className="w-16 shrink-0 text-sm leading-6">{k}</dt>
              <dd className="font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
        <h3 className="mt-4 font-bold">처방전</h3>
        <ul className="mt-2 grid gap-2">
          {rx.meds.map((m, k) => {
            const hit = ans !== null && rx.bad === k;
            const shown = open === k || hit;
            return (
              <li key={m.name} className={`rounded-2xl border-2 ${hit ? "border-[#E0412E] bg-[#FFE9E5]" : shown ? "border-[#1B2559]" : "border-[#1B2559]/25"}`}>
                <button aria-expanded={shown} onClick={() => setOpen(open === k ? null : k)} className="flex w-full flex-wrap items-baseline justify-between gap-x-3 rounded-2xl px-4 py-3 text-left focus-visible:outline-3 focus-visible:outline-[#3A7BFF]">
                  <span className="font-bold">{m.name}</span>
                  <span className="tabular-nums">{m.dose}</span>
                </button>
                {shown && (
                  <div className="flex flex-col gap-3 px-4 pb-3">
                    <p className="leading-relaxed">{m.info}</p>
                    {ans === null && (
                      <button onClick={() => judge(k)} className="self-start rounded-xl border-2 border-[#E0412E] bg-white px-3 py-2 font-semibold text-[#B92E1E] focus-visible:outline-3 focus-visible:outline-[#3A7BFF]">
                        이 약이 위험해요
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>
      {ans === null && (
        <>
          {i === 0 && <p className="font-semibold">약을 누르면 약 정보가 나와요. 약 정보는 체험용 예시예요.</p>}
          <Btn tone="primary" className="self-end" onClick={() => judge("ok")}>
            문제없어요, 조제하기
          </Btn>
        </>
      )}
      {ans !== null && (
        <Result tone={right ? "good" : "bad"} title={right ? (rx.bad === null ? "안전한 처방이에요" : "위험을 찾았어요") : rx.bad === null ? "안전한 처방이었어요" : `${josa(rx.meds[rx.bad].name, "이", "가")} 위험했어요`}>
          {rx.reason}
        </Result>
      )}
      {needCall && (
        <div className="grid gap-3">
          <p className="font-semibold">어떻게 할까요?</p>
          {acts.map((a, k) => (
            <Btn key={a.t} tone={act === k ? "on" : "plain"} disabled={act !== null} onClick={() => decide(k)} className={`text-left ${act === k ? "!opacity-100" : ""}`}>
              {a.t}
            </Btn>
          ))}
          {act !== null && (
            <Result tone={acts[act].ok ? "good" : "bad"} title={acts[act].ok ? "처방이 바뀌었어요" : "의사에게 확인해야 해요"}>
              {acts[act].ok ? rx.call : acts[act].res}
            </Result>
          )}
        </div>
      )}
      {over && (
        <Btn tone="primary" className="self-end" onClick={next}>
          {i + 1 >= list.length ? "처방 검토 마치기" : "다음 손님"}
        </Btn>
      )}
    </div>
  );
}
