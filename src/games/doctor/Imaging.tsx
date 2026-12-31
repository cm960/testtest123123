import { useRef, useState } from "react";
import { pick, shuffle, type StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";

const positions = ["왼쪽", "가운데", "오른쪽"] as const;
const sizes = ["작은", "중간 크기", "큰"] as const;
const shades = ["옅은", "중간 밝기", "밝은"] as const;
const changeKinds = ["position", "size", "shade"] as const;
const areas = Array.from({ length: 9 }, (_, i) => i);
const markLabels = { "✓": "찾은 변화", "○": "놓친 변화", "×": "잘못 표시함", "": "변화 없음" };

type Spot = {
  position: (typeof positions)[number];
  size: (typeof sizes)[number];
  shade: (typeof shades)[number];
};

function another<T>(choices: readonly T[], value: T) {
  return pick(choices.filter((choice) => choice !== value));
}

function makeRound() {
  const changed = shuffle(areas).slice(0, changeKinds.length);
  const before = areas.map<Spot>(() => ({
    position: pick([...positions]),
    size: pick([...sizes]),
    shade: pick([...shades]),
  }));
  const after = before.map((spot, index) => {
    switch (changeKinds[changed.indexOf(index)]) {
      case "position": return { ...spot, position: another(positions, spot.position) };
      case "size": return { ...spot, size: another(sizes, spot.size) };
      case "shade": return { ...spot, shade: another(shades, spot.shade) };
      default: return spot;
    }
  });
  return { before, after, changed };
}

function describe(spot: Spot) {
  return `${spot.position}, ${spot.size} 점, ${spot.shade} 표시`;
}

function Scan({ image, reveal }: { image: Spot[]; reveal?: number }) {
  return (
    <div
      aria-hidden
      data-scan={reveal === undefined ? "before" : "after"}
      className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 bg-[radial-gradient(ellipse_at_center,#304661,#131F35_75%)]"
      style={reveal === undefined ? undefined : { clipPath: `inset(0 ${100 - reveal}% 0 0)` }}
    >
      <div className="absolute inset-x-[12%] inset-y-[7%] rounded-[42%_42%_35%_35%] border-2 border-[#ADC9E6]/35 bg-[#A8C2DC]/10 shadow-[inset_0_0_22px_#ADC9E638]" />
      <div className="absolute inset-y-[9%] left-[46%] w-[8%] rounded-full bg-[repeating-linear-gradient(#CCE1F0AA_0%_4%,#A1BECE44_4%_8%)] opacity-50" />
      <div className="absolute inset-y-[16%] left-[19%] w-[24%] rounded-[45%_35%_40%_35%] border-2 border-[#ADC9E6]/20 bg-[#101B2F]/50" />
      <div className="absolute inset-y-[16%] right-[19%] w-[24%] rounded-[35%_45%_35%_40%] border-2 border-[#ADC9E6]/20 bg-[#101B2F]/50" />
      {image.map((spot, index) => (
        <div key={index} className="relative" data-scan-spot={index} data-spot={describe(spot)}>
          <div
            className="absolute top-1/2 aspect-[4/3] -translate-1/2 rounded-[55%_45%_51%_49%] bg-[radial-gradient(ellipse_at_center,#E0FAFF_15%,#A4D8F4_50%,#A4D8F400_77%)]"
            style={{
              left: `${[31, 50, 69][positions.indexOf(spot.position)]}%`,
              width: `${[22, 34, 46][sizes.indexOf(spot.size)]}%`,
              opacity: [0.28, 0.58, 0.9][shades.indexOf(spot.shade)],
            }}
          />
        </div>
      ))}
    </div>
  );
}

export function Imaging({ change, note, done }: StageProps) {
  const [round] = useState(makeRound);
  const [reveal, setReveal] = useState(100);
  const [marked, setMarked] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);
  const submitted = useRef(false);
  const target = round.changed.length;
  const correct = marked.filter((index) => round.changed.includes(index)).length;

  function toggle(index: number) {
    if (submitted.current) return;
    setMarked((current) => {
      if (current.includes(index)) return current.filter((item) => item !== index);
      return current.length < target ? [...current, index] : current;
    });
  }

  function submit() {
    if (submitted.current || marked.length !== target) return;
    submitted.current = true;
    setFinished(true);
    setReveal(100);
    change({ hp: -3, stress: target - correct, perf: correct === target ? 16 : -2 * (target - correct) });
    if (correct === target) note("good", "검사 영상의 변화 세 곳을 찾았어요.");
    else note("bad", `영상에서 달라진 ${target - correct}곳을 놓쳤어요.`);
  }

  return (
    <div className="flex flex-col gap-4">
      {finished ? (
        <Result tone={correct === target ? "good" : "bad"} emoji="🔎" title={`변화 ${target}곳 중 ${correct}곳을 찾았어요`} />
      ) : (
        <p className="font-semibold">비교선을 움직여 달라진 {target}곳을 표시해요.</p>
      )}
      <Panel className="space-y-3">
        <div className="mx-auto max-w-[28rem]">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border-2 border-[#1B2559]">
            <Scan image={round.before} />
            <Scan image={round.after} reveal={reveal} />
            {reveal > 0 && reveal < 100 && (
              <div aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-[#FBD279]" style={{ left: `${reveal}%` }} />
            )}
            <div className="absolute inset-0 grid grid-cols-3 grid-rows-3" role="group" aria-label="검사 영상">
              {areas.map((index) => {
                const selected = marked.includes(index);
                const different = round.changed.includes(index);
                let resultMark: keyof typeof markLabels = selected ? "×" : "";
                if (different) resultMark = selected ? "✓" : "○";
                const mark = finished ? resultMark : selected ? "•" : "";
                let markStyle = "bg-[#FBD279] text-[#1B2559]";
                if (finished) markStyle = different ? "bg-[#B8F5CF] text-[#124A32]" : "bg-[#FFD5D1] text-[#801D19]";
                const label = `${index + 1}번 칸`;
                const before = describe(round.before[index]);
                const after = describe(round.after[index]);
                const description = reveal === 0 ? before : reveal === 100 ? after : `이전 영상 ${before}, 현재 영상 ${after}`;
                const shared = {
                  className: `relative m-0.5 rounded-lg border text-left text-xs ${mark ? "border-white/80" : "border-white/25"}`,
                  children: (
                    <>
                      <span aria-hidden className="absolute left-1 top-0.5 font-semibold tabular-nums text-white/90">{index + 1}</span>
                      {mark && <span aria-hidden className={`absolute bottom-1 right-1 grid size-5 place-items-center rounded-full text-sm font-bold ${markStyle}`}>{mark}</span>}
                    </>
                  ),
                };

                return finished ? (
                  <div
                    key={index}
                    {...shared}
                    role="img"
                    aria-label={`${label}, ${markLabels[resultMark]}`}
                  />
                ) : (
                  <button
                    key={index}
                    {...shared}
                    type="button"
                    data-imaging-area={index}
                    aria-label={label}
                    aria-description={description}
                    aria-pressed={selected}
                    disabled={!selected && marked.length === target}
                    className={`${shared.className} enabled:cursor-pointer enabled:hover:border-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white`}
                    onClick={() => toggle(index)}
                  />
                );
              })}
            </div>
          </div>
          <div className="mt-3 grid grid-cols-[auto_1fr_auto] items-center gap-2">
            <Btn type="button" tone={reveal === 0 ? "on" : "plain"} aria-pressed={reveal === 0} className="px-2! py-2! text-xs sm:text-sm" onClick={() => setReveal(0)}>이전 영상</Btn>
            <input
              type="range"
              min={0}
              max={100}
              value={reveal}
              aria-label="영상 비교선"
              aria-valuetext={reveal === 0 ? "이전 영상" : reveal === 100 ? "현재 영상" : `현재 영상 ${reveal}%`}
              className="h-10 w-full min-w-0 cursor-ew-resize accent-[#3A7BFF]"
              onChange={(event) => setReveal(event.currentTarget.valueAsNumber)}
            />
            <Btn type="button" tone={reveal === 100 ? "on" : "plain"} aria-pressed={reveal === 100} className="px-2! py-2! text-xs sm:text-sm" onClick={() => setReveal(100)}>현재 영상</Btn>
          </div>
        </div>
      </Panel>
      {finished ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {correct !== target && <p className="text-sm font-semibold">✓ 찾은 변화 · ○ 놓친 변화 · × 잘못 표시함</p>}
          <Btn type="button" tone="primary" className="ml-auto" onClick={done}>다음 근무로</Btn>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p role="status" className="text-sm font-bold tabular-nums">{marked.length}/{target}곳 표시</p>
          <Btn type="button" tone="primary" disabled={marked.length !== target} onClick={submit}>영상 기록 제출</Btn>
        </div>
      )}
    </div>
  );
}
