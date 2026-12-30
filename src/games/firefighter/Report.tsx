import { useMemo, useState } from "react";
import { shuffle, type StageProps } from "../types";
import { Btn, Result } from "../ui";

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

export default function Report({ change, note, done }: StageProps) {
  const list = useMemo(() => shuffle(tasks), []);
  const [on, setOn] = useState<Set<string>>(new Set());
  const [checked, setChecked] = useState(false);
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
      change({ perf: 5 });
      note("good", "장비 점검을 빠짐없이 끝내 다음 출동을 준비했어요.");
    }
    if (missed.length) {
      change({ perf: -3 * missed.length });
      note("bad", `장비 점검 때 '${missed[0].t}'를 빠뜨렸어요.`);
    }
    if (traps.length) {
      change({ perf: -4 * traps.length, stress: 4 });
      note("bad", `'${traps[0].t}'를 했어요. ${traps[0].why}`);
    }
  };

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
            <Btn tone="primary" onClick={done} className="self-end">
              근무 마치기
            </Btn>
          </>
        )}
      </div>
    );
}
