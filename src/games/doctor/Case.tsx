import { useRef, useState } from "react";
import type { StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import type { CaseData } from "./cases";

type Step = "ask" | "test" | "dx" | "tx" | "explain" | "end";
const steps: [Step, string][] = [
  ["ask", "문진"],
  ["test", "검사"],
  ["dx", "진단"],
  ["tx", "치료"],
  ["explain", "설명"],
];

export default function Case({ data, stats, change, note, done, mem }: StageProps & { data: CaseData }) {
  const limit = useRef(stats.hp < 30 ? 2 : 3).current;
  const [step, setStep] = useState<Step>("ask");
  const [asked, setAsked] = useState<number[]>([]);
  const [tests, setTests] = useState<Set<number>>(new Set());
  const [tested, setTested] = useState(false);
  const [wrongDx, setWrongDx] = useState<number[]>([]);
  const [dxOk, setDxOk] = useState(false);
  const [tx, setTx] = useState<number | null>(null);
  const [ex, setEx] = useState<number | null>(null);

  const p = data.patient;
  const clues = asked.map((i) => data.questions[i]).filter((q) => q.clue);
  const keyTotal = Math.min(limit, data.questions.filter((q) => q.clue).length);
  const missing = data.tests.filter((t, i) => t.need === "yes" && !tests.has(i));
  const extra = data.tests.filter((t, i) => t.need === "no" && tests.has(i));
  const minutes = data.tests.reduce((s, t, i) => (tests.has(i) ? s + t.min : s), 0);

  const ask = (i: number) => {
    if (asked.includes(i) || asked.length >= limit) return;
    setAsked([...asked, i]);
    change(data.questions[i].clue ? { hp: -1, perf: 3 } : { hp: -1 });
  };

  const toTest = () => {
    change({ hp: -2 });
    if (clues.length === 0) note("bad", `${p.name.replace("예시: ", "")} 님에게 중요한 단서를 묻지 못했어요.`);
    else if (clues.length >= keyTotal) note("good", `문진으로 중요한 단서(${clues.map((c) => c.clue).join(", ")})를 찾았어요.`);
    setStep("test");
  };

  const toggle = (i: number) =>
    setTests((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });

  const runTests = () => {
    setTested(true);
    change({ hp: -2 });
    if (!missing.length) change({ perf: 5 });
    if (extra.length) {
      change({ stress: 4 * extra.length, perf: -2 * extra.length });
      note("bad", `필요 없는 검사(${extra.map((t) => t.name).join(", ")})를 해서 환자가 오래 기다리고 비용도 늘었어요.`);
    }
    if (missing.length) note("bad", `꼭 필요한 검사(${missing[0].name})를 빠뜨렸어요.`);
    else if (!extra.length) note("good", "꼭 필요한 검사만 골라 환자가 덜 기다렸어요.");
  };

  const pickDx = (i: number) => {
    const d = data.dx[i];
    if (d.correct) {
      setDxOk(true);
      change({ hp: -2, perf: wrongDx.length ? 3 : missing.length ? 6 : 12 });
      if (!wrongDx.length) note("good", `한 번에 정확히 진단했어요: ${d.label}`);
    } else {
      setWrongDx([...wrongDx, i]);
      change({ perf: -5, stress: 3 });
      if (!wrongDx.length) note("bad", `처음에 잘못 진단할 뻔했어요: ${d.label}`);
    }
  };

  const pickTx = (i: number) => {
    setTx(i);
    const t = data.tx[i];
    if (t.correct) change({ hp: -2, perf: 12 });
    else {
      change({ hp: -2, perf: -10, stress: 6 });
      note("bad", `치료를 잘못 골랐어요: ${t.label}`);
    }
  };

  const pickEx = (i: number) => {
    setEx(i);
    const e = data.explain[i];
    if (e.kind === "good") {
      change({ hp: -1, perf: 8, stress: -3 });
      note("good", `${data.explainTo}에게 쉬운 말로 친절하게 설명했어요.`);
    } else {
      change({ hp: -1, perf: -6, stress: 4 });
      note("bad", e.kind === "jargon" ? `어려운 의학 용어로 설명해서 ${data.explainTo}에게 잘 전달되지 않았어요.` : `${data.explainTo}에게 설명을 너무 짧게 끝내서 걱정을 남겼어요.`);
    }
    mem[`case_${data.id}`] = { clues: clues.length, missing: missing.length, wrongDx: wrongDx.length, tx: data.tx[tx ?? 0]?.correct, ex: e.kind };
    setStep("end");
  };

  const cur = steps.findIndex(([s]) => s === step);
  const taskLine =
    step === "ask"
      ? `🗣️ 질문 ${limit}개를 골라 단서를 찾아요`
      : step === "test"
        ? "🧪 꼭 필요한 검사만 체크하고 '검사하기'"
        : step === "dx"
          ? "🔎 단서와 검사 결과로 병을 골라요"
          : step === "tx"
            ? "💊 알맞은 치료를 골라요"
            : step === "explain"
              ? `💬 ${data.explainTo}에게 설명할 말을 골라요`
              : "✅ 진료가 끝났어요";
  const txPick = tx === null ? null : data.tx[tx];
  const exPick = ex === null ? null : data.explain[ex];
  const goodTx = data.tx.find((t) => t.correct)!;
  const score = [clues.length >= keyTotal, !missing.length && !extra.length, !wrongDx.length, !!txPick?.correct, exPick?.kind === "good"].filter(Boolean).length;

  return (
    <div className="flex flex-col gap-4">
      <ol className="flex flex-wrap gap-1.5 text-sm" aria-label="진료 단계">
        {steps.map(([s, l], k) => (
          <li
            key={s}
            aria-current={k === cur ? "step" : undefined}
            className={`rounded-full border-2 border-[#1B2559] px-3 py-1 font-semibold ${k === cur ? "bg-[#1B2559] text-white" : k < cur || step === "end" ? "bg-[#E3F7EC]" : "bg-white text-[#1B2559]/60"}`}
          >
            {k + 1}. {l}
          </li>
        ))}
      </ol>

      <p className="font-bold">{taskLine}</p>

      <Panel>
        <div className="flex gap-4">
          <span className="text-5xl" aria-hidden>{p.emoji}</span>
          <div className="min-w-0">
            <p className="font-bold">
              {p.name} · {p.age}
            </p>
            {p.with && <p className="text-sm text-[#1B2559]/70">{p.with}</p>}
            <p className="mt-1 leading-relaxed">{p.says}</p>
          </div>
        </div>
        {data.urgent && <p className="mt-3 rounded-xl bg-[#FFE9E5] px-3 py-2 text-sm font-bold text-[#E0412E]">⏱ {data.urgent}</p>}
        {clues.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {clues.map((c) => (
              <span key={c.clue} className="rounded-full border-2 border-[#1E8E55] bg-[#E3F7EC] px-2.5 py-0.5 text-sm font-semibold">
                🔎 {c.clue}
              </span>
            ))}
          </div>
        )}
      </Panel>

      {step === "ask" && (
        <>
          {asked.length > 0 && (
            <div className="flex flex-col gap-2">
              {asked.map((i) => (
                <div key={i} className="flex flex-col gap-1.5">
                  <p className="self-end rounded-2xl rounded-br-sm bg-[#1B2559] px-3 py-2 text-white">{data.questions[i].q}</p>
                  <p className="self-start rounded-2xl rounded-bl-sm border-2 border-[#1B2559] bg-white px-3 py-2">{data.questions[i].a}</p>
                </div>
              ))}
            </div>
          )}
          <Panel>
            <p className="font-semibold">
              질문 {asked.length} / {limit}
            </p>
            {limit < 3 && <p className="mt-1 text-sm font-semibold text-[#E0412E]">너무 피곤해서 질문을 하나 덜 해요.</p>}
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {data.questions.map((q, i) => (
                <Btn key={i} onClick={() => ask(i)} disabled={asked.includes(i) || asked.length >= limit} className="text-left">
                  {q.q}
                </Btn>
              ))}
            </div>
          </Panel>
          {asked.length >= limit && (
            <Result tone={clues.length ? "good" : "bad"} title={clues.length ? `단서 ${clues.length}개 발견!` : "단서를 못 찾았어요"} emoji="🔎">
              {clues.length ? "이제 검사로 확인해요." : "검사 결과를 잘 살펴봐요."}
            </Result>
          )}
          <Btn tone="primary" onClick={toTest} disabled={!asked.length} className="self-end">
            검사하러 가기
          </Btn>
        </>
      )}

      {step === "test" && (
        <>
          <Panel>
            <p className="font-semibold">필요한 검사만 골라요</p>
            <div className="mt-3 grid gap-2">
              {data.tests.map((t, i) => {
                const sel = tests.has(i);
                const tone = !tested ? (sel ? "border-[#1B2559] bg-[#1B2559] text-white" : "border-[#1B2559]/30 bg-white") : t.need === "yes" ? (sel ? "border-[#1E8E55] bg-[#E3F7EC]" : "border-[#E0412E] bg-[#FFE9E5]") : t.need === "no" && sel ? "border-[#E0412E] bg-[#FFE9E5]" : sel ? "border-[#1E8E55] bg-[#E3F7EC]" : "border-[#1B2559]/30 bg-white";
                return (
                  <button
                    key={t.name}
                    disabled={tested}
                    onClick={() => toggle(i)}
                    aria-pressed={sel}
                    className={`flex items-start gap-3 rounded-2xl border-2 px-4 py-3 text-left focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${tone}`}
                  >
                    <span aria-hidden className="mt-0.5">{sel ? "☑" : "☐"}</span>
                    <span className="min-w-0">
                      <span className="font-semibold">{t.name}</span> <span className="text-sm opacity-70">{t.min}분</span>
                      {tested && sel && <span className="mt-1 block font-semibold">결과: {t.result}</span>}
                      {tested && (t.need !== "ok" || sel) && <span className="mt-0.5 block text-sm opacity-80">{t.why}</span>}
                    </span>
                  </button>
                );
              })}
            </div>
            {!tested && <p className="mt-2 text-sm text-[#1B2559]/70">고른 검사 시간: {minutes}분</p>}
          </Panel>
          {!tested ? (
            <Btn tone="primary" onClick={runTests} disabled={!tests.size} className="self-end">
              검사하기
            </Btn>
          ) : (
            <>
              {missing.length === 0 && extra.length === 0 ? (
                <Result tone="good" title="딱 필요한 검사만!" emoji="🧪">
                  {minutes}분 만에 결과가 다 나왔어요.
                </Result>
              ) : (
                <Result tone="bad" title={missing.length ? "필요한 검사를 빠뜨렸어요" : "환자가 오래 기다렸어요"} emoji="🧪">
                  {missing.length ? `${missing.map((t) => t.name).join(", ")} 결과가 없어요.` : "필요 없는 검사로 시간과 비용이 늘었어요."}
                </Result>
              )}
              <Btn tone="primary" onClick={() => setStep("dx")} className="self-end">
                진단하러 가기
              </Btn>
            </>
          )}
        </>
      )}

      {step === "dx" && (
        <>
          {missing.length > 0 && <Callout tone="bad">⚠️ 검사 결과가 빠져 있어 진단이 더 어려워요.</Callout>}
          <Panel>
            <p className="font-semibold">무슨 병일까요?</p>
            <div className="mt-3 grid gap-2">
              {data.dx.map((d, i) => (
                <Btn key={d.label} tone={dxOk && d.correct ? "on" : "plain"} onClick={() => pickDx(i)} disabled={dxOk || wrongDx.includes(i)} className="text-left">
                  {d.label}
                </Btn>
              ))}
            </div>
          </Panel>
          {wrongDx.length > 0 && !dxOk && (
            <Result key={wrongDx.length} tone="bad" title="틀렸어요. 다시!" emoji="❌">
              {data.dx[wrongDx[wrongDx.length - 1]].why}
            </Result>
          )}
          {dxOk && (
            <>
              <Result tone="good" title={wrongDx.length ? "이제 맞혔어요!" : "정확한 진단!"} emoji="🩺">
                {data.dx.find((d) => d.correct)!.why}
              </Result>
              <Btn tone="primary" onClick={() => setStep("tx")} className="self-end">
                치료 정하기
              </Btn>
            </>
          )}
        </>
      )}

      {step === "tx" && (
        <>
          <Panel>
            <p className="font-semibold">어떻게 치료할까요?</p>
            <div className="mt-3 grid gap-2">
              {data.tx.map((t, i) => (
                <Btn key={t.label} tone={tx === i ? "on" : "plain"} onClick={() => pickTx(i)} disabled={tx !== null} className="text-left">
                  {t.label}
                </Btn>
              ))}
            </div>
          </Panel>
          {txPick && (
            <>
              <Result tone={txPick.correct ? "good" : "bad"} title={txPick.correct ? "알맞은 치료!" : "틀린 치료예요"} emoji="💊">
                {txPick.why}
              </Result>
              {!txPick.correct && <Callout title="알맞은 치료">{goodTx.label}</Callout>}
              <Btn tone="primary" onClick={() => setStep("explain")} className="self-end">
                설명하러 가기
              </Btn>
            </>
          )}
        </>
      )}

      {step === "explain" && (
        <Panel>
          <p className="font-semibold">{data.explainTo}에게 어떻게 설명할까요?</p>
          <div className="mt-3 grid gap-2">
            {data.explain.map((e, i) => (
              <Btn key={e.label} onClick={() => pickEx(i)} className="text-left font-normal">
                {e.label}
              </Btn>
            ))}
          </div>
        </Panel>
      )}

      {step === "end" && exPick && (
        <>
          <Result tone={exPick.kind === "good" ? "good" : "bad"} title={exPick.kind === "good" ? "잘 전달됐어요!" : exPick.kind === "jargon" ? "너무 어려웠어요" : "너무 짧았어요"} emoji="💬">
            {exPick.result}
          </Result>
          <Result tone={score >= 4 ? "good" : score >= 2 ? "info" : "bad"} title={`진료 끝! 5개 중 ${score}개 성공`} emoji="🏁">
            <ul className="mt-1 space-y-0.5 rounded-2xl bg-white/90 p-2 text-sm text-[#1B2559]">
              <li>{clues.length >= keyTotal ? "✅" : "▫️"} 문진 단서 {clues.length}개 찾기</li>
              <li>{!missing.length && !extra.length ? "✅" : "▫️"} 필요한 검사만 하기 ({minutes}분)</li>
              <li>{!wrongDx.length ? "✅" : "▫️"} 한 번에 진단하기{wrongDx.length ? ` (${wrongDx.length}번 틀림)` : ""}</li>
              <li>{txPick?.correct ? "✅" : "▫️"} 알맞은 치료 고르기</li>
              <li>{exPick.kind === "good" ? "✅" : "▫️"} 쉬운 말로 설명하기</li>
            </ul>
          </Result>
          <Callout title="기억해요">{data.lesson}</Callout>
          <Btn tone="primary" onClick={done} className="self-end">
            진료 마치기
          </Btn>
        </>
      )}

      <p className="text-center text-xs text-[#1B2559]/60">게임 속 진료는 놀이용이에요. 아프면 꼭 어른께 말하고 병원에 가요.</p>
    </div>
  );
}
