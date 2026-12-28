import { useMemo, useState } from "react";
import { shuffle, type StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";
import { Guide, todayOf } from "./Parts";

/** want: 팀장이 달라는 칸, need: 정말 필요한 칸. truth: 물어봤을 때의 대답 */
type Ask = { id: string; name: string; want: number; need: number; say: string; truth: string };
const TOTAL = 12;
const ASKS = 3;

function makeAsks(): Ask[] {
  const [a, b, c] = shuffle([1, 1, 2]);
  const t = (n: number, few: string, more: string) => (n === 1 ? few : more);
  return shuffle<Ask>([
    { id: "pay", name: "직원 월급", want: 4, need: 4, say: "월급날이 이번 주 금요일이에요", truth: "직원 30명의 월급이라 줄일 수 없어요" },
    { id: "fix", name: "공장 기계 수리", want: 2, need: 2, say: "멈춤 단추가 가끔 안 눌려요", truth: "사람이 다칠 수 있어 미룰 수 없어요" },
    { id: "steel", name: "재료 사기", want: 4, need: a, say: "넉넉히 사 두고 싶어요", truth: t(a, "창고에 남은 게 많아 1칸이면 돼요", "받은 주문을 만들려면 2칸은 필요해요") },
    { id: "ad", name: "광고하기", want: 3, need: b, say: "버스마다 광고를 붙여요", truth: t(b, "동네 버스 1칸으로 시작해도 돼요", "이미 약속한 광고가 2칸이에요") },
    { id: "new", name: "새 제품 만들기", want: 3, need: c, say: "뚜껑이 접히는 컵이에요", truth: t(c, "이번 달은 견본만 만들어 1칸이면 돼요", "이번 달 시험을 마치려면 2칸이 필요해요") },
    { id: "sofa", name: "대표실 꾸미기", want: 2, need: 0, say: "손님이 오면 멋져 보여요", truth: "안 해도 일에는 문제없어요" },
  ]);
}

export default function Money({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const asks = useMemo(makeAsks, []);
  const [given, setGiven] = useState<Record<string, number>>({});
  const [told, setTold] = useState<string[]>([]);
  const [end, setEnd] = useState(false);
  const left = TOTAL - asks.reduce((s, a) => s + (given[a.id] ?? 0), 0);
  const short = asks.filter((a) => (given[a.id] ?? 0) < a.need);
  const waste = asks.filter((a) => (given[a.id] ?? 0) > a.need);

  const put = (a: Ask, n: number) => {
    const v = (given[a.id] ?? 0) + n;
    if (end || v < 0 || v > a.want || left - n < 0) return;
    setGiven({ ...given, [a.id]: v });
  };
  const finish = () => {
    setEnd(true);
    mem.saved = left;
    const key = short.some((a) => a.id === "pay" || a.id === "fix");
    change({ perf: key ? -11 : short.length ? -2 * short.length : left ? 10 : 4, stress: short.length ? 7 : 3, hp: -3 - Math.round(day.hp / 2) });
    if (!short.length) note("good", "꼭 필요한 곳부터 돈을 나눴어요.");
    if (short.some((a) => a.id === "pay")) note("bad", "직원 월급을 다 주지 못했어요.");
    if (short.some((a) => a.id === "fix")) note("bad", "위험한 기계를 고치지 못했어요.");
    note("hard", "모두의 부탁을 다 들어줄 수는 없었어요.");
  };

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="꼭 필요한 만큼만 주고 비상금을 남겨요." />
      <div className="sticky top-24 z-10 rounded-2xl border-2 border-[#1B2559] bg-[#2F3B66] p-3 text-white">
        <div className="flex justify-between font-semibold">
          <span>{end ? "비상금" : "회사 금고"} {left}칸</span>
          {!end && <span className="text-sm">물어보기 {ASKS - told.length}번 남음</span>}
        </div>
        <div className="mt-2 grid grid-cols-12 gap-1" aria-hidden>
          {Array.from({ length: TOTAL }, (_, i) => (
            <span key={i} className={`h-5 rounded border-2 border-[#1B2559] transition-colors ${i < left ? "bg-[#FFC93C]" : "bg-white/15"}`} />
          ))}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {asks.map((a) => {
          const n = given[a.id] ?? 0;
          const open = told.includes(a.id) || end;
          return (
            <div key={a.id} data-ask={a.id} data-need={a.need} className={`rounded-2xl border-2 p-3 ${end && n < a.need ? "border-[#E0412E] bg-[#FFE9E5]" : "border-[#1B2559] bg-white"}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <b>{a.name}</b>
                  <p className={`text-sm leading-snug ${open ? "font-semibold text-[#1D5FD6]" : ""}`}>{open ? a.truth : a.say}</p>
                </div>
                {!open && (
                  <button
                    type="button"
                    disabled={told.length >= ASKS}
                    onClick={() => setTold([...told, a.id])}
                    className="shrink-0 rounded-full border-2 border-[#1B2559] bg-[#E6ECF5] px-3 py-1.5 text-sm font-semibold focus-visible:outline-3 focus-visible:outline-[#3A7BFF] disabled:opacity-40"
                  >
                    꼭 필요해요?
                  </button>
                )}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <Btn className="size-11 !p-0 text-xl" aria-label={`${a.name} 한 칸 빼기`} disabled={end || !n} onClick={() => put(a, -1)}>−</Btn>
                <div className="flex flex-1 gap-1.5" aria-label={`${n}칸 줌, ${a.want}칸 요청`}>
                  {Array.from({ length: a.want }, (_, i) => (
                    <span key={i} className={`h-8 flex-1 rounded-lg border-2 ${i < n ? "num-pop border-[#1B2559] bg-[#FFC93C]" : "border-dashed border-[#1B2559]/40"}`} />
                  ))}
                </div>
                <Btn className="size-11 !p-0 text-xl" aria-label={`${a.name} 한 칸 더하기`} disabled={end || !left || n >= a.want} onClick={() => put(a, 1)}>+</Btn>
              </div>
            </div>
          );
        })}
      </div>
      {!end ? (
        <Btn tone="primary" className="self-end" onClick={finish}>이대로 나누기</Btn>
      ) : (
        <>
          <Result tone={short.length ? "bad" : left ? "good" : "info"} title={short.length ? "돈이 모자란 곳이 있어요" : left ? `비상금 ${left}칸을 남겼어요` : "비상금이 하나도 없어요"}>
            {short.length ? short.map((a) => a.name).join(", ") : waste.length ? `더 준 곳: ${waste.map((a) => a.name).join(", ")}` : "꼭 필요한 곳에 모두 갔어요"}
          </Result>
          <Callout title="실제로는 이래요">회사 돈은 늘 모자라서 무엇을 미룰지 정하는 일이 중요해요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>회의 마치기</Btn>
        </>
      )}
    </div>
  );
}
