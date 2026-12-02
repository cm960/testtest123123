export type Question = { q: string; a: string; clue?: string };
export type Test = { name: string; min: number; need: "yes" | "ok" | "no"; result: string; why: string };
export type Pick = { label: string; correct: boolean; why: string };
export type Explain = { label: string; kind: "good" | "jargon" | "rushed"; result: string };

export type CaseData = {
  id: string;
  patient: { emoji: string; name: string; age: string; with?: string; says: string };
  urgent?: string;
  questions: Question[];
  tests: Test[];
  dx: Pick[];
  tx: Pick[];
  explainTo: string;
  explain: Explain[];
  lesson: string;
};

export const caseA: CaseData = {
  id: "flu",
  patient: {
    emoji: "🧒",
    name: "예시: 김하준",
    age: "9살",
    with: "엄마와 함께 왔어요",
    says: "\"이틀 전부터 열이 39도까지 나고, 온몸이 쑤시고 기침이 나요.\"",
  },
  questions: [
    { q: "열은 어떻게 시작됐어요?", a: "\"그저께 오후에 갑자기 확 올랐어요. 금방 39도가 됐어요.\"", clue: "갑자기 오른 39도 고열" },
    { q: "주변에 아픈 사람이 있나요?", a: "\"반에 독감 걸려서 결석한 친구가 많대요.\"", clue: "반에 독감 친구가 많음" },
    { q: "어디가 아파요?", a: "\"머리도 아프고 팔다리가 다 쑤셔요. 기침도 나요.\"" },
    { q: "설사나 토를 했나요?", a: "\"아니요, 배는 안 아파요.\"" },
    { q: "숨쉬기 힘들어요?", a: "\"숨은 괜찮아요. 기침만 자꾸 나요.\"" },
    { q: "밥은 잘 먹었어요?", a: "\"입맛이 없어서 죽만 조금 먹었어요.\"" },
  ],
  tests: [
    { name: "독감 신속항원검사 (코 면봉)", min: 15, need: "yes", result: "A형 독감 양성이에요.", why: "독감 유행 중 갑작스러운 고열은 독감 검사로 확인해요." },
    { name: "피검사", min: 30, need: "no", result: "특별히 걱정할 수치는 없어요.", why: "이 정도 증상에선 꼭 필요하진 않았어요." },
    { name: "가슴 엑스레이", min: 20, need: "no", result: "폐는 깨끗해요.", why: "숨이 괜찮아서 필요 없었어요." },
    { name: "소변검사", min: 20, need: "no", result: "정상이에요.", why: "열과 기침에는 소변검사가 필요 없었어요." },
  ],
  dx: [
    { label: "독감 (인플루엔자)", correct: true, why: "갑작스러운 고열, 몸살, 기침, 반 친구들의 독감까지 모두 맞아요." },
    { label: "감기", correct: false, why: "감기는 열이 이렇게 갑자기 높게 오르지 않아요." },
    { label: "장염", correct: false, why: "장염이면 배가 아프거나 설사를 해요. 이 아이는 배가 괜찮아요." },
    { label: "폐렴", correct: false, why: "폐렴이면 숨이 차요. 지금은 숨이 괜찮아요." },
  ],
  tx: [
    { label: "독감 약을 처방하고 푹 쉬게 해요. 열이 내리고 하루 뒤까지 학교는 쉬어요.", correct: true, why: "독감 약이 도움이 되고, 집에서 쉬면 친구에게 옮기지 않아요." },
    { label: "항생제를 처방해요.", correct: false, why: "항생제는 세균 약이라 바이러스인 독감엔 효과가 없어요." },
    { label: "별일 아니니 그냥 집에 보내요.", correct: false, why: "아이가 힘들고 친구에게 옮길 수 있어요. 약과 쉬는 법을 알려 줘야 해요." },
  ],
  explainTo: "보호자(엄마)와 아이",
  explain: [
    { label: "\"독감이에요. 약 먹고 푹 쉬면 좋아져요. 열이 내리고 하루 뒤까지 학교는 쉬고, 숨이 차면 다시 와요.\"", kind: "good", result: "엄마가 끄덕이며 메모하고, 아이도 웃었어요." },
    { label: "\"인플루엔자 A 감염으로 뉴라미니다제 억제제를 투여합니다. 해열 후 24시간 경과 시 등교 가능합니다.\"", kind: "jargon", result: "엄마가 \"네…? 학교는 언제 가요?\" 하고 되물었어요." },
    { label: "\"독감이요. 약 받아 가세요. 다음 분!\"", kind: "rushed", result: "엄마가 학교는 어쩌는지 몰라 걱정하며 나갔어요." },
  ],
  lesson: "독감은 항생제가 아니라 독감 약과 휴식으로 나아요.",
};

export const caseB: CaseData = {
  id: "appendix",
  patient: {
    emoji: "🧑‍💼",
    name: "예시: 이서연",
    age: "34살 회사원",
    says: "\"어젯밤부터 배가 아파요. 점점 더 아파져요.\"",
  },
  questions: [
    { q: "어디가 제일 아파요?", a: "\"처음엔 배꼽 주변이 아팠는데, 지금은 오른쪽 아랫배가 제일 아파요.\"", clue: "배꼽 주변 → 오른쪽 아랫배" },
    { q: "배를 눌렀다 떼면 어때요?", a: "\"악! 누를 때보다 뗄 때 더 아파요.\"", clue: "눌렀다 뗄 때 더 아픔" },
    { q: "열이나 메스꺼움은 있나요?", a: "\"열이 살짝 있고, 속이 울렁거려서 밥을 못 먹겠어요.\"", clue: "미열과 메스꺼움" },
    { q: "어제 뭘 먹었어요?", a: "\"평소처럼 회사 식당에서 먹었어요. 같이 먹은 사람은 멀쩡해요.\"" },
    { q: "설사를 했나요?", a: "\"아니요, 설사는 안 했어요.\"" },
    { q: "화장실은 잘 가나요?", a: "\"네, 평소처럼 잘 가요.\"" },
  ],
  tests: [
    { name: "피검사", min: 30, need: "yes", result: "염증 수치가 높아요.", why: "염증이 있는지 피검사로 확인해요." },
    { name: "복부 초음파 또는 CT", min: 40, need: "yes", result: "오른쪽 아랫배의 충수(맹장 끝 작은 관)가 부었어요.", why: "배 속을 봐야 어디가 아픈지 확실해요." },
    { name: "위내시경", min: 30, need: "no", result: "위는 깨끗해요.", why: "위가 아니라 아랫배가 아팠어요. 필요 없었어요." },
    { name: "독감 검사", min: 15, need: "no", result: "음성이에요.", why: "기침도 고열도 없어서 필요 없었어요." },
  ],
  dx: [
    { label: "급성 충수염 (흔히 '맹장염')", correct: true, why: "오른쪽 아랫배로 옮겨 간 통증, 뗄 때 더 아픔, 부은 충수가 모두 충수염 신호예요." },
    { label: "장염", correct: false, why: "장염은 보통 설사를 하고, 같이 먹은 사람도 아파요." },
    { label: "체함 (소화불량)", correct: false, why: "체하면 명치가 답답해요. 아랫배 통증과 염증은 설명이 안 돼요." },
    { label: "변비", correct: false, why: "화장실을 잘 갔어요. 변비로는 열과 염증을 설명할 수 없어요." },
  ],
  tx: [
    { label: "외과에 바로 연결해 수술을 준비하고, 수술 전엔 금식해요.", correct: true, why: "부은 충수는 터질 수 있어 수술로 떼어 내요. 안전한 마취를 위해 금식해요." },
    { label: "소화제를 주고 집으로 보내요.", correct: false, why: "소화제로 낫지 않아요. 충수가 터지면 훨씬 위험해요." },
    { label: "진통제만 주고 지켜봐요.", correct: false, why: "아픔만 가릴 뿐 염증은 그대로예요." },
  ],
  explainTo: "환자",
  explain: [
    { label: "\"맹장 끝 작은 관에 염증이 생겼어요. 수술로 떼면 좋아져요. 수술 전엔 물도 드시면 안 돼요.\"", kind: "good", result: "환자가 \"이제 알겠어요\" 하고 마음을 놓았어요." },
    { label: "\"반발통 소견과 백혈구 증가, 충수 비후로 충수절제술이 필요합니다. NPO 유지하세요.\"", kind: "jargon", result: "환자가 \"NPO가 뭐예요?\" 하며 더 불안해졌어요." },
    { label: "\"맹장이에요. 수술해야 해요.\"", kind: "rushed", result: "환자가 놀라서 뭘 조심해야 하는지 묻지도 못했어요." },
  ],
  lesson: "충수염은 통증이 오른쪽 아랫배로 옮겨 가고, 수술이 필요할 때가 많아요.",
};

export const caseC: CaseData = {
  id: "stroke",
  patient: {
    emoji: "👵",
    name: "예시: 박순자",
    age: "76살",
    with: "손자가 모시고 왔어요",
    says: "손자: \"할머니가 갑자기 오른팔에 힘이 없고, 말씀이 어눌해지셨어요!\"",
  },
  urgent: "시간이 중요해요. 빠르게!",
  questions: [
    { q: "언제부터 이러셨어요?", a: "손자: \"한 시간 전쯤 저녁 드시다가 갑자기요. 그 전엔 멀쩡하셨어요.\"", clue: "1시간 전 갑자기 시작" },
    { q: "한번 웃어 보시겠어요?", a: "할머니가 웃자 오른쪽 입꼬리만 아래로 처져요.", clue: "한쪽 입꼬리 처짐" },
    { q: "두 팔을 앞으로 들어 보시겠어요?", a: "왼팔은 그대로인데 오른팔이 자꾸 아래로 내려와요.", clue: "오른팔 힘 빠짐" },
    { q: "평소 드시는 약이 있나요?", a: "손자: \"혈압약을 드세요. 요즘 가끔 깜빡하셨대요.\"", clue: "고혈압 약 복용" },
    { q: "넘어지거나 머리를 부딪히셨나요?", a: "손자: \"아니요, 넘어지시진 않았어요.\"" },
    { q: "감기 기운이 있으셨나요?", a: "손자: \"아니요, 기침이나 열은 없으셨어요.\"" },
  ],
  tests: [
    { name: "뇌 CT·MRI (가장 먼저)", min: 20, need: "yes", result: "뇌의 혈관이 막혀 피가 잘 안 가는 곳이 보여요.", why: "피가 났는지 막혔는지 알아야 치료를 정해요. 가장 급해요." },
    { name: "피검사 (혈당 포함)", min: 15, need: "ok", result: "혈당은 정상이에요.", why: "저혈당도 비슷한 증상을 내서 함께 보면 좋아요." },
    { name: "독감 검사", min: 15, need: "no", result: "음성이에요.", why: "열도 기침도 없어요. 급한데 시간을 썼어요." },
    { name: "무릎 엑스레이", min: 20, need: "no", result: "지금 증상과 상관없어요.", why: "증상과 관계없어요. 급한데 시간을 썼어요." },
  ],
  dx: [
    { label: "뇌졸중 의심", correct: true, why: "한쪽 얼굴 처짐, 한쪽 팔 힘 빠짐, 어눌한 말은 뇌졸중 신호예요." },
    { label: "그냥 피곤하신 것", correct: false, why: "피곤해서 한쪽만 힘이 빠지진 않아요. 놓치면 위험해요." },
    { label: "감기", correct: false, why: "감기로는 한쪽 팔 힘이 빠지지 않아요." },
    { label: "체함", correct: false, why: "체해서 말이 어눌해지진 않아요." },
  ],
  tx: [
    { label: "바로 신경과 응급팀에 연락해 빠르게 치료를 시작해요.", correct: true, why: "빨리 뚫을수록 뇌를 더 지켜요. 1분 1초가 중요해요." },
    { label: "내일 아침 외래로 다시 오시라고 해요.", correct: false, why: "기다리는 동안 뇌가 계속 다쳐요. 절대 미루면 안 돼요." },
    { label: "푹 주무시게 수면제를 드려요.", correct: false, why: "자는 동안 나빠지는 걸 놓쳐요. 지금은 빠른 치료가 필요해요." },
  ],
  explainTo: "보호자(손자)",
  explain: [
    { label: "\"할머니 뇌혈관이 막힌 것 같아요. 바로 치료를 시작할 거예요. 빨리 모시고 와서 정말 잘했어요.\"", kind: "good", result: "손자가 \"잘 부탁드려요\" 하고 동의서를 바로 써 줬어요." },
    { label: "\"급성 허혈성 뇌졸중으로 혈전용해제 투여 및 혈전제거술 적응증을 평가하겠습니다.\"", kind: "jargon", result: "손자가 뜻을 몰라 동의서 앞에서 망설였어요." },
    { label: "\"급해요. 여기 사인하세요.\"", kind: "rushed", result: "손자가 무슨 일인지 몰라 더 겁을 먹었어요." },
  ],
  lesson: "얼굴 처짐, 팔 힘 빠짐, 어눌한 말은 뇌졸중 신호예요. 바로 119!",
};
