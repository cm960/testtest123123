import { useState } from "react";
import type { StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";
import { readCase, type EvidenceId } from "./case";

type Question = {
  prompt: string;
  answer: string;
  priority?: string;
  evidence?: EvidenceId;
};

const questions: Question[] = [
  {
    prompt: "물이 떨어진 걸 처음 본 때는 언제였나요?",
    answer: "화요일 오전 10시 40분쯤이었어요. 위층에서 배관을 고치는 소리가 나고 얼마 지나지 않아서요.",
    priority: "처음 물을 본 시각",
    evidence: "timeline",
  },
  {
    prompt: "선반을 바꾸는 데 얼마가 든다고 하나요?",
    answer: "교체 견적은 140만 원이에요. 새 선반을 주문하거나 돈을 내지는 않았어요.",
    evidence: "estimate",
  },
  {
    prompt: "이미 지불한 비용은 어떤 자료에 남아 있나요?",
    answer: "천장을 건조하고 복구하는 데 280만 원을 냈어요. 결제 영수증을 가져왔어요.",
    priority: "이미 낸 복구비",
    evidence: "receipt",
  },
  {
    prompt: "위층 공사업체가 전부 책임져야 한다는 말씀이죠?",
    answer: "저는 그렇게 생각하지만, 물이 정확히 어디서 샜는지는 직접 보지 못했어요.",
  },
  {
    prompt: "이번 일에서 가장 원하는 해결은 무엇인가요?",
    answer: "공방을 빨리 다시 열고, 이미 낸 복구비를 받고 싶어요. 합의할 수 있다면 오래 다투고 싶지 않아요.",
    priority: "의뢰인이 원하는 해결",
  },
  {
    prompt: "공방에서는 주로 어떤 물건을 만드나요?",
    answer: "도자기 그릇을 만듭니다. 물이 떨어진 뒤로는 작업대를 옮겨 뒀어요.",
  },
];
const questionLimit = 3;

export default function Consultation({ mem, change, note, done }: StageProps) {
  const [asked, setAsked] = useState<Question[]>([]);
  const [finished, setFinished] = useState(false);
  const latest = asked.at(-1);
  const confirmed = asked.flatMap((question) => question.priority ? [question.priority] : []);
  const missing = questions.flatMap((question) => question.priority && !asked.includes(question) ? [question.priority] : []);
  const priorities = confirmed.length;

  function ask(question: Question) {
    setAsked([...asked, question]);
    change({ hp: -1 });
  }

  function conclude() {
    const file = readCase(mem);
    const documents = asked.flatMap((question) => question.evidence ? [question.evidence] : []);
    mem.lawyer = { ...file, evidence: [...new Set([...file.evidence, ...documents])] };
    change({ perf: [-5, 3, 8, 14][priorities], stress: priorities < 2 ? 6 : 2 });
    note("hard", "진술에서 사실과 추측을 가려야 했어요.");
    if (confirmed.length) note("good", `핵심 상담 항목 ${priorities}개를 확인했어요.`);
    if (missing.length) note("bad", `핵심 질문 ${missing.length}개를 놓쳤어요.`);
    setFinished(true);
  }

  if (finished) {
    return (
      <div className="flex flex-col gap-4">
        <Result tone={priorities === 3 ? "good" : priorities ? "info" : "bad"} title={`상담 항목 ${priorities} / ${questionLimit}개 확인`} emoji="💬">
          {missing.length > 0 && <span>더 물어볼 것 · {missing.join(", ")}</span>}
        </Result>
        <Btn tone="primary" onClick={done} className="self-end">상담 마치기</Btn>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Panel>
        <div className="flex items-start gap-3">
          <span className="text-4xl" aria-hidden>🧑‍🎨</span>
          <div>
            <h3 className="font-display text-xl">의뢰인 · 한서윤</h3>
            <p className="mt-1 leading-relaxed">“위층에서 공사한 날 공방 천장에 물이 샜어요. 복구비를 돌려받고 싶어요.”</p>
          </div>
        </div>
      </Panel>

      <div aria-live="polite">
        {latest && (
          <div className="flex flex-col gap-2">
            <p className="self-end rounded-2xl rounded-br-sm bg-[#1B2559] px-3 py-2 text-white">{latest.prompt}</p>
            <p className="self-start rounded-2xl rounded-bl-sm border-2 border-[#1B2559] bg-white px-3 py-2">
              {latest.answer}
            </p>
          </div>
        )}
      </div>

      <Panel>
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold">먼저 물어볼 질문</h3>
          <span className="font-display tabular-nums">{asked.length} / {questionLimit}</span>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {questions.map((question) => (
            <Btn
              key={question.prompt}
              onClick={() => ask(question)}
              disabled={asked.includes(question) || asked.length === questionLimit}
              className="text-left"
            >
              {asked.includes(question) && <span aria-hidden>✓ </span>}
              {question.prompt}
            </Btn>
          ))}
        </div>
      </Panel>
      <Btn tone="primary" onClick={conclude} disabled={asked.length !== questionLimit} className="self-end">
        상담 정리하기
      </Btn>
    </div>
  );
}
