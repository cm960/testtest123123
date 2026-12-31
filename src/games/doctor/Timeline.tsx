import { useRef, useState, type DragEvent } from "react";
import { pick, shuffle, type StageProps } from "../types";
import { Btn, Panel } from "../ui";

const visits = [
  {
    patient: "🧑",
    story: "발목이 저녁부터 부었어요. 아침에 계단에서 발을 헛디딘 뒤 걸을 때 아팠고, 점심에는 발목 바깥이 빨개졌어요.",
    entries: ["계단에서 헛디딤", "걸을 때 통증", "발목 바깥이 빨개짐", "발목이 부음"],
  },
  {
    patient: "👩",
    story: "오후엔 목소리까지 쉬었어요. 아침에 목이 따끔거렸고, 오전 회의에서 말을 오래 하니 더 아팠다가 점심에 잠깐 괜찮아졌어요.",
    entries: ["목이 따끔거림", "말할 때 통증 심해짐", "목 통증이 잠시 줄어듦", "목소리가 쉼"],
  },
  {
    patient: "👨",
    story: "오늘 아침부터 손목을 굽히면 아파요. 어제 짐을 들다 손목이 꺾였고, 저녁에는 뻐근하다가 밤에 조금 부었어요.",
    entries: ["짐을 들다 손목이 꺾임", "손목이 뻐근함", "손목이 부음", "손목을 굽히면 통증"],
  },
];

const transferType = "application/x-doctor-timeline";

export function Timeline({ change, note, done }: StageProps) {
  const [visit] = useState(() => {
    const visit = pick(visits);
    const cards = shuffle(visit.entries.map((label, id) => ({ label, id })));
    return { ...visit, cards };
  });
  const [slots, setSlots] = useState<(number | null)[]>(() => visit.entries.map(() => null));
  const [picked, setPicked] = useState<number | null>(null);
  const submitted = useRef(false);
  const remaining = visit.cards.filter(({ id }) => !slots.includes(id));
  const pickedInTimeline = picked !== null && slots.includes(picked);

  function moveCard(id: number, target: number | null) {
    setSlots((current) => {
      const next = [...current];
      const source = current.indexOf(id);
      if (source !== -1) next[source] = target === null ? null : current[target];
      if (target !== null) next[target] = id;
      return next;
    });
    setPicked(null);
  }

  function chooseSlot(index: number) {
    const id = slots[index];
    if (picked === null) setPicked(id);
    else if (id === picked) setPicked(null);
    else moveCard(picked, index);
  }

  function startDrag(event: DragEvent, id: number) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData(transferType, String(id));
    setPicked(id);
  }

  function allowDrop(event: DragEvent) {
    if (!event.dataTransfer.types.includes(transferType)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }

  function dropCard(event: DragEvent, target: number | null) {
    event.preventDefault();
    const draggedId = event.dataTransfer.getData(transferType);
    const card = visit.cards.find(({ id }) => String(id) === draggedId);
    if (card) moveCard(card.id, target);
  }

  function finish() {
    if (submitted.current || slots.includes(null)) return;
    submitted.current = true;
    const correct = slots.filter((id, index) => id === index).length;
    const complete = correct === slots.length;
    change({ hp: -6, perf: complete ? 16 : correct >= 2 ? -3 : -6, stress: complete ? -2 : 4 });
    if (complete) note("good", "증상이 시작된 순서를 기록했어요.");
    else note("bad", "증상이 시작된 순서가 달랐어요.");
    done();
  }

  return (
    <div className="grid gap-4">
      <Panel className="flex items-start gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#E9F4FF] text-2xl" aria-hidden>{visit.patient}</span>
        <div className="grid gap-1">
          <h3 className="font-bold">환자 이야기</h3>
          <blockquote className="text-sm leading-relaxed sm:text-base">{visit.story}</blockquote>
        </div>
      </Panel>
      <p className="text-sm font-semibold">카드를 끌거나, 카드를 고른 뒤 시간표 칸을 눌러요.</p>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Panel className="grid gap-2">
          <h3 className="font-bold">메모 카드</h3>
          <div
            className="grid min-h-30 grid-cols-2 content-start gap-2 rounded-2xl bg-[#E9F4FF] p-2 sm:min-h-58 sm:grid-cols-1"
            onDragOver={allowDrop}
            onDrop={(event) => dropCard(event, null)}
          >
            {remaining.map(({ id, label }) => (
              <Btn
                key={id}
                type="button"
                tone={picked === id ? "on" : "plain"}
                className="min-h-12 cursor-grab px-2 py-2 text-left text-sm active:cursor-grabbing sm:px-3"
                draggable
                aria-pressed={picked === id}
                onDragStart={(event) => startDrag(event, id)}
                onDragEnd={() => setPicked(null)}
                onClick={() => setPicked(picked === id ? null : id)}
              >
                {label}
              </Btn>
            ))}
          </div>
          <button
            type="button"
            className="min-h-11 justify-self-start rounded-lg px-2 text-sm font-bold underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] disabled:opacity-40"
            disabled={!pickedInTimeline}
            onClick={() => { if (picked !== null) moveCard(picked, null); }}
          >
            메모 카드로 돌려놓기
          </button>
        </Panel>
        <Panel className="grid gap-2">
          <h3 className="font-bold">증상 시간표</h3>
          <ol className="grid gap-2">
            {slots.map((id, index) => {
              const label = id === null ? "빈칸" : visit.entries[id];
              const selected = id !== null && picked === id;
              return (
                <li key={index}>
                  <button
                    type="button"
                    aria-label={`${index + 1}번째, ${label}`}
                    aria-pressed={id === null ? undefined : selected}
                    draggable={id !== null}
                    onDragStart={(event) => { if (id !== null) startDrag(event, id); }}
                    onDragEnd={() => setPicked(null)}
                    onDragOver={allowDrop}
                    onDrop={(event) => dropCard(event, index)}
                    onClick={() => chooseSlot(index)}
                    className={`flex min-h-12 w-full items-center gap-2 rounded-xl border-2 px-2 py-1.5 text-left text-sm focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] sm:px-3 ${
                      selected ? "border-[#1B2559] bg-[#1B2559] text-white"
                        : id === null ? "border-dashed border-[#1B2559]/50 bg-[#F7FAFE]"
                        : "border-[#1B2559] bg-[#E9F4FF]"
                    }`}
                  >
                    <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-[#3A7BFF] font-bold text-white">{index + 1}</span>
                    <span>{label}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </Panel>
      </div>
      <Btn type="button" tone="primary" className="justify-self-end" disabled={remaining.length > 0} onClick={finish}>
        기록 확정
      </Btn>
    </div>
  );
}
