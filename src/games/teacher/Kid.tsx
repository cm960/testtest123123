export type Mood = "ok" | "smile" | "fever" | "cry" | "sleepy" | "hurt" | "sad" | "play" | "hand" | "angry";

const line = "#1B2559";
const looks = [
  { hair: "#2B2233", shirt: "#8FB8FF", long: false },
  { hair: "#4A2F24", shirt: "#FFC93C", long: true },
  { hair: "#2B2233", shirt: "#7ED0A5", long: false },
  { hair: "#2B2233", shirt: "#FF9C8C", long: true },
  { hair: "#5B3A29", shirt: "#B79CFF", long: false },
  { hair: "#3A2A33", shirt: "#FFFFFF", long: true },
];

/** 반 아이 한 명. 표정과 몸짓으로만 상태를 보여준다. */
export function Kid({ look, mood, className = "" }: { look: number; mood: Mood; className?: string }) {
  const l = looks[look % looks.length];
  const down = mood === "sad" ? 5 : mood === "sleepy" ? 4 : 0;
  const stroke = { stroke: line, strokeWidth: 2.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 80 84" className={className} aria-hidden>
      {mood === "hand" && <path d="M61 70 L68 22" stroke={line} strokeWidth="13" strokeLinecap="round" />}
      {mood === "hand" && <path d="M61 70 L68 22" stroke="#FFDFC4" strokeWidth="8" strokeLinecap="round" />}
      {l.long && <path d={`M16 ${36 + down} Q14 66 22 68 H58 Q66 66 64 ${36 + down} Z`} fill={l.hair} {...stroke} />}
      <path d="M12 84 Q13 62 32 61 H48 Q67 62 68 84 Z" fill={l.shirt} {...stroke} />
      <g transform={`translate(0 ${down}) rotate(${mood === "sleepy" ? 9 : mood === "play" ? -8 : 0} 40 60)`}>
        <circle cx="40" cy="38" r="23" fill={mood === "fever" ? "#FFC2AE" : "#FFDFC4"} {...stroke} />
        <path d={l.long ? "M17 38 Q16 13 40 13 Q64 13 63 38 Q54 32 50 24 Q38 33 17 38 Z" : "M17 35 Q17 13 40 13 Q63 13 63 35 Q56 30 54 25 Q40 30 26 25 Q23 31 17 35 Z"} fill={l.hair} {...stroke} />
        <Face mood={mood} />
      </g>
      {mood === "hurt" && <path d="M55 70 l7 5 M54 75 l6 4 M59 68 l5 4" stroke="#E0412E" strokeWidth="2.5" strokeLinecap="round" />}
      {mood === "play" && <path d="M58 66 L78 54 L68 72 L66 66 Z" fill="#fff" stroke={line} strokeWidth="2" strokeLinejoin="round" />}
    </svg>
  );
}

function Face({ mood }: { mood: Mood }) {
  const s = { fill: "none", stroke: line, strokeWidth: 2.5, strokeLinecap: "round" as const };
  const shut = mood === "sleepy" || mood === "cry";
  const eyes = shut ? (
    <path d="M27 41 q4 3 8 0 M45 41 q4 3 8 0" {...s} />
  ) : (
    <g fill={line}>
      <circle cx={mood === "play" ? 34 : 31} cy={mood === "sad" ? 43 : 40} r="2.6" />
      <circle cx={mood === "play" ? 52 : 49} cy={mood === "sad" ? 43 : 40} r="2.6" />
    </g>
  );
  const mouth =
    mood === "smile" || mood === "play"
      ? "M33 48 q7 7 14 0"
      : mood === "ok" || mood === "hand"
        ? "M35 49 q5 3 10 0"
        : mood === "sleepy"
          ? "M38 50 h4"
          : "M34 52 q6 -5 12 0";
  return (
    <>
      {eyes}
      <path d={mouth} {...s} />
      {mood === "cry" && <path d="M30 45 v6 M50 45 v6" stroke="#3A7BFF" strokeWidth="3" strokeLinecap="round" />}
      {mood === "fever" && (
        <>
          <ellipse cx="26" cy="47" rx="5" ry="3.5" fill="#E0412E" opacity=".6" />
          <ellipse cx="54" cy="47" rx="5" ry="3.5" fill="#E0412E" opacity=".6" />
        </>
      )}
      {mood === "angry" && <path d="M26 33 l9 4 M54 33 l-9 4" {...s} />}
      {mood === "sad" && <path d="M26 38 l7 -3 M54 38 l-7 -3" {...s} />}
    </>
  );
}
