import { useMemo, useState } from "react";
import { shuffle, type StageProps } from "../types";
import { Btn, Callout, Panel } from "../ui";

const patients = [
  { id: "chest", emoji: "🧔", who: "50대 아저씨", text: "가슴이 쥐어짜듯 아프고 식은땀을 흘려요.", rank: 1, why: "심장 혈관이 막히는 병(심근경색)일 수 있어요. 늦으면 생명이 위험해서 가장 먼저 봐요." },
  { id: "baby", emoji: "👶", who: "돌 지난 아기", text: "열이 39.8도이고 축 처져서 잘 울지도 않아요.", rank: 2, why: "아기는 어른보다 빨리 나빠질 수 있어요. 높은 열에 기운까지 없으면 서둘러 봐야 해요." },
  { id: "cut", emoji: "🧑‍🎓", who: "고등학생", text: "칼에 손가락을 살짝 베였어요. 피는 멈췄어요.", rank: 3, why: "피가 멈춰서 조금 기다려도 괜찮아요. 순서가 되면 소독하고 상처를 살펴요." },
  { id: "ankle", emoji: "🧑", who: "대학생", text: "어제 발목을 삐었는데 아직 부어 있어요.", rank: 3, why: "아프지만 위급하진 않아요. 얼음찜질을 하며 기다리다 엑스레이로 뼈를 확인해요." },
];

export default function Triage({ change, note, done }: StageProps) {
  const list = useMemo(() => shuffle(patients), []);
  const [order, setOrder] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);

  const tap = (id: string) => {
    if (checked || order.includes(id)) return;
    setOrder([...order, id]);
  };

  const check = () => {
    setChecked(true);
    change({ hp: -4 });
    const first = order[0] === "chest";
    const second = order[1] === "baby";
    if (first && second) {
      change({ perf: 15, stress: -2 });
      note("good", "응급실에서 가슴 통증 환자와 축 처진 아기를 먼저 봐서 위급한 환자를 지켰어요.");
    } else if (first) {
      change({ perf: 6, stress: 3 });
      note("bad", "응급실에서 고열로 축 처진 아기를 늦게 봤어요.");
    } else {
      change({ perf: -10, stress: 6 });
      note("bad", "응급실에서 가슴 통증 환자를 먼저 보지 않아 위험할 뻔했어요.");
    }
    note("hard", "응급실에서는 짧은 시간에 누가 더 위급한지 판단해야 했어요.");
  };

  const ok = order[0] === "chest" && order[1] === "baby";

  return (
    <div className="flex flex-col gap-4">
      <Panel>
        <p className="leading-relaxed">
          응급실 대기실에 환자 네 명이 있어요. <b>먼저 볼 환자부터</b> 차례로 눌러 진료 순서를 정해요.
        </p>
      </Panel>
      <div className="grid gap-3 sm:grid-cols-2">
        {list.map((x) => {
          const n = order.indexOf(x.id);
          return (
            <button
              key={x.id}
              onClick={() => tap(x.id)}
              disabled={checked}
              aria-label={`${x.who}: ${x.text}${n >= 0 ? ` (${n + 1}번째)` : ""}`}
              className={`relative flex gap-3 rounded-2xl border-2 bg-white p-4 text-left shadow-[3px_3px_0_#1B2559] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${n >= 0 ? "border-[#3A7BFF] ring-4 ring-[#3A7BFF]/30" : "border-[#1B2559]"}`}
            >
              <span className="text-4xl" aria-hidden>{x.emoji}</span>
              <span className="min-w-0 pr-8">
                <span className="block font-bold">{x.who}</span>
                <span className="block leading-relaxed">{x.text}</span>
              </span>
              {n >= 0 && (
                <span className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#1B2559] bg-[#3A7BFF] font-bold text-white" aria-hidden>
                  {n + 1}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {!checked ? (
        <div className="flex flex-wrap justify-end gap-3">
          <Btn onClick={() => setOrder([])} disabled={!order.length}>
            다시 정하기
          </Btn>
          <Btn tone="primary" onClick={check} disabled={order.length < 4}>
            이 순서로 진료하기
          </Btn>
        </div>
      ) : (
        <>
          <Callout tone={ok ? "good" : "bad"} title={ok ? "위급한 환자부터 잘 골랐어요" : "순서가 아쉬워요"}>
            응급실은 먼저 온 순서가 아니라 더 위급한 환자부터 봐요. 이걸 '중증도 분류'라고 해요.
          </Callout>
          <Panel>
            <p className="font-bold">이렇게 보는 게 좋아요</p>
            <ol className="mt-2 space-y-2">
              {[...patients].sort((a, b) => a.rank - b.rank).map((x, k) => (
                <li key={x.id} className="flex gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[#1B2559] bg-[#FFF6D6] text-sm font-bold">{x.rank < 3 ? k + 1 : "3·4"}</span>
                  <span className="leading-relaxed">
                    <b>{x.who}</b>: {x.why}
                  </span>
                </li>
              ))}
            </ol>
          </Panel>
          <Btn tone="primary" onClick={done} className="self-end">
            응급실 지원 마치기
          </Btn>
        </>
      )}
    </div>
  );
}
