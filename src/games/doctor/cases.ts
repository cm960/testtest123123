import { pick, shuffle } from "../types";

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
    { label: "항생제를 5일 치 처방하고, 약을 다 먹은 뒤 다시 오라고 해요.", correct: false, why: "항생제는 세균 약이라 바이러스인 독감엔 효과가 없어요." },
    { label: "약 없이 집에 보내고, 내일부터 학교에 가도 된다고 해요.", correct: false, why: "아이가 힘들고 친구에게 옮길 수 있어요. 약과 쉬는 법을 알려 줘야 해요." },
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
    { label: "소화제를 처방하고, 죽을 먹으며 집에서 쉬게 해요.", correct: false, why: "소화제로 낫지 않아요. 충수가 터지면 훨씬 위험해요." },
    { label: "진통제를 처방하고, 사흘 뒤에도 아프면 다시 오라고 해요.", correct: false, why: "아픔만 가릴 뿐 염증은 그대로예요." },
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
    { name: "뇌 CT·MRI", min: 20, need: "yes", result: "뇌의 혈관이 막혀 피가 잘 안 가는 곳이 보여요.", why: "피가 났는지 막혔는지 알아야 치료를 정해요. 가장 급해요." },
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
    { label: "오늘은 댁에서 쉬고 내일 아침 신경과 외래로 오시라고 해요.", correct: false, why: "기다리는 동안 뇌가 계속 다쳐요. 절대 미루면 안 돼요." },
    { label: "푹 주무시게 수면제를 드리고 아침에 다시 살펴봐요.", correct: false, why: "자는 동안 나빠지는 걸 놓쳐요. 지금은 빠른 치료가 필요해요." },
  ],
  explainTo: "보호자(손자)",
  explain: [
    { label: "\"할머니 뇌혈관이 막힌 것 같아요. 바로 치료를 시작할 거예요. 빨리 모시고 와서 정말 잘했어요.\"", kind: "good", result: "손자가 \"잘 부탁드려요\" 하고 동의서를 바로 써 줬어요." },
    { label: "\"급성 허혈성 뇌졸중으로 혈전용해제 투여 및 혈전제거술 적응증을 평가하겠습니다.\"", kind: "jargon", result: "손자가 뜻을 몰라 동의서 앞에서 망설였어요." },
    { label: "\"급해요. 여기 사인하세요.\"", kind: "rushed", result: "손자가 무슨 일인지 몰라 더 겁을 먹었어요." },
  ],
  lesson: "얼굴 처짐, 팔 힘 빠짐, 어눌한 말은 뇌졸중 신호예요. 바로 119!",
};

export const caseAsthma: CaseData = {
  id: "asthma",
  patient: {
    emoji: "👦",
    name: "예시: 정도윤",
    age: "11살",
    with: "아빠와 함께 왔어요",
    says: "\"기침이 한 달째 안 나아요. 감기약을 먹어도 그대로예요.\"",
  },
  questions: [
    { q: "기침은 언제 심해져요?", a: "\"밤에 심해요. 자다가 기침 때문에 깨요.\"", clue: "밤에 심한 기침" },
    { q: "뛰고 나면 숨이 어때요?", a: "\"체육 시간에 뛰면 숨이 차고 쌕쌕 소리가 나요.\"", clue: "뛰면 쌕쌕거림" },
    { q: "열이 났나요?", a: "\"아니요, 열은 한 번도 없었어요.\"" },
    { q: "배가 아픈가요?", a: "\"배는 괜찮아요. 밥도 잘 먹어요.\"" },
    { q: "최근에 다친 적 있나요?", a: "\"아니요, 없어요.\"" },
    { q: "잠은 몇 시에 자나요?", a: "\"열 시쯤 누워요.\"" },
  ],
  tests: [
    { name: "폐기능 검사 (힘껏 숨 불기)", min: 20, need: "yes", result: "숨을 내쉬는 힘이 약하고, 기관지를 넓히는 약을 쓰니 좋아져요.", why: "기관지가 좁아졌는지 확인하는 중요한 검사예요." },
    { name: "가슴 엑스레이", min: 20, need: "ok", result: "폐는 깨끗해요.", why: "오래가는 기침의 다른 원인을 살필 수 있어요." },
    { name: "소변검사", min: 20, need: "no", result: "정상이에요.", why: "기침의 원인을 알려 주지 않아요." },
    { name: "뇌 CT", min: 20, need: "no", result: "이상이 없어요.", why: "지금 증상과 관계없는 검사예요." },
  ],
  dx: [
    { label: "천식", correct: true, why: "밤에 심한 기침, 뛸 때 쌕쌕거림, 폐기능 검사 결과가 모두 맞아요." },
    { label: "감기", correct: false, why: "감기만으로는 한 달 이어진 기침과 쌕쌕거림을 설명하기 어려워요." },
    { label: "폐렴", correct: false, why: "열이 없고 뛸 때와 밤에만 심해져요." },
    { label: "위염", correct: false, why: "배가 아프지 않고 밥도 잘 먹어요." },
  ],
  tx: [
    { label: "염증을 줄이는 흡입약을 처방하고, 들이마시는 방법을 함께 연습해요.", correct: true, why: "흡입약은 좁아진 기관지에 바로 닿아요." },
    { label: "항생제를 처방하고, 기침이 멈추면 병원에 오지 않아도 된다고 해요.", correct: false, why: "천식은 세균 때문이 아니라서 항생제로 낫지 않아요." },
    { label: "약은 쓰지 않고, 앞으로 체육 수업은 모두 쉬라고 해요.", correct: false, why: "잘 조절하면 운동할 수 있어요. 치료가 먼저예요." },
  ],
  explainTo: "보호자(아빠)와 아이",
  explain: [
    { label: "\"숨길이 예민해져 좁아지는 천식이에요. 흡입약을 꾸준히 쓰고, 뛰다가 숨이 차면 멈추세요.\"", kind: "good", result: "아이가 흡입약 쓰는 법을 직접 보여 줬어요." },
    { label: "\"가역적 기류 제한이 확인돼 흡입 스테로이드를 유지 요법으로 투여하겠습니다.\"", kind: "jargon", result: "아빠가 \"기류요?\" 하고 되물었어요." },
    { label: "\"천식이네요. 흡입약 나가니까 설명서 읽고 쓰세요.\"", kind: "rushed", result: "아이가 흡입약을 어떻게 쓰는지 몰라 가방에 넣었어요." },
  ],
  lesson: "천식은 증상이 없을 때도 흡입약을 꾸준히 써서 조절해요.",
};

export const caseStone: CaseData = {
  id: "stone",
  patient: {
    emoji: "👨‍🔧",
    name: "예시: 최민재",
    age: "41살 정비사",
    says: "\"오늘 새벽부터 옆구리가 너무 아파요. 가만히 있기도 힘들어요.\"",
  },
  questions: [
    { q: "아픈 곳이 옮겨 가나요?", a: "\"왼쪽 옆구리에서 아랫배 쪽으로 뻗쳐요.\"", clue: "옆구리에서 아랫배로 뻗는 통증" },
    { q: "소변 색은 어땠어요?", a: "\"아침에 보니 붉은빛이 돌았어요.\"", clue: "붉은 소변" },
    { q: "등을 살살 두드리면 어때요?", a: "\"악, 거기 울려요. 더 아파요.\"", clue: "두드리면 더 아픈 옆구리" },
    { q: "설사를 했나요?", a: "\"아니요, 속만 조금 울렁거려요.\"" },
    { q: "열이나 오한이 있나요?", a: "\"아니요, 재 봤는데 열은 없었어요.\"" },
    { q: "기침이 나나요?", a: "\"기침은 안 해요.\"" },
  ],
  tests: [
    { name: "소변검사", min: 20, need: "yes", result: "피가 섞여 있고 감염 신호는 없어요.", why: "피가 섞였는지, 감염이 함께 왔는지 확인해요." },
    { name: "복부 CT", min: 30, need: "yes", result: "왼쪽 요관에 4mm 돌이 보여요.", why: "돌의 자리와 크기를 알아야 치료를 정해요." },
    { name: "위내시경", min: 30, need: "no", result: "위는 깨끗해요.", why: "옆구리 통증과 붉은 소변을 설명하지 못해요." },
    { name: "뇌 MRI", min: 40, need: "no", result: "이상이 없어요.", why: "지금 증상과 관계없는 검사예요." },
  ],
  dx: [
    { label: "요로결석", correct: true, why: "뻗치는 옆구리 통증, 피가 섞인 소변, CT에 보인 돌이 모두 맞아요." },
    { label: "급성 충수염", correct: false, why: "CT에서 요관의 돌이 보였고 아픈 쪽도 왼쪽이에요." },
    { label: "근육통", correct: false, why: "근육통으로는 소변에 피가 섞이지 않아요." },
    { label: "장염", correct: false, why: "설사가 없고 소변에 피가 섞였어요." },
  ],
  tx: [
    { label: "통증을 줄이고 물을 충분히 마시게 한 뒤, 돌이 빠졌는지 다시 검사해요.", correct: true, why: "5mm보다 작은 돌은 저절로 빠지기를 먼저 기다려 봐요." },
    { label: "오늘 바로 배를 여는 수술을 준비하고 입원하게 해요.", correct: false, why: "작은 돌이고 감염도 없어 큰 수술부터 하지 않아요." },
    { label: "물을 되도록 적게 마시게 하고, 통증은 참아 보라고 해요.", correct: false, why: "물을 충분히 마셔야 돌이 빠지는 데 도움이 돼요." },
  ],
  explainTo: "환자",
  explain: [
    { label: "\"소변 길에 4mm 돌이 있어요. 물을 자주 드시고, 열이 나거나 더 아프면 바로 오세요.\"", kind: "good", result: "환자가 다시 와야 할 때를 휴대폰에 적었어요." },
    { label: "\"좌측 요관 결석으로 자연 배출을 기대하며 대증 치료 후 추적 관찰하겠습니다.\"", kind: "jargon", result: "환자가 \"그래서 수술하나요?\" 하고 물었어요." },
    { label: "\"돌이에요. 저절로 빠지니까 진통제 받아 가세요.\"", kind: "rushed", result: "환자가 언제 다시 와야 하는지 모른 채 나갔어요." },
  ],
  lesson: "요로결석은 돌의 크기와 감염 여부에 따라 치료가 달라져요.",
};

export const caseAnaphylaxis: CaseData = {
  id: "anaphylaxis",
  patient: {
    emoji: "👩‍🎓",
    name: "예시: 한지우",
    age: "19살 대학생",
    with: "친구가 데려왔어요",
    says: "친구: \"같이 야식을 먹다가 갑자기 온몸이 빨개지고 숨이 차대요.\"",
  },
  urgent: "숨쉬기가 점점 힘들어져요.",
  questions: [
    { q: "언제, 무엇을 먹었나요?", a: "친구: \"20분 전에 땅콩 소스 국수를 먹었어요.\"", clue: "땅콩을 먹고 20분 뒤 시작" },
    { q: "숨쉬기가 어때요?", a: "\"목이… 조이는 것 같아요.\" 쌕쌕 소리가 들려요.", clue: "목 조임과 쌕쌕거림" },
    { q: "전에도 음식 때문에 이런 적 있나요?", a: "\"어릴 때 땅콩 먹고 두드러기가 났어요.\"", clue: "예전 땅콩 두드러기" },
    { q: "오늘 넘어지거나 부딪혔나요?", a: "친구: \"아니요, 앉아서 먹기만 했어요.\"" },
    { q: "며칠 전부터 기침이 났나요?", a: "친구: \"아니요, 오늘 낮까지 멀쩡했어요.\"" },
    { q: "잠은 잘 잤나요?", a: "친구: \"네, 평소처럼 잤대요.\"" },
  ],
  tests: [
    { name: "혈압·산소포화도 재기", min: 1, need: "yes", result: "혈압이 낮고 몸속 산소도 부족해요.", why: "숨과 피의 흐름이 위험한지 바로 알 수 있어요." },
    { name: "알레르기 피부검사", min: 30, need: "no", result: "검사하는 동안 숨이 더 차졌어요.", why: "원인 검사는 몸이 회복된 뒤에 해요." },
    { name: "위내시경", min: 30, need: "no", result: "위에는 이상이 없어요.", why: "급한데 시간을 썼어요." },
    { name: "뇌 MRI", min: 40, need: "no", result: "이상이 없어요.", why: "급한데 시간을 썼어요." },
  ],
  dx: [
    { label: "아나필락시스 (심한 알레르기 반응)", correct: true, why: "먹은 직후 두드러기, 숨참, 낮은 혈압이 함께 왔어요." },
    { label: "식중독", correct: false, why: "식중독만으로는 목 조임과 두드러기가 함께 오는 걸 설명하기 어려워요." },
    { label: "천식", correct: false, why: "쌕쌕거림은 비슷하지만 두드러기와 낮은 혈압이 함께 있어요." },
    { label: "급성 스트레스", correct: false, why: "혈압과 산소가 실제로 떨어졌어요." },
  ],
  tx: [
    { label: "에피네프린을 허벅지에 바로 주사하고, 산소를 주며 계속 지켜봐요.", correct: true, why: "에피네프린이 가장 먼저예요. 좋아진 뒤에도 다시 나빠질 수 있어 지켜봐요." },
    { label: "가려움을 줄이는 알레르기 약만 먹이고, 대기실에서 기다리게 해요.", correct: false, why: "먹는 약만으로는 막히는 숨과 낮은 혈압을 빨리 되돌리기 어려워요." },
    { label: "먹은 것을 토하게 하고, 편해지면 집으로 돌려보내요.", correct: false, why: "치료가 늦어지고, 돌아간 뒤 다시 나빠질 수 있어요." },
  ],
  explainTo: "환자와 친구",
  explain: [
    { label: "\"땅콩 때문에 온몸에 심한 알레르기가 왔어요. 주사를 놓았고, 다시 나빠질 수 있어 오늘은 지켜볼게요.\"", kind: "good", result: "환자가 고개를 끄덕이고 가족에게 연락했어요." },
    { label: "\"아나필락시스 이상성 반응 가능성으로 활력 징후를 모니터링하겠습니다.\"", kind: "jargon", result: "친구가 \"얼마나 위험한 거예요?\" 하며 불안해했어요." },
    { label: "\"알레르기예요. 주사 맞았으니 누워 계세요.\"", kind: "rushed", result: "환자가 괜찮아진 줄 알고 집에 가려고 했어요." },
  ],
  lesson: "음식을 먹은 뒤 두드러기와 숨참이 함께 오면 바로 119에 전화해요.",
};

const pools = {
  first: [caseA, caseAsthma],
  second: [caseB, caseStone],
  night: [caseC, caseAnaphylaxis],
};
const lastSeen: Partial<Record<keyof typeof pools, string>> = {};

/** 하루 동안 같은 환자를 유지하고, 다시 하면 다른 환자가 온다 */
export function caseOf(mem: Record<string, unknown>, slot: keyof typeof pools): CaseData {
  const key = `doctorCase_${slot}`;
  if (!mem[key]) {
    const raw = pick(pools[slot].filter((c) => c.id !== lastSeen[slot]));
    lastSeen[slot] = raw.id;
    mem[key] = {
      ...raw,
      questions: shuffle(raw.questions),
      tests: shuffle(raw.tests),
      dx: shuffle(raw.dx),
      tx: shuffle(raw.tx),
      explain: shuffle(raw.explain),
    };
  }
  return mem[key] as CaseData;
}
