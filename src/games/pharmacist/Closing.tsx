import { useEffect, useMemo, useState } from "react";
import { pick, shuffle, type StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";
import { todayOf } from "./data";
import { Guide, Pill } from "./Parts";

const names = ["감기약", "소화제", "두통약", "파스", "안약", "연고", "비타민", "멀미약", "소독약", "지사제", "코 스프레이", "밴드"];
const coldNames = ["인슐린", "냉장 안약", "냉장 시럽"];
const day = 86400000;
const fmt = (d: Date) => `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
const colors = ["#CFE4FF", "#FFE2B8", "#DDF3C8", "#FFD6E0", "#E6DCFF"];

export default function Closing(props: StageProps) {
  const [count, setCount] = useState(false);
  return count ? <Tray {...props} /> : <Shelf {...props} next={() => setCount(true)} />;
}

/** 상온 선반에서 유효기간이 지난 약과 냉장 약 꺼내기 */
function Shelf({ change, note, mem, next }: StageProps & { next: () => void }) {
  const sec = todayOf(mem).sec;
  const today = useMemo(() => new Date(), []);
  const boxes = useMemo(() => {
    const cold = pick([1, 2]);
    const old = 4 - cold;
    const at = (d: number) => fmt(new Date(today.getTime() + d * day));
    const rooms = shuffle(names).slice(0, 9 - cold).map((name, k) => ({
      name,
      date: at(k < old ? -(5 + Math.floor(Math.random() * 330)) : 12 + Math.floor(Math.random() * 600)),
      keep: "실온 보관",
      bad: k < old,
    }));
    const cools = shuffle(coldNames).slice(0, cold).map((name) => ({ name, date: at(60 + Math.floor(Math.random() * 300)), keep: "2~8℃ 보관", bad: true }));
    return shuffle([...rooms, ...cools]).map((b, k) => ({ ...b, color: colors[k % colors.length] }));
  }, [today]);
  const [out, setOut] = useState<number[]>([]);
  const [left, setLeft] = useState(sec);
  const [end, setEnd] = useState(false);
  const missed = boxes.filter((b, k) => b.bad && !out.includes(k)).length;
  const extra = out.filter((k) => !boxes[k].bad).length;

  const close = missed + extra === 1;

  const finish = () => {
    setEnd(true);
    if (!missed && !extra) {
      change({ perf: 6, hp: -4 });
      note("good", "꺼내야 할 약을 모두 골랐어요.");
    } else {
      change({ perf: close ? 2 : -Math.min(8, missed * 2 + extra), hp: -4, stress: 3 });
      note("bad", missed ? `치워야 할 약 ${missed}개를 놓쳤어요.` : "멀쩡한 약까지 꺼냈어요.");
    }
  };
  useEffect(() => {
    if (end) return;
    if (left <= 0) return finish();
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [left, end]);

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="실온 선반에 두면 안 되는 약을 꺼내요." />
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-bold tabular-nums">오늘 {fmt(today)}</p>
        <p className={`font-display text-2xl tabular-nums ${left <= 10 && !end ? "text-[#C22F1D]" : ""}`}>{left}초</p>
      </div>
      <Panel className="!p-2 sm:!p-4">
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="약 선반">
          {boxes.map((b, k) => {
            const on = out.includes(k);
            const mark = end ? (b.bad ? (on ? "border-[#1E8E55] bg-[#E3F7EC]" : "border-[#E0412E] bg-[#FFE9E5]") : on ? "border-[#C99A00] bg-[#FFF6D6]" : "border-[#1B2559]/20 bg-white") : on ? "translate-y-1 border-dashed border-[#1B2559] bg-[#E8ECF5]" : "border-[#1B2559] bg-white";
            return (
              <button
                key={b.name}
                disabled={end}
                aria-pressed={on}
                onClick={() => setOut((v) => (on ? v.filter((x) => x !== k) : [...v, k]))}
                className={`overflow-hidden rounded-xl border-2 pb-2 text-center focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${mark}`}
              >
                <span className="block border-b-2 border-[#1B2559]/20 py-1.5 font-bold" style={{ background: b.color }}>{b.name}</span>
                <span className="mt-1.5 block text-sm font-semibold tabular-nums">~{b.date}</span>
                <span className="block text-sm tabular-nums">{b.keep}</span>
                <span className="block text-sm font-bold">{on ? "꺼냄" : end && b.bad ? "놓침" : "\u00a0"}</span>
              </button>
            );
          })}
        </div>
      </Panel>
      {!end ? (
        <Btn tone="primary" className="self-end" disabled={!out.length} onClick={finish}>{out.length}개 꺼내기</Btn>
      ) : (
        <>
          <Result tone={!missed && !extra ? "good" : close ? "info" : "bad"} title={!missed && !extra ? "선반이 깨끗해졌어요" : missed && extra ? `${missed}개를 놓치고 멀쩡한 약도 꺼냈어요` : missed ? `${missed}개를 놓쳤어요` : "멀쩡한 약도 꺼냈어요"}>
            {missed || extra ? "유효기간과 보관 온도를 함께 봐야 해요." : null}
          </Result>
          <Btn tone="primary" className="self-end" onClick={next}>알약 세러 가기</Btn>
        </>
      )}
    </div>
  );
}

/** 엄격하게 관리하는 약을 세어 장부와 맞추기 */
function Tray({ change, note, done, mem }: StageProps) {
  const q = useMemo(() => {
    const expect = 11 + Math.floor(Math.random() * 5) + todayOf(mem).extra;
    const gone = [3 + Math.floor(Math.random() * 5), 4 + Math.floor(Math.random() * 6)];
    const real = expect - pick([0, 1, 1, 2]);
    const cells = shuffle(Array.from({ length: 35 }, (_, k) => k)).slice(0, real);
    return {
      expect,
      gone,
      real,
      start: expect + gone[0] + gone[1],
      pills: cells.map((c) => ({ x: ((c % 7) + 0.5 + (Math.random() - 0.5) * 0.25) * (100 / 7), y: (Math.floor(c / 7) + 0.5 + (Math.random() - 0.5) * 0.25) * 20 })),
    };
  }, [mem]);
  const [seen, setSeen] = useState<number[]>([]);
  const [ans, setAns] = useState<number | null>(null);
  const short = q.expect - q.real;
  const right = ans === short;
  const choose = (n: number) => {
    setAns(n);
    change(n === short ? { perf: 5, hp: -2 } : { perf: -4, hp: -2, stress: 3 });
    note(n === short ? "good" : "bad", n === short ? "남은 수면제를 정확히 셌어요." : "남은 수면제를 잘못 셌어요.");
    note("hard", "손님이 모두 간 뒤에도 약을 세야 했어요.");
  };

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="남은 수면제가 장부와 맞는지 확인해요." />
      <Panel className="slide-in">
        <h3 className="mb-2 font-bold">오늘 수면제 장부</h3>
        <dl className="grid grid-cols-3 gap-2 text-center">
          {[["아침에 있던 약", q.start], ["오전에 나간 약", q.gone[0]], ["오후에 나간 약", q.gone[1]]].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-[#E4F8D3] px-1 py-2">
              <dt className="text-sm">{k}</dt>
              <dd className="font-display text-2xl tabular-nums">{v}알</dd>
            </div>
          ))}
        </dl>
        <div className="relative mt-4 aspect-[7/5] w-full rounded-2xl border-2 border-[#1B2559] bg-[#DDE8F7] sm:mx-auto sm:max-w-lg">
          {q.pills.map((p, k) => (
            <button
              key={k}
              aria-label={`알약 ${k + 1}`}
              aria-pressed={seen.includes(k)}
              onClick={() => setSeen((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]))}
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              className={`absolute w-[13%] -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:outline-3 focus-visible:outline-[#3A7BFF] ${seen.includes(k) ? "opacity-35" : ""}`}
            >
              <Pill look={{ color: "#fff", shape: "round" }} big className="w-full" />
            </button>
          ))}
        </div>
      </Panel>
      {ans === null ? (
        <>
          <p className="font-semibold">센 알약을 누르면 흐려져요.</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {["장부와 같아요", "1알 모자라요", "2알 모자라요"].map((t, n) => <Btn key={t} onClick={() => choose(n)}>{t}</Btn>)}
          </div>
        </>
      ) : (
        <>
          <Result tone={right ? "good" : "bad"} title={right ? (short ? "모자란 수를 찾았어요" : "장부와 딱 맞아요") : "잘못 셌어요"}>
            장부에는 {q.expect}알, 쟁반에는 {q.real}알이에요.
          </Result>
          <Btn tone="primary" className="self-end" onClick={done}>약국 문 닫기</Btn>
        </>
      )}
    </div>
  );
}
