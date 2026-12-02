import { useMemo, useState } from "react";
import { shuffle, type StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";

const tasks = [
  { t: "에스프레소 머신 그룹헤드를 물로 헹궈 커피 찌꺼기 빼기", ok: true, why: "커피 기름이 남으면 내일 커피에서 쓰고 탄 맛이 나요." },
  { t: "스팀 완드를 닦고 스팀을 한 번 빼기", ok: true, why: "우유가 굳어 붙으면 세균이 생기고 막혀요." },
  { t: "남은 우유 유통기한을 보고 냉장고에 넣기", ok: true, why: "우유는 상온에 두면 금방 상해요." },
  { t: "원두를 밀폐 통에 담아 보관하기", ok: true, why: "원두는 공기와 만나면 향이 빨리 날아가요." },
  { t: "오늘 판매 금액과 판매 기록이 맞는지 정산하기", ok: true, why: "돈이 맞지 않으면 어디서 틀렸는지 찾아야 해요." },
  { t: "바닥을 쓸고 쓰레기를 분리배출하기", ok: true, why: "깨끗한 가게가 내일 첫 손님을 맞아요." },
  { t: "남은 우유를 내일 바로 쓰게 바 위에 꺼내 두기", ok: false, why: "밤새 상온에 둔 우유는 상해서 버려야 해요." },
  { t: "개봉한 원두 봉지를 열어 둔 채로 두기", ok: false, why: "공기에 닿은 원두는 향이 날아가고 맛이 변해요." },
  { t: "머신 청소는 내일 아침에 몰아서 하기", ok: false, why: "밤새 굳은 찌꺼기는 지우기 어렵고, 오픈 준비 시간도 모자라요." },
];

export default function Closing({ change, note, done, mem }: StageProps) {
  const list = useMemo(() => shuffle(tasks), []);
  const [on, setOn] = useState<Set<string>>(new Set());
  const [checked, setChecked] = useState(false);
  const [verdict, setVerdict] = useState<{ missed: number; traps: number } | null>(null);
  const sold = (mem.sold as number) ?? 0;

  const toggle = (t: string) =>
    setOn((s) => {
      const n = new Set(s);
      if (n.has(t)) n.delete(t);
      else n.add(t);
      return n;
    });

  const finish = () => {
    setChecked(true);
    const missed = tasks.filter((x) => x.ok && !on.has(x.t));
    const traps = tasks.filter((x) => !x.ok && on.has(x.t));
    change({ hp: -6 });
    setVerdict({ missed: missed.length, traps: traps.length });
    if (!missed.length && !traps.length) {
      change({ perf: 8 });
      note("good", "마감 정리를 빠짐없이 꼼꼼하게 끝냈어요.");
    }
    if (missed.length) {
      change({ perf: -3 * missed.length });
      note("bad", `마감 때 '${missed[0].t}'를 빠뜨렸어요.`);
    }
    if (traps.length) {
      change({ perf: -5 * traps.length, stress: 4 });
      note("bad", `마감 때 '${traps[0].t}'를 했어요. ${traps[0].why}`);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Panel>
        <p className="leading-relaxed">
          오늘 점심에만 음료 {sold}잔이 나갔어요. 이제 내일을 위해 가게를 정리해요. <b>해야 할 일만</b> 골라서 누르고 마감을 끝내요.
        </p>
      </Panel>
      {verdict && (
        <Result tone={!verdict.missed && !verdict.traps ? "good" : verdict.missed + verdict.traps >= 3 ? "bad" : "info"} title={!verdict.missed && !verdict.traps ? "완벽한 마감!" : "빨간 칸을 확인해요"}>
          {verdict.missed ? `빠뜨린 일 ${verdict.missed}개` : ""}
          {verdict.missed && verdict.traps ? ", " : ""}
          {verdict.traps ? `하면 안 되는 일 ${verdict.traps}개` : ""}
          {!verdict.missed && !verdict.traps ? "해야 할 일만 정확히 골랐어요." : ""}
        </Result>
      )}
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
        <Btn tone="primary" onClick={finish} disabled={!on.size} className="self-end">
          마감 끝내기
        </Btn>
      ) : (
        <>
          <Btn tone="primary" onClick={done} className="self-end">
            불 끄고 문 잠그기
          </Btn>
        </>
      )}
    </div>
  );
}
