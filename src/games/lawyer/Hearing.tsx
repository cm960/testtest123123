import { useState } from "react";
import type { StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";
import { evidence, issues, readCase, type EvidenceId } from "./case";

type Answer = "verified" | "limited" | "overclaim";
type Reply = {
  statement: string;
  feedback: string;
  tone: "good" | "info" | "bad";
};

export default function Hearing({ mem, change, note, done }: StageProps) {
  const file = readCase(mem);
  const [round, setRound] = useState(0);
  const [reference, setReference] = useState<EvidenceId | "">(file.brief[issues[0].id] ?? "");
  const [replies, setReplies] = useState<Reply[]>([]);
  const issue = issues[round];
  const reply = replies[round];

  function finish() {
    note("hard", "반론을 듣고 즉석에서 근거를 찾아야 했어요.");
    done();
  }

  if (!issue) {
    const supported = replies.filter((answer) => answer.tone === "good").length;
    const proved = (id: string) => replies[issues.findIndex((i) => i.id === id)].tone === "good";
    const verdict = !proved("cause")
      ? "공사 때문에 물이 샜다는 근거가 부족해 복구비를 돌려받지 못했어요."
      : proved("damage")
        ? "위층 공사 책임이 인정돼 복구비 280만 원을 돌려받게 됐어요."
        : "위층 공사 책임은 인정됐지만, 복구비는 일부만 돌려받게 됐어요.";
    const tone = supported === issues.length ? "good" : replies.some((answer) => answer.tone !== "bad") ? "info" : "bad";
    return (
      <div className="flex flex-col gap-4">
        <Result tone={tone} title="변론을 마쳤어요" emoji="⚖️">
          쟁점 {supported} / {issues.length}개를 맞는 자료로 뒷받침했어요.
        </Result>
        <Panel>
          <h3 className="font-display text-xl">몇 주 뒤, 판결</h3>
          <p className="mt-2 text-lg font-semibold">{verdict}</p>
        </Panel>
        <Panel>
          <h3 className="font-display text-xl">내가 법정에서 한 말</h3>
          <ul className="mt-3 grid gap-3">
            {issues.map(({ id, title }, index) => (
              <li key={id} className="rounded-2xl bg-[#F3F8FF] px-3 py-2">
                <p className="font-bold">{title}</p>
                <p className="mt-1">“{replies[index].statement}”</p>
              </li>
            ))}
          </ul>
        </Panel>
        <Btn tone="primary" onClick={finish} className="self-end">법정 나오기</Btn>
      </div>
    );
  }

  function speak(answer: Answer) {
    const supported = answer === "verified" && reference === issue.support;
    const tone = supported ? "good" : answer === "limited" ? "info" : "bad";
    const feedback = supported
      ? `${evidence[issue.support].title}의 내용과 설명이 맞아요.`
      : answer === "limited"
        ? "이 쟁점을 뒷받침하려면 자료 보완이 필요해요."
        : issue.explanation;
    setReplies([...replies, { statement: issue[answer], feedback, tone }]);
    change({ hp: -3, perf: supported ? 10 : tone === "info" ? 2 : -7, stress: tone === "bad" ? 6 : 1 });
    if (supported) note("good", `‘${issue.title}’에 맞는 근거를 제시했어요.`);
    else if (tone === "info") note("good", `‘${issue.title}’의 확인 범위를 밝혔어요.`);
    else note("bad", `‘${issue.title}’의 근거가 부족했어요.`);
  }

  function next() {
    const nextIssue = issues[round + 1];
    setReference(nextIssue ? file.brief[nextIssue.id] ?? "" : "");
    setRound(round + 1);
  }

  return (
    <div className="flex flex-col gap-4">
      <Panel>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-3xl" aria-hidden>⚖️</span>
            <h3 className="font-display text-xl">재판장 질문</h3>
          </div>
          <p className="shrink-0 font-bold tabular-nums">{round + 1} / {issues.length}</p>
        </div>
        <p className="mt-3 text-lg font-semibold">“{issue.question}”</p>
        {issue.opposition && (
          <div className="mt-3 rounded-xl border border-[#1B2559]/15 bg-[#F3F8FF] p-3">
            <p className="text-sm font-bold">상대방의 주장</p>
            <p className="mt-1">“{issue.opposition}”</p>
          </div>
        )}
      </Panel>

      {reply ? (
        <>
          <Result
            tone={reply.tone}
            title={reply.tone === "good" ? "자료와 답변이 맞아요" : reply.tone === "info" ? "확인 범위까지 답했어요" : "근거가 부족해요"}
          >
            <p>“{reply.statement}”</p>
            <p className="mt-2">{reply.feedback}</p>
          </Result>
          <Btn tone="primary" onClick={next} className="self-end">
            {round + 1 === issues.length ? "최종 변론 정리하기" : "다음 질문"}
          </Btn>
        </>
      ) : (
        <>
          <Panel>
            <label htmlFor="lawyer-reference" className="block font-bold">제시할 자료</label>
            <select
              id="lawyer-reference"
              value={reference}
              onChange={(event) => setReference(event.currentTarget.value as EvidenceId | "")}
              className="mt-2 w-full rounded-xl border-2 border-[#1B2559] bg-white px-3 py-2.5 text-base font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF]"
            >
              <option value="">자료 선택하기</option>
              {file.evidence.map((id) => <option key={id} value={id}>{evidence[id].title}</option>)}
            </select>
            <p className="mt-2 text-sm leading-relaxed" aria-live="polite">
              {reference ? evidence[reference].detail : "자료를 고르면 그 자료를 내면서 답할 수 있어요."}
            </p>
          </Panel>
          <div className="grid gap-2" role="group" aria-label="변론 답변">
            <Btn onClick={() => speak("overclaim")} className="text-left">{issue.overclaim}</Btn>
            <Btn onClick={() => speak("verified")} disabled={!reference} className="text-left">{issue.verified}</Btn>
            <Btn onClick={() => speak("limited")} className="text-left">{issue.limited}</Btn>
          </div>
        </>
      )}
    </div>
  );
}
