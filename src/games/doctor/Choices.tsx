import { useEffect, useRef, useState } from "react";
import type { Note, StageProps } from "../types";
import { Btn, Panel } from "../ui";

type Choice = {
  action: string;
  consequence: string;
  perf: number;
  note: Note;
};

type Scene = {
  situation: string;
  choices: Choice[];
};

const clinic: Scene[] = [
  {
    situation: "진료가 끝날 무렵, 박봄 환자가 복도에서 검사 결과를 물어요.",
    choices: [
      {
        action: "빈 진료실로 안내해요.",
        consequence: "둘만 남자 박봄 환자가 결과를 언제 알 수 있는지 물어요.",
        perf: 8,
        note: { kind: "good", text: "진료실에서 따로 상담했어요." },
      },
      {
        action: "접수대를 먼저 찾아가요.",
        consequence: "접수 창구가 닫혀 박봄 환자가 기다린 뒤 진료실로 들어와요.",
        perf: -4,
        note: { kind: "bad", text: "상담까지 기다리게 했어요." },
      },
    ],
  },
  {
    situation: "검사 결과는 내일 오후에 나오고, 박봄 환자는 낮에 일해요.",
    choices: [
      {
        action: "결과가 나오는 때만 전해요.",
        consequence: "박봄 환자는 언제 전화해야 할지 몰라 다음 날 접수대에 다시 문의해요.",
        perf: -4,
        note: { kind: "bad", text: "결과를 들을 시간이 빠졌어요." },
      },
      {
        action: "연락 가능한 시간과 방법을 정해요.",
        consequence: "박봄 환자는 퇴근 뒤 전화로 결과를 듣기로 해요.",
        perf: 8,
        note: { kind: "good", text: "결과를 들을 시간을 정했어요." },
      },
    ],
  },
];

const handoff: Scene[] = [
  {
    situation: "교대 직전, 이다온 환자의 검사 결과가 아직 나오지 않았어요.",
    choices: [
      {
        action: "남은 검사와 확인 담당을 짚어요.",
        consequence: "야간 의사가 새 결과를 확인하기로 해요.",
        perf: 8,
        note: { kind: "good", text: "남은 검사와 담당자를 전했어요." },
      },
      {
        action: "낮 근무 기록을 그대로 넘겨요.",
        consequence: "야간 의사가 미확인 검사를 찾으려고 기록을 다시 펼쳐요.",
        perf: -4,
        note: { kind: "bad", text: "남은 검사를 따로 못 전했어요." },
      },
    ],
  },
  {
    situation: "이다온 환자의 상태를 밤 11시에 다시 확인하는 일정도 남아 있어요.",
    choices: [
      {
        action: "확인 시각만 짧게 전해요.",
        consequence: "야간 의사가 누구를 찾아갈지 다시 물어요.",
        perf: -4,
        note: { kind: "bad", text: "확인할 환자 이름이 빠졌어요." },
      },
      {
        action: "환자 이름과 확인 시각을 함께 전해요.",
        consequence: "야간 의사가 밤 11시 일정에 이다온 환자를 적어요.",
        perf: 8,
        note: { kind: "good", text: "환자와 확인 시각을 전했어요." },
      },
    ],
  },
];

function Choices({ scenes, speaker, emoji, change, note, done }: StageProps & {
  scenes: Scene[];
  speaker: string;
  emoji: string;
}) {
  const [decisions, setDecisions] = useState<Choice[]>([]);
  const consequence = useRef<HTMLParagraphElement>(null);
  const finished = useRef(false);
  const scene = scenes[decisions.length];
  const latest = decisions.at(-1);

  useEffect(() => {
    consequence.current?.focus();
  }, [decisions.length]);

  function choose(choice: Choice) {
    setDecisions((previous) => previous.length === decisions.length ? [...previous, choice] : previous);
  }

  function finish() {
    if (scene || finished.current) return;
    finished.current = true;
    const perf = decisions.reduce((total, decision) => total + decision.perf, 0);
    change({ hp: -3, perf, stress: perf < 0 ? 5 : perf < 8 ? 2 : 0 });
    decisions.forEach((decision) => note(decision.note.kind, decision.note.text));
    done();
  }

  return (
    <div className="grid gap-4">
      <Panel className="flex items-start gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#E9F4FF] text-2xl" aria-hidden="true">{emoji}</span>
        <div className="grid min-w-0 gap-2">
          <h3 className="font-bold">{speaker}</h3>
          {latest && (
            <p ref={consequence} tabIndex={-1} className="scroll-mt-28 leading-relaxed outline-none">{latest.consequence}</p>
          )}
          {scene && <p className={latest ? "border-t border-[#1B2559]/15 pt-2 leading-relaxed" : "leading-relaxed"}>{scene.situation}</p>}
        </div>
      </Panel>
      {scene ? (
        <div className="grid gap-2.5" role="group" aria-label="대응 선택">
          {scene.choices.map((choice) => (
            <Btn key={choice.action} type="button" className="text-left leading-snug" onClick={() => choose(choice)}>
              {choice.action}
            </Btn>
          ))}
        </div>
      ) : (
        <Btn type="button" tone="primary" className="justify-self-end" onClick={finish}>
          이 일 마치기
        </Btn>
      )}
    </div>
  );
}

export function ClinicChoices(props: StageProps) {
  return <Choices {...props} scenes={clinic} speaker="박봄 환자" emoji="🧑" />;
}

export function HandoffChoices(props: StageProps) {
  return <Choices {...props} scenes={handoff} speaker="야간 당직 의사" emoji="🩺" />;
}
