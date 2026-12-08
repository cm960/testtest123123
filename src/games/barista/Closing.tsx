import { useMemo, useState } from "react";
import { shuffle, type StageProps } from "../types";
import { Btn, Result } from "../ui";
import { Guide } from "./Guide";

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
  { t: "제빙기 얼음을 비우고 안쪽을 닦기", ok: true, why: "얼음통은 물때와 곰팡이가 생기기 쉬운 곳이에요." },
  { t: "시럽 펌프를 분리해 뜨거운 물로 씻기", ok: true, why: "설탕이 굳으면 펌프가 막히고 벌레가 꼬여요." },
  { t: "내일 쓸 원두·우유·컵 재고를 세어 부족한 것 적기", ok: true, why: "아침에 재료가 없으면 손님을 돌려보내야 해요." },
  { t: "에스프레소 머신 전원을 완전히 끄기", ok: false, why: "대부분의 카페는 머신 예열에 오래 걸려 끄지 않거나 절전만 해요. 점장 지시를 따라요." },
  { t: "바닥에 남은 물기는 자연히 마르게 두기", ok: false, why: "미끄러지기 쉽고 물때가 생겨요. 바로 닦아요." },
  { t: "남은 디저트를 유통기한 상관없이 내일 그대로 팔기", ok: false, why: "유통기한이 지난 음식을 팔면 손님이 아플 수 있어요." },
];
/** 하면 안 되는 일 3개 + 해야 할 일 6개를 그날그날 섞어 고른다 */
function todayTasks() {
  const good = shuffle(tasks.filter((x) => x.ok)).slice(0, 6);
  const bad = shuffle(tasks.filter((x) => !x.ok)).slice(0, 3);
  return shuffle([...good, ...bad]);
}

export default function Closing({ change, note, done, mem }: StageProps) {
  const list = useMemo(() => todayTasks(), []);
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
    const missed = list.filter((x) => x.ok && !on.has(x.t));
    const traps = list.filter((x) => !x.ok && on.has(x.t));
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
      <Guide
        goal={<>오늘 음료 {sold}잔을 판 가게를 내일 아침 바로 쓸 수 있게 정리하기. 아래 9칸 중 <b>해야 할 일만</b> 골라요. 3개는 하면 안 되는 일이에요.</>}
        now={checked ? "빨간 칸의 이유를 읽어 보고 '불 끄고 문 잠그기'" : `해야 할 일을 눌러 고르기 (지금 ${on.size}개) → 다 골랐으면 '마감 끝내기'`}
        tone={checked ? "good" : "info"}
      />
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
