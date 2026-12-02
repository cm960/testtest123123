import { useMemo, useState } from "react";
import { shuffle, type StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";

const tasks = [
  { t: "공기호흡기 공기통 충전하기", ok: true, why: "빈 공기통으론 다음 출동 때 들어갈 수 없어요." },
  { t: "호스를 펴서 말린 뒤 감아 정리하기", ok: true, why: "잘 마른 호스라야 바로 펼 수 있어요." },
  { t: "소방차 물탱크 가득 채우기", ok: true, why: "도착하자마자 물을 뿌릴 수 있게 준비해요." },
  { t: "그을린 방화복을 세탁하고 말리기", ok: true, why: "그을음엔 몸에 해로운 물질이 묻어 있어요." },
  { t: "장비 점검 기록 남기기", ok: true, why: "다음 근무자도 알 수 있게 적어 둬요." },
  { t: "그을음 묻은 방화복을 그대로 걸어 두기", ok: false, why: "해로운 물질이 몸에 닿을 수 있어요." },
  { t: "다 쓴 공기통을 그대로 차에 싣기", ok: false, why: "다음 출동 때 공기가 없어요." },
  { t: "젖은 호스를 둘둘 말아 그대로 두기", ok: false, why: "곰팡이가 생기고 호스가 상해요." },
];

const kindOpts = ["화재", "구조", "구급"];
const causeOpts = ["주방 기름 냄비", "전기 콘센트", "담배꽁초", "촛불"];

function Row({ label, opts, value, set, good, sent }: { label: string; opts: (string | number)[]; value: string | number | null; set: (v: never) => void; good: boolean; sent: boolean }) {
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {opts.map((v) => (
          <Btn key={v} tone={value === v ? "on" : "plain"} disabled={sent} onClick={() => set(v as never)} aria-pressed={value === v} className="px-3 py-2 text-sm">
            {typeof v === "number" ? `${v}명` : v}
          </Btn>
        ))}
      </div>
      {sent && <p className={`mt-1 text-sm font-semibold ${good ? "text-[#1E8E55]" : "text-[#E0412E]"}`}>{good ? "맞아요" : "다시 떠올려 봐요"}</p>}
    </fieldset>
  );
}

export default function Report({ change, note, done, mem }: StageProps) {
  const list = useMemo(() => shuffle(tasks), []);
  const [on, setOn] = useState<Set<string>>(new Set());
  const [checked, setChecked] = useState(false);
  const [part, setPart] = useState<"check" | "report">("check");
  const [kind, setKind] = useState<string | null>(null);
  const [cause, setCause] = useState<string | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const [sent, setSent] = useState(false);
  const realCause = (mem.fireCause as string) ?? "주방 기름 냄비";
  const realCount = (mem.rescued as number) ?? 0;
  const causes = useMemo(() => shuffle(causeOpts.includes(realCause) ? causeOpts : [realCause, ...causeOpts.slice(1)]), [realCause]);

  const toggle = (t: string) =>
    setOn((s) => {
      const n = new Set(s);
      if (n.has(t)) n.delete(t);
      else n.add(t);
      return n;
    });

  const verdict = { missed: tasks.filter((x) => x.ok && !on.has(x.t)).length, traps: tasks.filter((x) => !x.ok && on.has(x.t)).length };

  const finishCheck = () => {
    setChecked(true);
    const missed = tasks.filter((x) => x.ok && !on.has(x.t));
    const traps = tasks.filter((x) => !x.ok && on.has(x.t));
    change({ hp: -5 });
    if (!missed.length && !traps.length) {
      change({ perf: 8 });
      note("good", "장비 점검을 빠짐없이 끝내 다음 출동을 준비했어요.");
    }
    if (missed.length) {
      change({ perf: -3 * missed.length });
      note("bad", `장비 점검 때 '${missed[0].t}'를 빠뜨렸어요.`);
    }
    if (traps.length) {
      change({ perf: -5 * traps.length, stress: 4 });
      note("bad", `'${traps[0].t}'를 했어요. ${traps[0].why}`);
    }
  };

  const okKind = kind === "화재";
  const okCause = cause === realCause;
  const okCount = count === realCount;

  const send = () => {
    setSent(true);
    change({ stress: 2 });
    const right = [okKind, okCause, okCount].filter(Boolean).length;
    change({ perf: right * 3 - (3 - right) * 3 });
    if (right === 3) note("good", "현장을 정확히 기억해 보고했어요.");
    else note("bad", "출동 보고서에 현장과 다른 내용을 적었어요.");
  };

  if (part === "check") {
    return (
      <div className="flex flex-col gap-4">
        <p className="font-bold">🧰 해야 할 일만 골라 누르고 '점검 끝내기'</p>
        <div className="grid gap-2">
          {list.map((x) => {
            const sel = on.has(x.t);
            const res = checked ? (x.ok === sel ? "right" : "wrong") : null;
            return (
              <button
                key={x.t}
                disabled={checked}
                onClick={() => toggle(x.t)}
                aria-pressed={sel}
                className={`flex items-start gap-3 rounded-2xl border-2 px-4 py-3 text-left focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${
                  res === "wrong" ? "border-[#E0412E] bg-[#FFE9E5]" : res === "right" && sel ? "border-[#1E8E55] bg-[#E3F7EC]" : sel ? "border-[#1B2559] bg-[#1B2559] text-white" : "border-[#1B2559]/30 bg-white"
                }`}
              >
                <span aria-hidden className="mt-0.5">{sel ? "☑" : "☐"}</span>
                <span>
                  <span className="font-semibold">{x.t}</span>
                  {checked && (res === "wrong" || x.ok) && <span className="mt-0.5 block text-sm opacity-80">{x.why}</span>}
                </span>
              </button>
            );
          })}
        </div>
        {!checked ? (
          <Btn tone="primary" onClick={finishCheck} disabled={!on.size} className="self-end">
            점검 끝내기
          </Btn>
        ) : (
          <>
            <Result tone={verdict.missed + verdict.traps === 0 ? "good" : verdict.missed + verdict.traps >= 3 ? "bad" : "info"} title={verdict.missed + verdict.traps === 0 ? "완벽한 점검!" : "빨간 칸을 확인해요"} emoji="🧰">
              {verdict.missed > 0 && `${verdict.missed}개를 빠뜨렸어요. `}
              {verdict.traps > 0 && `하면 안 되는 일 ${verdict.traps}개를 했어요.`}
              {verdict.missed + verdict.traps === 0 && "다음 출동 준비 끝!"}
            </Result>
            <Btn tone="primary" onClick={() => setPart("report")} className="self-end">
              보고서 쓰기
            </Btn>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Panel>
        <p className="font-bold">📝 출동 보고서</p>
        <p className="mt-1 text-sm text-[#1B2559]/70 break-keep">오늘 3층 아파트 출동을 떠올려 세 칸을 채워요.</p>
        <div className="mt-4 grid gap-4">
          <Row label="출동 종류" opts={kindOpts} value={kind} set={setKind} good={okKind} sent={sent} />
          <Row label="화재 원인" opts={causes} value={cause} set={setCause} good={okCause} sent={sent} />
          <Row label="내가 직접 구조한 사람 수" opts={[0, 1, 2, 3]} value={count} set={setCount} good={okCount} sent={sent} />
        </div>
      </Panel>
      {!sent ? (
        <Btn tone="primary" onClick={send} disabled={kind === null || cause === null || count === null} className="self-end">
          보고서 제출
        </Btn>
      ) : (
        <>
          <Result tone={okKind && okCause && okCount ? "good" : "bad"} title={okKind && okCause && okCount ? "정확한 보고서!" : "틀린 칸이 있어요"} emoji="📝">
            실제: 화재 출동, 원인 {realCause}, 직접 구조 {realCount}명.
          </Result>
          <Btn tone="primary" onClick={done} className="self-end">
            근무 마치기
          </Btn>
        </>
      )}
    </div>
  );
}
