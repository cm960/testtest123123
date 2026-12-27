import { useState } from "react";
import type { StageProps } from "../types";
import { Btn, Callout, Panel } from "../ui";
import { kinds, seaDay, species, type Catch } from "./model";

export function ReturnToShore({ change, note, done }: StageProps) {
  const [choice, setChoice] = useState<"now" | "late" | null>(null);
  return (
    <Panel className="sea-work space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#D6EFE9] px-4 py-3">
        <h3 className="font-bold">동료와 약속한 귀환 시각</h3><strong className="text-2xl tabular-nums">12:00</strong>
      </div>
      <p className="leading-relaxed">지금 돌아가면 11:58에 도착해요. 가까운 바위를 더 살피면 12:08이에요.</p>
      {choice === null ? (
        <div className="flex flex-wrap gap-3">
          <Btn type="button" onClick={() => setChoice("now")}>동료와 지금 돌아가기</Btn>
          <Btn type="button" onClick={() => setChoice("late")}>바위를 더 살피고 돌아가기</Btn>
        </div>
      ) : (
        <>
          <div role="status"><Callout tone={choice === "now" ? "good" : "bad"} title={choice === "now" ? "11:58 해안 도착" : "12:08 해안 도착"}>
            {choice === "now" ? "약속한 시각 전에 돌아왔어요." : "8분 늦어 동료가 해안에서 기다렸어요."}
          </Callout></div>
          <Btn type="button" tone="primary" onClick={() => {
            const onTime = choice === "now";
            change(onTime ? { perf: 8, hp: -3 } : { perf: -8, hp: -9, stress: 8 });
            note(onTime ? "good" : "bad", onTime ? "동료와 약속한 시각을 지켜 해안으로 돌아왔어요." : "바위를 한 번 더 보고 돌아오느라 약속 시간을 놓쳤어요.");
            if (!onTime) note("hard", "조금 더 잡고 싶어도 시간을 지켜야 해요.");
            done();
          }}>귀환 마치기</Btn>
        </>
      )}
    </Panel>
  );
}

export function SortCatch({ change, note, done, mem }: StageProps) {
  const bag = seaDay(mem).bag;
  const [sorted, setSorted] = useState<Catch[]>([]);
  const [selected, setSelected] = useState<Catch | null>(null);
  const [washed, setWashed] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [message, setMessage] = useState("");
  const remaining = bag.filter((item) => !sorted.includes(item));
  const putIn = (bin: Catch) => {
    if (!selected) return;
    if (selected !== bin) {
      setWrong(true);
      setMessage(`${species[selected].label}은 같은 이름이 붙은 바구니에 담아 주세요.`);
      return;
    }
    setSorted((s) => [...s, selected]);
    setSelected(null);
    setMessage(`${species[bin].label}을 분류했어요.`);
  };
  return (
    <Panel className="sea-work space-y-4">
      <h3 className="text-lg font-bold">분류 작업대</h3>
      {bag.length ? (
        <>
          {remaining.length > 0 && <>
            <p>망사리에서 하나를 고르고 같은 이름의 바구니에 담아요.</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="망사리 속 해산물">
              {remaining.map((item) => <Btn key={item} type="button" tone={selected === item ? "on" : "plain"} aria-pressed={selected === item} onClick={() => { setSelected(item); setMessage(""); }}>{species[item].label} 고르기</Btn>)}
            </div>
          </>}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" role="group" aria-label="분류 바구니">
            {kinds.map((item) => <button className="sea-basket" key={item} type="button" disabled={!selected} onClick={() => putIn(item)}>
              <span>{species[item].label} 바구니</span><strong>{sorted.includes(item) ? "1" : "0"}개</strong>
            </button>)}
          </div>
          <p role="status" className="text-sm font-semibold">{message}</p>
          {remaining.length === 0 && !washed && <Btn type="button" onClick={() => { setWashed(true); setMessage("해산물의 모래와 이물질을 씻어냈어요."); }}>해산물 씻기</Btn>}
        </>
      ) : <p>망사리가 비어 있어요. 오늘은 분류할 해산물이 없어요.</p>}
      {(!bag.length || washed) && <Btn type="button" tone="primary" onClick={() => {
        if (bag.length) {
          change({ perf: wrong ? 2 : 6, hp: -2 });
          note(wrong ? "bad" : "good", wrong ? "다른 종류의 바구니에 담으려다 다시 분류했어요." : "해산물을 종류별로 나누고 깨끗하게 씻었어요.");
        }
        done();
      }}>분류 작업 마치기</Btn>}
    </Panel>
  );
}

export function CloseShift({ change, note, done, mem }: StageProps) {
  const day = seaDay(mem);
  const [sale, setSale] = useState<"sell" | "store" | null>(null);
  const [clean, setClean] = useState(false);
  const [putAway, setPutAway] = useState(false);
  return (
    <Panel className="sea-work space-y-4">
      <h3 className="text-lg font-bold">해안 작업대</h3>
      {day.bag.length ? <>
        <p>오늘의 해산물 {day.bag.length}개: {day.bag.map((item) => species[item].label).join(", ")}</p>
        {!sale ? (
          <div className="flex flex-wrap gap-3">
            <Btn type="button" onClick={() => setSale("sell")}>판매처에 넘기기</Btn>
            <Btn type="button" onClick={() => setSale("store")}>보관함에 넣기</Btn>
          </div>
        ) : <div role="status"><Callout tone="good">{sale === "sell" ? "게임 속 판매처에 해산물을 넘겼어요." : "해산물을 보관함에 넣었어요."}</Callout></div>}
      </> : <p>{day.postponed ? "오늘 물질은 미뤘어요. 판매할 해산물은 없지만 준비한 장비는 정리해요." : "판매하거나 보관할 해산물이 없어요. 장비를 정리해요."}</p>}
      <ol className="space-y-2">
        <li><Btn type="button" className="w-full text-left" disabled={clean} onClick={() => setClean(true)}>{clean ? "장비를 씻었어요" : "장비 씻기"}</Btn></li>
        <li><Btn type="button" className="w-full text-left" disabled={!clean || putAway} onClick={() => setPutAway(true)}>{putAway ? "장비를 건조대에 걸었어요" : "장비를 건조대에 걸기"}</Btn></li>
      </ol>
      <Btn type="button" tone="primary" disabled={!putAway || (day.bag.length > 0 && !sale)} onClick={() => {
        change({ perf: 7, stress: -5 });
        if (sale) note("good", sale === "sell" ? "손질한 해산물을 판매처에 넘겼어요." : "손질한 해산물을 보관함에 넣었어요.");
        note("good", "장비를 세척하고 건조대에 정리했어요.");
        done();
      }}>장비 정리 마치기</Btn>
    </Panel>
  );
}
