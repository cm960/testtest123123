import { useEffect, useRef, useState, type FormEvent } from "react";
import { pick, type StageProps } from "../types";
import { Btn, Callout, Panel } from "../ui";

const measurementSeconds = 15;
const durationMs = measurementSeconds * 1000;
const perMinute = 60 / measurementSeconds;
const transferType = "application/x-doctor-stethoscope";
const patients = [
  { portrait: "🧑", beats: 16 },
  { portrait: "👩", beats: 18 },
  { portrait: "👨", beats: 20 },
  { portrait: "👩", beats: 22 },
];

type Phase = "place" | "ready" | "measure" | "record" | "review";

export function Stethoscope({ change, note, done }: StageProps) {
  const [patient] = useState(() => pick(patients));
  const [phase, setPhase] = useState<Phase>("place");
  const [selected, setSelected] = useState(false);
  const [clock, setClock] = useState({ seconds: measurementSeconds, pulse: false });
  const [count, setCount] = useState("");
  const submitted = useRef(false);
  const answer = Number(count);
  const valid = Number.isInteger(answer) && answer >= 1 && answer <= 60;
  const difference = Math.abs(answer - patient.beats);
  const correct = difference === 0;

  useEffect(() => {
    if (phase !== "measure") return;
    const beatInterval = durationMs / patient.beats;
    let previous = performance.now();
    let elapsed = 0;
    let shownSeconds = measurementSeconds;
    let pulseOn = false;

    function tick(now: number) {
      // Resume after a background tab or a stalled frame without skipping beats.
      const frameTime = Math.max(0, now - previous);
      previous = now;
      if (!document.hidden) elapsed += Math.min(frameTime, 100);
      if (elapsed >= durationMs) {
        setPhase("record");
        return;
      }

      const seconds = Math.ceil((durationMs - elapsed) / 1000);
      const sinceBeat = elapsed % beatInterval - beatInterval / 2;
      const pulse = sinceBeat >= 0 && sinceBeat < 220;
      if (seconds !== shownSeconds || pulse !== pulseOn) {
        shownSeconds = seconds;
        pulseOn = pulse;
        setClock({ seconds, pulse });
      }
      frame = requestAnimationFrame(tick);
    }

    let frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [patient.beats, phase]);

  function place() {
    if (phase !== "place") return;
    setSelected(false);
    setPhase("ready");
  }

  function startMeasurement() {
    setCount("");
    setClock({ seconds: measurementSeconds, pulse: false });
    setPhase("measure");
  }

  function record(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (phase === "record" && valid) setPhase("review");
  }

  function finish() {
    if (phase !== "review" || submitted.current) return;
    submitted.current = true;
    const perf = correct ? 16 : difference === 1 ? -3 : -6;
    change({ hp: -6, perf, stress: correct ? -2 : 4 });
    note(correct ? "good" : "bad", correct ? `심박수를 분당 ${answer * perMinute}회로 기록했어요.` : `심박수 기록이 분당 ${difference * perMinute}회 달랐어요.`);
    done();
  }

  if (phase === "review") {
    return (
      <div className="grid gap-4">
        <Callout title="심박수 기록" tone={correct ? "good" : "bad"}>
          <p>입력 {answer * perMinute}회/분 · 측정 {patient.beats * perMinute}회/분</p>
        </Callout>
        <Btn type="button" tone="primary" className="justify-self-end" onClick={finish}>측정 마치기</Btn>
      </div>
    );
  }

  if (phase === "record") {
    return (
      <form className="grid gap-4" onSubmit={record}>
        <Panel className="grid gap-3">
          <label className="font-display text-xl" htmlFor="doctor-beat-count">15초 동안 센 박동</label>
          <div className="flex items-center gap-2 tabular-nums">
            <input
              id="doctor-beat-count"
              type="text"
              inputMode="numeric"
              maxLength={2}
              autoFocus
              value={count}
              onChange={(event) => setCount(event.target.value.replace(/[^0-9]/g, ""))}
              className="w-20 rounded-xl border-2 border-[#1B2559] bg-white px-3 py-2 text-lg font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B2559]"
            />
            회
          </div>
          {valid && <p className="text-sm font-semibold">분당 심박수 {answer * perMinute}회</p>}
        </Panel>
        <div className="flex flex-wrap justify-end gap-3">
          <Btn type="button" onClick={startMeasurement}>다시 측정</Btn>
          <Btn type="submit" tone="primary" disabled={!valid}>기록하기</Btn>
        </div>
      </form>
    );
  }

  const placing = phase === "place";
  const measuring = phase === "measure";

  return (
    <div className="grid gap-4">
      <Panel className="grid gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 className="font-display text-xl">청진기</h3>
          {!placing && <span className="text-sm font-bold tabular-nums">남은 시간 {clock.seconds}초</span>}
        </div>
        <p className="text-sm text-[#465585]">
          {placing ? "청진기를 가슴의 표시로 끌거나, 청진기와 표시를 차례로 누르세요." : "박동이 보일 때마다 세기 버튼을 누르세요."}
        </p>

        <div className="grid grid-cols-2 items-center gap-2 rounded-2xl border-2 border-[#1B2559] bg-[#E9F4FF] p-2 sm:gap-4 sm:p-4">
          {placing ? (
            <Btn
              type="button"
              draggable
              aria-label="청진기 집기"
              aria-pressed={selected}
              tone={selected ? "on" : "plain"}
              className="mx-auto cursor-grab select-none text-3xl active:cursor-grabbing"
              onClick={() => setSelected(!selected)}
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData(transferType, "stethoscope");
                setSelected(true);
              }}
            >
              <span aria-hidden="true">🩺</span>
            </Btn>
          ) : (
            <div className="grid h-24 place-items-center rounded-xl border-2 border-[#1B2559] bg-[#1B2559]">
              <span
                aria-hidden="true"
                data-beat={clock.pulse ? "on" : "off"}
                className={`grid size-12 place-content-center rounded-full border text-2xl transition-[transform,background-color] duration-100 ${clock.pulse ? "scale-125 border-white bg-[#FFE9E5]" : "border-[#8092BC] bg-[#283866] opacity-75"}`}
              >
                ❤️
              </span>
              <span className="sr-only" aria-live="assertive">{clock.pulse ? "박동" : ""}</span>
            </div>
          )}
          <div className="relative mx-auto grid w-full max-w-36 justify-items-center pt-1">
            <span aria-hidden="true" className="relative z-10 text-4xl leading-none">{patient.portrait}</span>
            <div aria-hidden="true" className="-mt-1 h-20 w-full rounded-t-[40%] rounded-b-2xl border-2 border-[#1B2559] bg-[#E3F7EC]" />
            {placing ? (
              <button
                type="button"
                aria-label="가슴에 청진기 대기"
                onClick={() => { if (selected) place(); }}
                onDragOver={(event) => { if (event.dataTransfer.types.includes(transferType)) event.preventDefault(); }}
                onDrop={(event) => {
                  if (event.dataTransfer.getData(transferType) !== "stethoscope") return;
                  event.preventDefault();
                  place();
                }}
                className={`absolute bottom-3 left-1/2 grid size-12 place-content-center rounded-full border-2 border-dashed border-[#1B2559] outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#1B2559] ${selected ? "bg-[#B5CCFF]" : "bg-white"}`}
              >
                <span aria-hidden="true" className="size-3 rounded-full border-2 border-[#1B2559]" />
              </button>
            ) : (
              <span aria-hidden="true" className="absolute bottom-3 left-1/2 grid size-12 place-content-center rounded-full border-2 border-[#1B2559] bg-white text-2xl">🩺</span>
            )}
          </div>

        </div>
      </Panel>

      {!placing && (
        <Btn
          type="button"
          tone="primary"
          autoFocus={!measuring}
          className="justify-self-end tabular-nums"
          onClick={measuring ? () => setCount((current) => String(Math.min(60, Number(current) + 1))) : startMeasurement}
        >
          {measuring ? `박동 세기 · ${answer}회` : "측정 시작"}
        </Btn>
      )}
    </div>
  );
}
