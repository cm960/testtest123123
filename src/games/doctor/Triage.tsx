import { useMemo, useState } from "react";
import { pick, shuffle, type StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";

const pool = [
  { id: "chest", emoji: "🧔", who: "50대 아저씨", text: "가슴이 쥐어짜듯 아프고 식은땀을 흘려요.", rank: 1, why: "심근경색일 수 있어요. 늦으면 생명이 위험해 가장 먼저 봐요." },
  { id: "baby", emoji: "👶", who: "돌 지난 아기", text: "열이 39.8도이고 축 처져서 잘 울지도 않아요.", rank: 2, why: "아기는 빨리 나빠져요. 높은 열에 축 처지면 서둘러요." },
  { id: "faint", emoji: "👷", who: "20대 작업자", text: "높은 곳에서 떨어진 뒤 불러도 눈을 잘 못 떠요.", rank: 1, why: "머리를 크게 다쳤을 수 있어요. 의식이 흐리면 가장 먼저 봐요." },
  { id: "arm", emoji: "🧒", who: "초등학생", text: "팔이 부러진 듯 휘었고 많이 아파해요. 손끝 색은 괜찮아요.", rank: 2, why: "뼈가 부러졌을 수 있어 통증을 줄이고 서둘러 치료해요." },
  { id: "cold", emoji: "👩", who: "30대 회사원", text: "사흘 전부터 콧물이 나고 목이 따가워요. 열은 없어요.", rank: 3, why: "숨쉬기가 편하고 열도 없어 기다릴 수 있어요." },
  { id: "shoulder", emoji: "👨‍🦳", who: "60대 아저씨", text: "두 달 전부터 어깨가 뻐근해요. 팔은 움직여요.", rank: 3, why: "오래된 통증이고 팔도 움직여서 기다릴 수 있어요." },
  { id: "cut", emoji: "🧑‍🎓", who: "고등학생", text: "칼에 손가락을 살짝 베였어요. 피는 멈췄어요.", rank: 3, why: "피가 멈춰서 기다려도 괜찮아요." },
  { id: "ankle", emoji: "🧑", who: "대학생", text: "어제 발목을 삐었는데 아직 부어 있어요.", rank: 3, why: "아프지만 위급하진 않아요. 기다렸다 엑스레이를 찍어요." },
];

const byRank = (rank: number) => pool.filter((x) => x.rank === rank);

export default function Triage({ change, note, done }: StageProps) {
  const patients = useMemo(() => [pick(byRank(1)), pick(byRank(2)), ...shuffle(byRank(3)).slice(0, 2)], []);
  const list = useMemo(() => shuffle(patients), [patients]);
  const [order, setOrder] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);

  const tap = (id: string) => {
    if (checked || order.includes(id)) return;
    setOrder([...order, id]);
  };

  const check = () => {
    setChecked(true);
    change({ hp: -4 });
    const first = order[0] === patients[0].id;
    const second = order[1] === patients[1].id;
    if (first && second) {
      change({ perf: 15, stress: -2 });
      note("good", "위급한 환자 두 명을 먼저 봤어요.");
    } else if (first) {
      change({ perf: 6, stress: 3 });
      note("bad", "두 번째로 급한 환자를 늦게 봤어요.");
    } else {
      change({ perf: -10, stress: 6 });
      note("bad", "가장 위급한 환자를 늦게 봤어요.");
    }
    note("hard", "응급실에서는 짧은 시간에 누가 더 위급한지 판단해야 했어요.");
  };

  const firstOk = order[0] === patients[0].id;
  const ok = firstOk && order[1] === patients[1].id;

  return (
    <div className="flex flex-col gap-4">
      <p className="font-bold">🚨 가장 위급한 환자부터 차례로 눌러요</p>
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
          <Result tone={ok ? "good" : firstOk ? "info" : "bad"} title={ok ? "정확한 순서!" : firstOk ? "첫 환자는 맞았어요" : "순서가 틀렸어요"} emoji="🏥">
            응급실은 온 순서가 아니라 위급한 순서로 봐요.
          </Result>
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
