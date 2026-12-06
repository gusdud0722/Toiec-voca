/* 영어 문장 형식별 동사 정리 — PDF 4쪽 전체 반영
   항목 49개 / 동사 66개
   form: f1 | f2 | f4 | f5a | f5b
*/
const FORMS = [
  {
    key: "f1",
    label: "1형식",
    tab: "1형식",
    structure: "주어 + 동사 (S + V)",
    abbr: "S + V",
    desc: "자동사 · 목적어 없이 문장이 완성되는 동사",
    tip: "‘무엇을’이 필요 없는 동사예요. 목적어 없이 문장이 끝나면 1형식이라고 떠올리세요.",
    example: null,
    check: "목적어 없음"
  },
  {
    key: "f2",
    label: "2형식",
    tab: "2형식",
    structure: "주어 + 동사 + 보어 (S + V + C)",
    abbr: "S + V + C",
    desc: "불완전자동사 · 보어가 주어의 상태나 성질을 설명",
    tip: "토익 포인트: 2형식의 보어 자리에는 주로 형용사가 옵니다.",
    example: null,
    check: "보어가 주어를 설명"
  },
  {
    key: "f4",
    label: "4형식",
    tab: "4형식",
    structure: "주어 + 수여동사 + 사람 + 사물 (S + V + IO + DO)",
    abbr: "S + V + IO + DO",
    desc: "사람에게 사물을 주거나 전달하는 의미",
    tip: "사람 목적어(customers)를 생략하면 3형식으로도 사용할 수 있어요.",
    example: {
      en: "The store will offer customers a discount.",
      ko: "그 가게는 고객들에게 할인을 제공할 것이다.",
      sub: "사람 목적어를 생략하면 The store will offer a discount. → 3형식으로도 사용 가능",
      audio: "audio/ex_offer.mp3"
    },
    check: "사람 + 사물"
  },
  {
    key: "f5a",
    label: "5형식(형용사)",
    tab: "5형식 · 형용사",
    structure: "주어 + 동사 + 목적어 + 목적격 보어 (S + V + O + OC)",
    abbr: "S + V + O + OC",
    desc: "목적격 보어가 목적어의 상태나 행동을 설명",
    sub: "A. 형용사 목적격 보어",
    tip: "암기: M.L.C.K.F — make · leave · consider · keep · find",
    example: {
      en: "I find him kind.",
      ko: "나는 그가 친절하다고 생각한다.",
      sub: "목적어(him) 뒤에 형용사 목적격 보어(kind)",
      audio: "audio/ex_find.mp3"
    },
    check: "목적어 + 목적격 보어"
  },
  {
    key: "f5b",
    label: "5형식(to부정사)",
    tab: "5형식 · to부정사",
    structure: "주어 + 동사 + 목적어 + 목적격 보어 (S + V + O + OC)",
    abbr: "S + V + O + OC",
    desc: "목적격 보어가 목적어의 상태나 행동을 설명",
    sub: "B. to부정사 목적격 보어",
    tip: "요청 · 권고 · 예상 · 가능 · 설득 — 목적어 뒤에 to부정사가 오는 동사들이에요.",
    example: null,
    check: "목적어 + 목적격 보어"
  }
];

const FORM_MAP = {};
FORMS.forEach(f => { FORM_MAP[f.key] = f; });

const VERBS = [
  /* ───────── 1형식 · 자동사 (19항목 / 30동사) ───────── */
  { id: "f1-01", form: "f1", en: ["work"], ko: "일하다, 작동하다" },
  { id: "f1-02", form: "f1", en: ["act"], ko: "행동하다, 작용하다" },
  { id: "f1-03", form: "f1", en: ["function"], ko: "기능하다" },
  { id: "f1-04", form: "f1", en: ["happen", "take place", "occur"], ko: "발생하다, 일어나다" },
  { id: "f1-05", form: "f1", en: ["emerge"], ko: "나타나다, 출현하다" },
  { id: "f1-06", form: "f1", en: ["arise"], ko: "발생하다, 생겨나다" },
  { id: "f1-07", form: "f1", en: ["recur"], ko: "재발하다, 반복되다" },
  { id: "f1-08", form: "f1", en: ["appear", "disappear"], ko: "나타나다 / 사라지다", note: "2형식 appear는 ‘~처럼 보이다’라는 뜻이에요." },
  { id: "f1-09", form: "f1", en: ["go", "come"], ko: "가다 / 오다" },
  { id: "f1-10", form: "f1", en: ["proceed"], ko: "진행하다" },
  { id: "f1-11", form: "f1", en: ["arrive"], ko: "도착하다" },
  { id: "f1-12", form: "f1", en: ["commute"], ko: "통근하다" },
  { id: "f1-13", form: "f1", en: ["rise", "fall"], ko: "오르다, 상승하다 / 떨어지다, 하락하다" },
  { id: "f1-14", form: "f1", en: ["live", "reside"], ko: "살다 / 거주하다" },
  { id: "f1-15", form: "f1", en: ["exist", "stay"], ko: "존재하다 / 머무르다", note: "2형식 stay는 ‘~한 상태로 유지되다’라는 뜻이에요." },
  { id: "f1-16", form: "f1", en: ["last", "expire"], ko: "지속되다 / 만료되다, 끝나다" },
  { id: "f1-17", form: "f1", en: ["linger"], ko: "오래 남다, 지속되다" },
  { id: "f1-18", form: "f1", en: ["differ", "vary"], ko: "다르다 / 다양하다, 달라지다" },
  { id: "f1-19", form: "f1", en: ["thrive", "prosper", "flourish"], ko: "번영하다, 번성하다, 번창하다" },

  /* ───────── 2형식 · 불완전자동사 (9항목 / 9동사) ───────── */
  { id: "f2-01", form: "f2", en: ["be"], ko: "~이다, ~에 있다" },
  { id: "f2-02", form: "f2", en: ["become"], ko: "~이 되다" },
  { id: "f2-03", form: "f2", en: ["remain"], ko: "여전히 ~이다, 남다" },
  { id: "f2-04", form: "f2", en: ["seem"], ko: "~처럼 보이다" },
  { id: "f2-05", form: "f2", en: ["look"], ko: "~처럼 보이다" },
  { id: "f2-06", form: "f2", en: ["feel"], ko: "~하게 느껴지다" },
  { id: "f2-07", form: "f2", en: ["stay"], ko: "~한 상태로 유지되다", note: "1형식 stay는 ‘머무르다’라는 뜻이에요." },
  { id: "f2-08", form: "f2", en: ["appear"], ko: "~처럼 보이다", note: "1형식 appear는 ‘나타나다’라는 뜻이에요." },
  { id: "f2-09", form: "f2", en: ["prove"], ko: "~임이 판명되다" },

  /* ───────── 4형식 · 수여동사 (10항목 / 10동사) ───────── */
  { id: "f4-01", form: "f4", en: ["give"], ko: "주다" },
  { id: "f4-02", form: "f4", en: ["send"], ko: "보내다" },
  { id: "f4-03", form: "f4", en: ["offer"], ko: "제공하다, 제안하다" },
  { id: "f4-04", form: "f4", en: ["lend"], ko: "빌려주다" },
  { id: "f4-05", form: "f4", en: ["show"], ko: "보여주다" },
  { id: "f4-06", form: "f4", en: ["award"], ko: "수여하다" },
  { id: "f4-07", form: "f4", en: ["grant"], ko: "허가하다, 주다" },
  { id: "f4-08", form: "f4", en: ["win"], ko: "얻어내다, 획득하다" },
  { id: "f4-09", form: "f4", en: ["assign"], ko: "할당하다, 배정하다" },
  { id: "f4-10", form: "f4", en: ["issue"], ko: "발급하다, 발행하다" },

  /* ───────── 5형식 A · 형용사 목적격 보어 (5항목 / 5동사) ───────── */
  { id: "f5a-01", form: "f5a", en: ["make"], ko: "만들다" },
  { id: "f5a-02", form: "f5a", en: ["leave"], ko: "~한 상태로 두다" },
  { id: "f5a-03", form: "f5a", en: ["consider"], ko: "~라고 여기다, 생각하다" },
  { id: "f5a-04", form: "f5a", en: ["keep"], ko: "~한 상태로 유지하다" },
  { id: "f5a-05", form: "f5a", en: ["find"], ko: "~라고 생각하다, 알아내다" },

  /* ───────── 5형식 B · to부정사 목적격 보어 (6항목 / 12동사) ───────── */
  { id: "f5b-01", form: "f5b", cat: "요청하다", en: ["ask", "request", "require"], ko: "요청하다, 부탁하다 / 요청하다 / 요구하다" },
  { id: "f5b-02", form: "f5b", cat: "권고하다", en: ["encourage", "advise"], ko: "격려하다 / 조언하다" },
  { id: "f5b-03", form: "f5b", cat: "권고하다", en: ["invite", "urge"], ko: "초대하다 / 촉구하다" },
  { id: "f5b-04", form: "f5b", cat: "예상하다", en: ["expect"], ko: "기대하다, 예상하다" },
  { id: "f5b-05", form: "f5b", cat: "가능하게 하다", en: ["allow", "permit", "enable"], ko: "허락하다 / 허가하다 / 가능하게 하다" },
  { id: "f5b-06", form: "f5b", cat: "설득하다", en: ["persuade"], ko: "설득하다" }
];

/* 마지막 암기 체크 (PDF 4쪽) */
const FINAL_CHECK = [
  { form: "f1", label: "1형식", point: "목적어 없음" },
  { form: "f2", label: "2형식", point: "보어가 주어를 설명" },
  { form: "f4", label: "4형식", point: "사람 + 사물" },
  { form: "f5a", label: "5형식", point: "목적어 + 목적격 보어" }
];
