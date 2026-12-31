import { useEffect, useRef, useState } from "react";
import { shuffle, type StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";

type Question = {
  scene: string;
  prompt: string;
  answer: string;
  alternatives: [string, string];
  reason: string;
};

// AHRQ Health Literacy Universal Precautions Toolkit — Use the Teach-Back Method.
const clinicQuestions: Question[] = [
  {
    scene: "이름이 같은 환자 두 명이 예약돼 있어요.",
    prompt: "누구의 진료 기록을 열지 어떻게 확인할까요?",
    answer: "환자에게 이름과 생년월일을 말해 달라고 해요.",
    alternatives: ["진료실에 먼저 들어온 환자의 기록을 열어요.", "이름과 예약 시간만 보고 기록을 열어요."],
    reason: "이름과 생년월일을 함께 대조하면 동명이인의 기록을 여는 실수를 줄여요.",
  },
  {
    scene: "환자가 다음 검사 일정을 설명 듣고 고개를 끄덕였어요.",
    prompt: "일정을 이해했는지 어떻게 확인할까요?",
    answer: "언제 어디에 와야 하는지 환자의 말로 들어 봐요.",
    alternatives: ["일정을 이해했으면 고개를 끄덕여 달라고 해요.", "일정 안내지를 한 장 더 챙겨 드려요."],
    reason: "환자가 자기 말로 설명하면 어떤 부분을 다시 알려 줘야 하는지 알 수 있어요.",
  },
  {
    scene: "환자가 사람이 많은 복도에서 검사 결과를 물어요.",
    prompt: "어떻게 결과를 설명할까요?",
    answer: "다른 사람에게 들리지 않는 곳에서 결과를 설명해요.",
    alternatives: ["이름을 빼고 복도에서 결과를 설명해요.", "복도에서 환자에게 가까이 다가가 작게 설명해요."],
    reason: "환자가 누구인지 주변에서 알 수 있으므로 결과는 조용한 공간에서 설명해요.",
  },
  {
    scene: "환자가 소견서에 적힌 ‘추적 관찰’이 무슨 뜻인지 물어요.",
    prompt: "어떻게 답하면 이해하기 쉬울까요?",
    answer: "시간이 지나 상태가 달라지는지 다시 본다고 설명해요.",
    alternatives: ["한동안 경과를 관찰한다는 의료 용어라고 설명해요.", "다음 진료에 소견서를 가져오면 된다고 설명해요."],
    reason: "익숙한 말로 풀이하면 환자가 앞으로 어떤 진료를 받을지 이해하기 쉬워요.",
  },
];

// AHRQ TeamSTEPPS — Handoff: recent changes, pending tasks, and contingencies.
const handoffQuestions: Question[] = [
  {
    scene: "박봄 환자의 검사 결과가 밤에 나와요. 근무가 바뀐 뒤 야간 당직 의사가 결과를 확인하기로 했어요.",
    prompt: "당직 의사에게 어떤 내용을 꼭 전할까요?",
    answer: "어떤 검사 결과가 남았고 누가 확인하기로 했는지 전해요.",
    alternatives: ["검사를 받은 시각과 검사실 위치를 전해요.", "낮에 이미 확인을 끝낸 검사 결과를 전해요."],
    reason: "기다리는 결과와 확인할 사람을 함께 전하면 교대 뒤에도 일이 이어져요.",
  },
  {
    scene: "이다온 환자는 낮에는 괜찮았지만 저녁 식사 뒤 어지럽다고 보고했어요. 담당 의사가 다시 살피기로 했어요.",
    prompt: "근무가 바뀔 때 어떤 말을 먼저 전할까요?",
    answer: "저녁 식사 뒤 어지럼증이 생겨 다시 살펴야 해요.",
    alternatives: ["낮에 확인했을 때 별다른 불편이 없었어요.", "입원할 때 적어 둔 이전 진료 기록이 있어요."],
    reason: "새로 생긴 증상과 이어서 할 일을 전하면 낮 기록만 보고 상태를 놓치는 일을 줄여요.",
  },
  {
    scene: "윤여름 환자는 밤 9시 상태 확인이 예정돼 있어요. 교대가 끝나기 전까지 시간이 남아 있어요.",
    prompt: "어떻게 전하면 예정된 확인이 빠지지 않을까요?",
    answer: "환자 이름과 밤 9시 확인 일정을 함께 전해요.",
    alternatives: ["환자 이름과 오늘 받은 검사 종류를 전해요.", "밤에 확인할 일이 있다며 시각만 전해요."],
    reason: "대상과 시각을 함께 전해야 다음 사람이 정확히 이어받을 수 있어요.",
  },
  {
    scene: "오겨울 환자는 통증이 다시 생기면 담당 의료진에게 알리기로 정했어요.",
    prompt: "같은 상황이 생기면 바로 대응하도록 무엇을 전할까요?",
    answer: "통증이 돌아오면 담당 의료진에게 알리기로 했어요.",
    alternatives: ["통증이 처음 생겼을 때 어디가 불편했는지 전해요.", "지금 통증이 가라앉았고 쉬고 있다고 전해요."],
    reason: "어떤 변화가 생길 때 누구에게 알릴지 알아야 다음 근무자도 계획대로 대응해요.",
  },
];

function Quiz({ pool, logLabel, change, note, done }: StageProps & { pool: Question[]; logLabel: string }) {
  const [questions] = useState(() => shuffle(pool).slice(0, 3).map((question) => ({
    ...question,
    options: shuffle([question.answer, ...question.alternatives]),
  })));
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<(string | null)[]>(() => questions.map(() => null));
  const [score, setScore] = useState<number | null>(null);
  const submitted = useRef(false);
  const questionHeading = useRef<HTMLHeadingElement>(null);
  const reviewHeading = useRef<HTMLDivElement>(null);
  const question = questions[current];
  const allAnswered = answers.every((answer) => answer !== null);

  useEffect(() => {
    const heading = score === null ? questionHeading.current : reviewHeading.current;
    heading?.focus();
  }, [current, score]);

  const submit = () => {
    if (submitted.current || !allAnswered) return;
    submitted.current = true;
    const correct = questions.filter((item, index) => item.answer === answers[index]).length;
    setScore(correct);
    change({ hp: -3, perf: [-8, -3, 7, 16][correct], stress: [5, 3, 1, 0][correct] });
    note(correct >= 2 ? "good" : "bad", `${logLabel} ${correct}/${questions.length}문제 정답`);
  };

  if (score !== null) {
    return (
      <div className="flex flex-col gap-4">
        <div ref={reviewHeading} tabIndex={-1} className="scroll-mt-28 outline-none">
          <Result
            tone={score === questions.length ? "good" : score >= 2 ? "info" : "bad"}
            title={`${questions.length}문제 중 ${score}문제 정답`}
            emoji="📋"
          />
        </div>
        <Panel>
          <ol className="divide-y divide-[#1B2559]/15">
            {questions.map((item, index) => (
              <li key={item.prompt} className="py-3 first:pt-0 last:pb-0">
                <p className="font-bold">{index + 1}. {item.prompt}</p>
                {answers[index] !== item.answer && (
                  <p className="mt-1 text-sm text-[#1B2559]/75"><b className="mr-1.5">내 답</b>{answers[index]}</p>
                )}
                <p className="mt-1 text-sm"><b className="mr-1.5 text-[#1E8E55]">정답</b>{item.answer}</p>
                <p className="mt-1 text-sm leading-relaxed">{item.reason}</p>
              </li>
            ))}
          </ol>
        </Panel>
        <Btn type="button" tone="primary" onClick={done} className="self-end">
          이 일 마치기
        </Btn>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <nav className="flex flex-wrap gap-2" aria-label="문제 이동">
        {questions.map((item, index) => (
          <Btn
            key={item.prompt}
            type="button"
            tone={index === current ? "on" : "plain"}
            aria-label={`${index + 1}번 문제${answers[index] !== null ? ", 답 선택함" : ""}`}
            aria-current={index === current ? "step" : undefined}
            className="min-w-16 px-3 py-2 text-sm"
            onClick={() => setCurrent(index)}
          >
            {index + 1}번
            <span aria-hidden="true" className={`ml-1.5 inline-block size-1.5 rounded-full border border-current align-middle ${answers[index] !== null ? "bg-current" : ""}`} />
          </Btn>
        ))}
      </nav>
      <Panel>
        <p className="leading-relaxed">{question.scene}</p>
        <h3 ref={questionHeading} tabIndex={-1} className="mt-2 scroll-mt-40 font-bold outline-none">
          {question.prompt}
        </h3>
      </Panel>
      <div className="grid gap-2.5" role="group" aria-label="보기">
        {question.options.map((option) => (
          <Btn
            key={option}
            type="button"
            tone={answers[current] === option ? "on" : "plain"}
            aria-pressed={answers[current] === option}
            onClick={() => setAnswers((previous) => previous.map((answer, index) => index === current ? option : answer))}
            className="text-left leading-snug"
          >
            {option}
          </Btn>
        ))}
      </div>
      {current < questions.length - 1 ? (
        <Btn type="button" tone="primary" disabled={answers[current] === null} onClick={() => setCurrent(current + 1)} className="self-end">
          다음 문제
        </Btn>
      ) : (
        <Btn type="button" tone="primary" disabled={!allAnswered} onClick={submit} className="self-end">
          답안 제출
        </Btn>
      )}
    </div>
  );
}

export function ClinicQuiz(props: StageProps) {
  return <Quiz {...props} pool={clinicQuestions} logLabel="진료실 퀴즈" />;
}

export function HandoffQuiz(props: StageProps) {
  return <Quiz {...props} pool={handoffQuestions} logLabel="인수인계 퀴즈" />;
}
