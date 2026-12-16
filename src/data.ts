// 데모용 예시 데이터. 기관·업체 이름과 숫자는 모두 예시다.
// 실제 서비스에서는 나라장터 입찰공고·낙찰정보 API와 첨부파일 AI 요약으로 채운다.
// 원칙: 같은 숫자는 한 곳(이 파일)에서만 정하고, 화면은 여기서 계산해 쓴다.

export type Verdict = '충족' | '확인 필요' | '미충족';
// 공고 단위 자격 판정 4단계 (PRD v1.4)
export type Judge = '참가 가능' | '공동수급' | '업종 문의' | '참가 불가';
// 시장 구분: 관내(우리 군 발주·3~4곳) / 도 단위 지역입찰(10~15곳) / 다른 시·군 관내(참가 불가)
export type Market = '관내' | '도 단위' | '다른 시·군 관내';

export type Check = {item: string; verdict: Verdict; why: string};
export type SummaryRow = {k: string; v: string; src: string};
export type Attach = {kind: string; name: string};
export type Change = {at: string; item: string; before: string; after: string};
export type PhoneItem = {item: string; status: '확인됨' | '전화 확인' | '해당 없음'; detail: string};

// ---------------------------------------------------------------------------
// 오늘 (데모 기준일) · 날짜 계산
// ---------------------------------------------------------------------------
export const TODAY = {y: 2026, m: 12, d: 1, label: '12월 1일 화요일', collected: '14:40'};
const dayNum = (y: number, m: number, d: number) => Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
/** 'YYYY.MM.DD' 까지 남은 날 수 */
export function daysLeft(ymd: string): number {
  const [y, m, d] = ymd.split('.').map(Number);
  return dayNum(y, m, d) - dayNum(TODAY.y, TODAY.m, TODAY.d);
}

export const won = (n: number) =>
  n >= 100_000_000
    ? `${Math.floor(n / 100_000_000)}억 ${Math.round((n % 100_000_000) / 10_000).toLocaleString()}만 원`
    : `${Math.round(n / 10_000).toLocaleString()}만 원`;
/** 만 원 단위 소수 첫째 자리: 41,836,000 → '4,183.6만 원' */
export const man1 = (n: number) => `${(n / 10_000).toLocaleString('ko-KR', {minimumFractionDigits: 1, maximumFractionDigits: 1})}만 원`;
const pct1 = (k: number, n: number) => (n ? ((k / n) * 100).toFixed(1) : '0.0');

// ---------------------------------------------------------------------------
// 발주처 (한 원본 — 분석 표·공고 상세 '이 발주처'·브리핑·알림이 모두 여기서 읽는다). 기간은 최근 5년.
// ---------------------------------------------------------------------------
export type AgencyStat = {
  name: string;
  market: Market;
  notices5y: number; // 최근 5년 관련 공고
  avg5y: number; // 5년 평균 참여 업체 수
  top: string; // 최종 낙찰 많은 업체
  topWinner: string;
  second: [number, number]; // 차순위 낙찰 [건, 전체]
  rebid?: [number, number]; // 재투찰률(도 단위만): 최종 낙찰 업체가 다음 비슷한 공고에 다시 들어온 [건, 전체]
  mine: string;
};
export const AG: Record<string, AgencyStat> = {
  해솔군: {name: '해솔군', market: '관내', notices5y: 68, avg5y: 3.4, top: 'A업체 21 · 우리 18 · C업체 11', topWinner: 'A업체 (21회)', second: [3, 68], mine: '1순위 18회'},
  남빛군: {name: '남빛군', market: '관내', notices5y: 15, avg5y: 2.8, top: 'C업체 5 · 우리 3 · A업체 3', topWinner: 'C업체 (5회)', second: [0, 15], mine: '1순위 3회'},
  바람시: {name: '바람시', market: '도 단위', notices5y: 36, avg5y: 11.6, top: 'B업체 6 · D업체 4', topWinner: 'B업체 (6회)', second: [3, 36], rebid: [4, 6], mine: '1순위 1회'},
  모래군: {name: '모래군', market: '도 단위', notices5y: 24, avg5y: 10.4, top: 'E업체 5', topWinner: 'E업체 (5회)', second: [2, 24], rebid: [1, 5], mine: '참여 없음'},
  '○○도청': {name: '○○도청', market: '도 단위', notices5y: 14, avg5y: 13.8, top: 'F업체 3 · B업체 2', topWinner: 'F업체 (3회)', second: [1, 14], rebid: [5, 6], mine: '1순위 0회'},
  청솔군: {name: '청솔군', market: '다른 시·군 관내', notices5y: 6, avg5y: 4.0, top: '-', topWinner: '-', second: [0, 6], mine: '참가 자격 없음'},
  '○○교육지원청': {name: '○○교육지원청', market: '도 단위', notices5y: 3, avg5y: 5.0, top: '-', topWinner: '-', second: [0, 3], mine: '참가 자격 없음'},
};
export const secondText = (a: AgencyStat) => `${a.second[0]}/${a.second[1]}건 (${pct1(a.second[0], a.second[1])}%)`;
export const rebidText = (a: AgencyStat) =>
  a.market !== '도 단위' ? '관내는 표시 안 함 (단골 업체가 늘 참여)' : a.rebid ? `${Math.round((a.rebid[0] / a.rebid[1]) * 100)}% (${a.rebid[0]}/${a.rebid[1]})${a.rebid[0] / a.rebid[1] < 0.4 ? ' — 낮음' : ''}` : '표본 부족';
/** 도 단위 전체 차순위 낙찰 비율 */
export const DO_SECOND = (() => {
  const xs = Object.values(AG).filter(a => a.market === '도 단위' && a.top !== '-');
  const k = xs.reduce((p, a) => p + a.second[0], 0);
  const n = xs.reduce((p, a) => p + a.second[1], 0);
  return `${pct1(k, n)}% (${n}건 중 ${k}건)`;
})();

// ---------------------------------------------------------------------------
// 공고
// ---------------------------------------------------------------------------
export type Notice = {
  id: string;
  title: string;
  ag: string; // AG 키
  agency: string; // 표시용
  market: Market;
  method: string; // 계약방법
  posted: string;
  base: number; // 기초금액(원)
  lowerRate: number; // 낙찰하한율(%)
  tons: number | null; // 톤 단위 과업량 (톤당 단가 계산용)
  qty: string; // 과업량 표시
  perTonNote?: string;
  perTonLevel: '높음' | '보통' | '낮음' | null; // 비슷한 공고 대비 (2차)
  deadline: string;
  dday: number;
  opening: string;
  verdict: Judge;
  oneLine: string;
  screening: string; // 적격심사 대상·기준
  deposit?: string; // 입찰보증금 사전 납부 (있을 때만) — 도 단위는 위, 관내는 아래
  joint?: string; // 공동수급 짝 업종
  isNew?: boolean;
  joined?: '참가 신청' | '투찰 완료'; // 참여 공고 (일정·개찰 알림 기준)
  checks: Check[];
  summary: SummaryRow[]; // 금액·톤당 단가 줄은 화면에서 계산해 앞에 붙인다
  specials: string[];
  papers: string[];
  attachments: Attach[];
  changes: Change[];
  history?: string; // 작년에 누가 땄나 · 직전 수행사
  preDeadlines?: {k: string; v: string}[]; // 투찰보다 먼저인 마감
  phone?: PhoneItem[]; // 발주처에 전화로 물어볼 것
  excludeReason?: string; // 참가 불가 이유(아침 요약용)
};

/** 톤당 단가 = 기초금액 × 그 공고 낙찰하한율 ÷ 과업량(톤). 사정률 0, A값 무시라 '약'. 모든 화면이 이 함수만 쓴다. */
export const perTon = (n: Pick<Notice, 'base' | 'lowerRate' | 'tons'>) => (n.tons ? (n.base * n.lowerRate) / 100 / n.tons : null);
export const perTonText = (n: Notice) => {
  const v = perTon(n);
  return v ? `약 ${(v / 10_000).toFixed(1)}만 원` : '계산 불가 (톤 단위 아님)';
};
export const perTonFormula = (n: Notice) => (n.tons ? `${won(n.base)} × ${n.lowerRate}% ÷ ${n.tons}톤` : '');
export const amountLine = (n: Notice) => `기초금액 ${won(n.base)}(부가세 포함) · 낙찰하한율 ${n.lowerRate}%`;

export const NOTICES: Notice[] = [
  {
    id: 'n1',
    title: '2027년 해양쓰레기 정화사업 ○○읍 폐기물처리 용역',
    ag: '해솔군',
    agency: '○○도 해솔군',
    market: '관내',
    method: '소액수의견적 · 지역제한(해솔군)',
    posted: '11.30 (월) 14:33',
    base: 50_000_000,
    lowerRate: 88,
    tons: 125,
    qty: '폐합성수지 125톤 · 발포수지 150㎥',
    perTonNote: '발포수지 150㎥ 포함 금액이라 실제 톤당 단가는 더 낮음',
    perTonLevel: '보통',
    deadline: '12.04 (금) 12:00',
    dday: 3,
    opening: '12.04 (금) 13:00',
    verdict: '참가 가능',
    joined: '참가 신청',
    oneLine: '○○면 해안 해양쓰레기 상차·운반·처리, 45일. 섬 지역이라 해상 운송 여부 확인 필요.',
    screening: '대상 아님 (소액수의견적)',
    deposit: '입찰금액의 5% 이상, 투찰 마감 전날 18:00까지 현금 납부 [공고서 9항]',
    isNew: true,
    checks: [
      {item: '소재지(해솔군)', verdict: '충족', why: '본점 소재지 일치'},
      {item: '처리업 허가', verdict: '충족', why: '보유 처리업 허가 — 허용 업종 3개 중 1개'},
      {item: '수집·운반업 허가', verdict: '충족', why: '수집·운반업 허가 보유'},
      {item: '처리 품목', verdict: '확인 필요', why: '혼합 폐기물 — 허가증 처리 품목 확인'},
      {item: '장비·처리능력', verdict: '충족', why: '공고 조건 없음 · 125톤은 약 4일분'},
    ],
    summary: [
      {k: '계량', v: '관내 공인계량소, 감독관 확인 후 계측. 계량 비용 업체 부담', src: '과업지시서'},
      {k: '과업 기간', v: '착수일부터 45일 (수거·운반 40일, 처리 45일)', src: '과업지시서'},
      {k: '위치', v: '○○면 일원 해안 (섬 지역 — 해상 운송 확인)', src: '과업지시서'},
      {k: '설계 단가', v: '설계내역서가 빈 파일 — 문서에 없음', src: '설계서'},
    ],
    specials: ['현장대리인 과업기간 내내 상주', '입찰 전 성상 확인 필수 — 계약 후 이의 불가', '반입장소 변경으로 운반거리가 늘어도 정산 없음', '하도급 금지 · 대금 청구 시 지역개발공채 2.5%'],
    papers: ['계약 7일 이내 착수계·예정공정표·현장대리인 선임계', '안전보건관리 준수 서약서(대표자 서명)', '대금 청구 시 사진·인계서·계량증명서'],
    phone: [
      {item: '현장 암롤박스 비치·규격', status: '전화 확인', detail: '현장 적치장에 암롤박스를 두는지, 10루베/30루베인지 문서에 없음'},
      {item: '계량 방식·장소·비용', status: '확인됨', detail: '관내 공인계량소, 수수료 업체 부담 [과업지시서]'},
      {item: '처리 품목·성상', status: '전화 확인', detail: '혼합 비율, 발포수지 150㎥ 포함 여부'},
      {item: '반출 일정·작업 시간', status: '전화 확인', detail: '45일 안에 언제부터 반출 가능한지, 주말 작업 여부'},
      {item: '섬 지역 배편·항만료', status: '전화 확인', detail: '도선비·항만료가 설계에 들어갔는지(설계서 표 비어 있음)'},
      {item: '차량 진입 톤수', status: '확인됨', detail: '현장 진입로 25톤 가능 [과업지시서 위치도]'},
    ],
    attachments: [
      {kind: '공고서', name: '(수의견적) 해양쓰레기 정화사업 ○○읍 폐기물처리 용역.pdf'},
      {kind: '과업지시서', name: '해양쓰레기 정화사업 과업지시서(○○읍).hwpx'},
      {kind: '설계서', name: '폐기물처리 설계내역서(○○읍).xlsx'},
    ],
    changes: [],
    history: '작년 같은 사업(4차): 우리 회사 1순위 · 직전 3회 수행사 A업체 → 우리 → 우리',
    preDeadlines: [
      {k: '투찰 개시', v: '12.02 (수) 12:00'},
      {k: '입찰참가자격 등록', v: '12.02 (수) 18:00'},
      {k: '공동수급협정서 제출', v: '12.02 (수) 18:00'},
    ],
  },
  {
    id: 'n2',
    title: '해안가 폐어구 집중수거 처리 용역',
    ag: '바람시',
    agency: '○○도 바람시',
    market: '도 단위',
    method: '일반경쟁 · 지역제한(○○도)',
    posted: '11.30 (월) 10:12',
    base: 126_500_000,
    lowerRate: 87.745,
    tons: 230,
    qty: '폐어구·폐스티로폼 230톤',
    perTonLevel: '높음',
    deadline: '12.08 (화) 10:00',
    dday: 7,
    opening: '12.08 (화) 11:00',
    verdict: '참가 가능',
    screening: '대상 · ○○도 일반용역 적격심사 세부기준',
    deposit: '입찰금액의 5% 이상, 개찰 전일 18:00까지 현금 납부 [입찰공고문 7항]',
    oneLine: '바람시 해안가 5개 구역 폐어구 수거·처리, 60일. 집게차 2대 이상 투입 조건.',
    isNew: true,
    checks: [
      {item: '지역(○○도)', verdict: '충족', why: '○○도 소재'},
      {item: '처리업 허가', verdict: '충족', why: '보유 처리업 허가 일치'},
      {item: '수집·운반업 허가', verdict: '충족', why: '수집·운반업 허가 보유'},
      {item: '장비', verdict: '충족', why: '집게차 2대 이상 — 보유 5대'},
      {item: '허용보관량', verdict: '충족', why: '200톤 이상 — 보유 500톤'},
    ],
    summary: [
      {k: '설계 내역', v: '수거·운반·처리 단가가 나눠 적혀 있음 — 원문 확인', src: '설계서'},
      {k: '계량', v: '업체 사업장 계량대 사용 가능, 감독관 입회', src: '과업지시서'},
      {k: '과업 기간', v: '착수일부터 60일', src: '공고서'},
      {k: '위치', v: '바람시 해안 5개 구역 (육지)', src: '과업지시서'},
    ],
    specials: ['집게차 2대 이상 현장 투입', '허용보관량 200톤 이상', '주 1회 작업일지 제출'],
    papers: ['실적증명서(최근 3년 해양쓰레기 처리)', '장비 보유 확인서'],
    phone: [
      {item: '현장 암롤박스 비치·규격', status: '전화 확인', detail: '5개 구역마다 적치장을 따로 두는지 문서에 없음'},
      {item: '계량 방식·장소·비용', status: '확인됨', detail: '업체 사업장 계량대 사용 가능 [과업지시서]'},
      {item: '처리 품목·성상', status: '확인됨', detail: '폐어구·폐스티로폼 [과업지시서 2항]'},
      {item: '반출 일정·작업 시간', status: '전화 확인', detail: '구역별 작업 순서를 업체가 정하는지'},
      {item: '섬 지역 배편·항만료', status: '해당 없음', detail: '육지 현장'},
      {item: '차량 진입 톤수', status: '전화 확인', detail: '3구역 진입로 폭이 문서에 없음'},
    ],
    attachments: [
      {kind: '공고서', name: '입찰공고문.hwpx'},
      {kind: '과업지시서', name: '폐어구 집중수거 과업지시서.hwpx'},
      {kind: '설계서', name: '설계내역서.xlsx'},
    ],
    changes: [{at: '12.01 09:40', item: '개찰일시', before: '12.07 11:00', after: '12.08 11:00'}],
  },
  {
    id: 'n3',
    title: '○○항 침적쓰레기 수거 처리 용역',
    ag: '남빛군',
    agency: '○○도 남빛군',
    market: '관내',
    method: '소액수의견적 · 지역제한(남빛군·해솔군)',
    posted: '11.29 (일) 16:05',
    base: 31_900_000,
    lowerRate: 88,
    tons: 85,
    qty: '침적쓰레기 85톤',
    perTonLevel: '낮음',
    deadline: '12.03 (목) 10:00',
    dday: 2,
    opening: '12.03 (목) 11:00',
    verdict: '공동수급',
    joined: '투찰 완료',
    joint: '중간처분업(소각) 업체가 대표사, 우리는 수집·운반 분담',
    screening: '대상 아님 (소액수의견적)',
    oneLine: '항내 침적쓰레기 인양·소각 처리, 45일. 소각 처분업 필수 — 공동수급으로만 참여 가능.',
    checks: [
      {item: '지역', verdict: '충족', why: '해솔군 포함'},
      {item: '주 업종(재활용업)', verdict: '미충족', why: '참가자격에 없음 — 소각 처분업 필수, 수집·운반업은 공동수급 구성원으로만'},
      {item: '수집·운반업 허가', verdict: '충족', why: '보유'},
      {item: '장비', verdict: '충족', why: '조건 없음 (인양 선박은 발주처 제공)'},
    ],
    summary: [
      {k: '계량', v: '발주처 지정 공인계량소(○○읍, 편도 약 40km)', src: '과업지시서'},
      {k: '과업 기간', v: '착수일부터 45일', src: '공고서'},
      {k: '위치', v: '○○항 항내 (육지 접안)', src: '과업지시서'},
    ],
    specials: ['인양은 발주처 선박, 업체는 육상 운반·처리', '계량소 지정 — 운반 거리 고려'],
    papers: ['착수계·현장대리인 선임계', '공동수급협정서(대표사 날인)'],
    phone: [
      {item: '공동수급 대표사', status: '전화 확인', detail: '소각 처분업 업체와 지분 비율을 정했는지 — 발주처 아닌 대표사에 확인'},
      {item: '계량 방식·장소·비용', status: '확인됨', detail: '지정 공인계량소 [과업지시서]'},
      {item: '차량 진입 톤수', status: '확인됨', detail: '항 접안부 25톤 가능 [과업지시서]'},
    ],
    attachments: [
      {kind: '공고서', name: '공고문.pdf'},
      {kind: '과업지시서', name: '과업지시서.hwpx'},
    ],
    changes: [],
  },
  {
    id: 'n4',
    title: '○○도서관 리모델링 폐콘크리트 처리 용역',
    ag: '청솔군',
    agency: '○○도 청솔군',
    market: '다른 시·군 관내',
    method: '소액수의견적 · 지역제한(청솔군)',
    posted: '11.29 (일) 11:20',
    base: 35_000_000,
    lowerRate: 88,
    tons: 320,
    qty: '폐콘크리트·폐아스콘 320톤',
    perTonLevel: null,
    deadline: '12.07 (월) 10:00',
    dday: 6,
    opening: '12.07 (월) 11:00',
    verdict: '참가 불가',
    excludeReason: '소재지 제한',
    screening: '대상 아님 (소액수의견적)',
    oneLine: '폐콘크리트 운반·처리. 청솔군 소재 + 허가 품목 밖 — 참가 불가.',
    checks: [
      {item: '소재지(청솔군)', verdict: '미충족', why: '본점 소재지 다름'},
      {item: '처리 품목', verdict: '미충족', why: '폐콘크리트·폐아스콘 — 허가 영업대상 품목 밖'},
    ],
    summary: [],
    specials: [],
    papers: [],
    attachments: [{kind: '공고서', name: '공고문.hwpx'}],
    changes: [],
  },
  {
    id: 'n5',
    title: '하천 정비 폐목재·폐합성수지 처리 용역',
    ag: '모래군',
    agency: '○○도 모래군',
    market: '도 단위',
    method: '일반경쟁 · 지역제한(○○도) · 건설폐기물 중간처리업',
    posted: '11.30 (월) 13:05',
    base: 22_000_000,
    lowerRate: 88,
    tons: 60,
    qty: '폐목재·폐합성수지 60톤',
    perTonLevel: '보통',
    deadline: '12.08 (화) 14:00',
    dday: 7,
    opening: '12.08 (화) 15:00',
    verdict: '업종 문의',
    screening: '대상 · ○○도 일반용역 적격심사 세부기준',
    oneLine: '하천 정비 중 나온 폐목재·폐합성수지 운반·처리, 30일. 참가자격이 건설폐기물 중간처리업만 — 품목은 우리 허가 안이라 발주처에 물어볼 여지가 있어요.',
    isNew: true,
    checks: [
      {item: '지역(○○도)', verdict: '충족', why: '○○도 소재'},
      {item: '주 업종(재활용업)', verdict: '미충족', why: '참가자격에 건설폐기물 중간처리업만 적혀 있음'},
      {item: '처리 품목', verdict: '충족', why: '폐목재·폐합성수지 — 허가 영업대상 품목 안'},
      {item: '수집·운반업 허가', verdict: '충족', why: '보유'},
      {item: '장비', verdict: '충족', why: '조건 없음'},
    ],
    summary: [
      {k: '과업 기간', v: '착수일부터 30일', src: '공고서'},
      {k: '위치', v: '모래군 ○○천 정비 구간 (육지)', src: '과업지시서'},
      {k: '계량', v: '문서에 없음', src: '과업지시서'},
    ],
    specials: ['참가자격: 건설폐기물 중간처리업 등록 업체', '처리 품목은 폐목재·폐합성수지(건설 현장 폐기물 아님)'],
    papers: ['처리업 허가증 사본'],
    phone: [
      {item: '재활용업 참가 가능 여부', status: '전화 확인', detail: '품목이 폐목재·폐합성수지라 재활용업으로도 처리할 수 있는지. 재공고로 재활용업이 추가되면 ‘참가 가능’으로 바뀌었다고 알려드려요'},
      {item: '계량 방식·장소·비용', status: '전화 확인', detail: '문서에 없음'},
      {item: '처리 품목·성상', status: '확인됨', detail: '폐목재·폐합성수지, 흙 섞임 적음 [과업지시서]'},
      {item: '차량 진입 톤수', status: '전화 확인', detail: '하천 둔치 진입로 톤수 문서에 없음'},
    ],
    attachments: [
      {kind: '공고서', name: '입찰공고문.pdf'},
      {kind: '과업지시서', name: '하천 정비 폐기물 처리 과업지시서.hwpx'},
    ],
    changes: [],
  },
  {
    id: 'n6',
    title: '석면해체 지정폐기물 처리 용역',
    ag: '○○교육지원청',
    agency: '○○도 ○○교육지원청',
    market: '도 단위',
    method: '소액수의견적 · 지역제한(○○도)',
    posted: '11.28 (토) 09:10',
    base: 18_400_000,
    lowerRate: 88,
    tons: null,
    qty: '석면 슬레이트 1식',
    perTonLevel: null,
    deadline: '12.04 (금) 10:00',
    dday: 3,
    opening: '12.04 (금) 11:00',
    verdict: '참가 불가',
    excludeReason: '허가 품목 밖(지정폐기물)',
    screening: '대상 아님 (소액수의견적)',
    oneLine: '학교 석면 슬레이트 해체 후 지정폐기물 처리. 허가 품목 밖 — 참가 불가.',
    checks: [
      {item: '지역(○○도)', verdict: '충족', why: '○○도 소재'},
      {item: '처리 품목', verdict: '미충족', why: '지정폐기물(석면) — 허가 영업대상 품목 밖'},
    ],
    summary: [],
    specials: [],
    papers: [],
    attachments: [{kind: '공고서', name: '공고문.pdf'}],
    changes: [],
  },
];

/** 판정별 개수 — 오늘 화면·맞춤 공고 탭·아침 요약이 모두 이걸 센다 */
export const countBy = (v: Judge) => NOTICES.filter(n => n.verdict === v).length;
export const ACTIVE = NOTICES.filter(n => n.verdict !== '참가 불가');
export const NEW_COUNT = NOTICES.filter(n => n.isNew).length;
export const noticeById = (id: string) => NOTICES.find(n => n.id === id);
const short = (n: Notice) => n.title.replace(/ 처리 용역$| 용역$/, '').replace(/^2027년 /, '');
const dd = (n: Notice) => `D-${n.dday}`;

// ---------------------------------------------------------------------------
// ○○리 해안 정화 용역 (개찰 → 최종 낙찰) — 알림·투찰 기록·진행 보드·오늘·낙찰 정보가 모두 이 값을 쓴다
// 하한가 = 예정가격 × 하한율, 투찰률 = 투찰금액 ÷ 예정가격
// ---------------------------------------------------------------------------
export const RI = (() => {
  const base = 47_620_000;
  const s = 99.82; // 예정가격 ÷ 기초금액 (사정률 -0.1800)
  const rate = 88;
  const plan = Math.round((base * s) / 100);
  const lower = Math.ceil((plan * rate) / 100);
  const raw = [
    {corp: 'A업체', amt: 41_836_000},
    {corp: '우리 회사', amt: 41_887_000},
    {corp: 'C업체', amt: 41_950_000},
    {corp: 'D업체', amt: 41_800_000},
  ];
  const valid = raw.filter(b => b.amt >= lower).sort((p, q) => p.amt - q.amt);
  const bids = raw.map(b => ({...b, rank: b.amt >= lower ? valid.indexOf(b) + 1 : null, bidRate: (b.amt / plan) * 100}));
  const first = valid[0];
  const ours = bids.find(b => b.corp === '우리 회사')!;
  const nearMiss = bids.filter(b => b.rank === null && (lower - b.amt) / lower <= 0.001);
  return {
    title: '○○리 해안 정화 폐기물처리 용역',
    agency: '해솔군',
    date: '11.30',
    opening: '11.30 (월) 11:00',
    base,
    s,
    rate,
    plan,
    lower,
    bids,
    first,
    firstRate: (first.amt / plan) * 100,
    ours,
    gapPct: ((ours.amt / first.amt - 1) * 100).toFixed(2),
    gapWon: ours.amt - first.amt,
    nearMiss,
    finalWinner: '우리 회사',
    finalAt: '12.01 (화) 10:15',
    finalReason: '1순위 업체 적격심사 서류 미제출',
    contractDue: '12/09',
  };
})();

// ---------------------------------------------------------------------------
// 나의 투찰 기록 (최근 12개월 집계 + 최근 건)
// ---------------------------------------------------------------------------
export type MyBid = {
  id: string;
  date: string;
  title: string;
  agency: string;
  bidders: number;
  rank: string;
  gap: string;
  result: '1순위' | '차순위 낙찰' | '탈락' | '하한 미달';
  memo: string;
};
export const MY_BIDS: MyBid[] = [
  {id: 'b1', date: RI.date, title: RI.title, agency: RI.agency, bidders: RI.bids.length, rank: `${RI.ours.rank}위`, gap: `+${RI.gapPct}%`, result: '차순위 낙찰', memo: `${RI.finalReason} → 최종 낙찰`},
  {id: 'b7', date: '11.27', title: '해양쓰레기 운반 처리 용역(3차)', agency: '해솔군', bidders: 4, rank: '1위', gap: '-', result: '1순위', memo: ''},
  {id: 'b2', date: '11.24', title: '○○읍 해양쓰레기 처리 용역(4차)', agency: '해솔군', bidders: 3, rank: '1위', gap: '-', result: '1순위', memo: ''},
  {id: 'b3', date: '11.19', title: '연안 폐어구 수거 처리 용역', agency: '남빛군', bidders: 3, rank: '-', gap: '-0.31%', result: '하한 미달', memo: '예정가격이 높게 나옴'},
  {id: 'b4', date: '11.12', title: '○○도 부유쓰레기 처리 용역', agency: '해솔군', bidders: 4, rank: '3위', gap: '+0.40%', result: '탈락', memo: ''},
  {id: 'b5', date: '11.05', title: '해안 정화사업 폐기물 처리 용역', agency: '바람시', bidders: 14, rank: '6위', gap: '+0.88%', result: '탈락', memo: '경쟁 많음'},
  {id: 'b6', date: '10.28', title: '○○항 정화 폐기물처리 용역', agency: '해솔군', bidders: 3, rank: '1위', gap: '-', result: '1순위', memo: ''},
];
/** 최근 30일(11.01~) 집계 — 오늘 화면 */
export const LAST30 = (() => {
  const xs = MY_BIDS.filter(b => Number(b.date.slice(0, 2)) >= 11);
  return {bids: xs.length, wins: xs.filter(b => b.result === '1순위').length, second: xs.filter(b => b.result === '차순위 낙찰').length};
})();

// 성적표 · 투찰 집계 (최근 12개월, 관내/도 단위 따로) — 분석·브리핑·투찰 기록이 같은 값을 쓴다
export const SCORE: Record<'관내' | '도 단위', {period: string; n: number; actual: number; gap: number; mean: number}> = {
  관내: {period: '최근 12개월', n: 65, actual: 21, gap: 13, mean: 10},
  '도 단위': {period: '최근 12개월', n: 47, actual: 7, gap: 4, mean: 2},
};
export const MY_STATS = {
  period: '최근 12개월',
  bids: SCORE['관내'].n + SCORE['도 단위'].n,
  wins: SCORE['관내'].actual + SCORE['도 단위'].actual,
  near: {관내: 6, '도 단위': 3},
  miss: {관내: 18, '도 단위': 13},
  missed: {관내: 1, '도 단위': 3}, // 놓친 공고(자격 충족) — 2차
  prevYearBids: 96,
};
export const winRate = (k: number, n: number) => ((k / n) * 100).toFixed(1);
/** 공평한 몫 = 1 ÷ 평균 참여 수 (관내 대표 발주처 5년 평균) */
export const FAIR_GWAN = (100 / AG['해솔군'].avg5y).toFixed(1);

// ---------------------------------------------------------------------------
// 디스코드 알림 (시간순으로 정렬해 보여준다)
// ---------------------------------------------------------------------------
export type Alert = {
  id: string;
  channel: '#새공고' | '#마감임박' | '#개찰결과' | '#리포트';
  ts: string; // 정렬용 'MM.DD HH:MM'
  kind: '새 공고' | '정정' | '취소' | '개찰 결과' | '최종 낙찰' | '기초금액 발표' | '아침 요약' | '경쟁 업체 낙찰' | '마감 겹침' | '마감 임박';
  phase2?: boolean;
  title: string;
  lines: string[];
  noticeId?: string;
  action?: {label: string; to: string};
};
const byId = (id: string) => noticeById(id)!;
const n1 = byId('n1');
const n2 = byId('n2');
const n3 = byId('n3');
const n5 = byId('n5');
const listOf = (v: Judge, f: (n: Notice) => string) =>
  NOTICES.filter(n => n.verdict === v)
    .map(f)
    .join(' · ');

export const ALERTS_RAW: Alert[] = [
  {
    id: 'a0',
    channel: '#새공고',
    ts: '12.01 08:00',
    kind: '아침 요약',
    title: `진행 중 맞춤 공고 ${NOTICES.length}건 (새 공고 ${NEW_COUNT}건)`,
    lines: [
      `✅ 참가 가능 ${countBy('참가 가능')}건: ${listOf('참가 가능', n => `${short(n)}(${n.ag}, ${dd(n)}${n.deposit ? ', ⚠️ 입찰보증금 사전 납부' : ''})`)}`,
      `🤝 공동수급으로만 가능 ${countBy('공동수급')}건(참고): ${listOf('공동수급', n => `${short(n)}(${n.ag}): 소각 처분업 대표사 필요`)}`,
      `📞 업종 문의 여지 ${countBy('업종 문의')}건: ${listOf('업종 문의', n => `${short(n)}(${n.ag}): 건설폐기물 중간처리업만 요구, 품목은 허가 안`)}`,
      `⛔ 참가 불가 ${countBy('참가 불가')}건(알림 없이 여기만): ${listOf('참가 불가', n => `${n.excludeReason} 1건(${n.ag})`)}`,
      '📅 오늘 마감 없음 · 내일 참가등록 마감 1건',
    ],
  },
  {
    id: 'a2',
    channel: '#새공고',
    ts: '12.01 09:41',
    kind: '정정',
    title: n2.title,
    lines: [`${n2.changes[0].item} ${n2.changes[0].before} → ${n2.changes[0].after}`, '나머지 조건 변경 없음'],
    noticeId: 'n2',
  },
  {
    id: 'a8',
    channel: '#개찰결과',
    ts: '12.01 10:15',
    kind: '최종 낙찰',
    title: `${RI.title} 최종 낙찰 확정`,
    lines: [`🎉 우리 회사 최종 낙찰 (개찰 ${RI.ours.rank}위 → ${RI.finalReason})`, `낙찰금액 ${man1(RI.ours.amt)} · 계약 서류 제출 기한 ${RI.contractDue}`],
  },
  {
    id: 'a5',
    channel: '#새공고',
    ts: '12.01 11:20',
    kind: '기초금액 발표',
    title: n3.title,
    lines: [`기초금액 ${won(n3.base)} 발표 · 예가 범위 ±3% · 낙찰하한율 ${n3.lowerRate}%`, `투찰 마감 ${n3.deadline} (${dd(n3)})`],
    noticeId: 'n3',
    action: {label: '계산기 바로 열기', to: '/tools/n3'},
  },
  {
    id: 'a10',
    channel: '#마감임박',
    ts: '12.01 12:00',
    kind: '마감 임박',
    phase2: true,
    title: `내일 18:00 참가등록 마감 · ${short(n1)}`,
    lines: ['⏰ 입찰참가자격 등록 12/02 (수) 18:00 · 공동수급협정서 같은 시각', '설정에서 마감 임박 알림을 켰을 때 오는 모양이에요'],
    noticeId: 'n1',
  },
  {
    id: 'a3',
    channel: '#개찰결과',
    ts: '11.30 11:02',
    kind: '개찰 결과',
    title: RI.title,
    lines: [
      `내 순위 ${RI.ours.rank}위 / 참가 ${RI.bids.length}곳`,
      `1순위와 차이 ${RI.gapPct}% (약 ${(RI.gapWon / 10_000).toFixed(1)}만 원)`,
      `하한 미달 아님 · 1순위: ${RI.first.corp} (투찰률 ${RI.firstRate.toFixed(3)}%)`,
      `👀 ${RI.ours.rank}순위, 1순위 적격심사 결과 지켜볼 것 (이 발주처 최근 5년 차순위 낙찰 ${secondText(AG[RI.agency])})`,
    ],
  },
  {
    id: 'a9',
    channel: '#새공고',
    ts: '11.30 13:05',
    kind: '새 공고',
    title: `📞 ${n5.title}`,
    lines: [
      `${n5.ag} · 기초금액 ${won(n5.base)} · 톤당 단가 ${perTonText(n5)} · 마감 ${dd(n5)}`,
      '업종 문의 여지: 참가자격이 건설폐기물 중간처리업만, 처리 품목(폐목재·폐합성수지)은 허가 안',
      '☎️ 물어볼 것: 재활용업 참가 가능 여부 (재공고로 재활용업이 추가되면 다시 알려드려요)',
    ],
    noticeId: 'n5',
  },
  {
    id: 'a1',
    channel: '#새공고',
    ts: '11.30 14:34',
    kind: '새 공고',
    title: n1.title,
    lines: [
      `${n1.ag} · 기초금액 ${won(n1.base)} · 마감 ${dd(n1)} (12/04 12:00)`,
      `톤당 단가 ${perTonText(n1)} (기초금액 × 하한율 ${n1.lowerRate}% ÷ ${n1.tons}톤) · 계량: 지정 계량소, 업체 부담`,
      '기간 45일 · 위치 ○○면 해안 (섬 지역, 해상 운송 확인)',
      `자격 ✅ 참가 가능 · 적격심사 ${n1.screening} · ⚠️ 입찰보증금 사전 납부 · ☎️ 처리 품목 혼합 비율 확인`,
    ],
    noticeId: 'n1',
  },
  {
    id: 'a4',
    channel: '#새공고',
    ts: '11.30 16:20',
    kind: '취소',
    title: '○○천 하구 부유쓰레기 처리 용역',
    lines: ['발주처 사정으로 공고 취소'],
  },
  {
    id: 'a6',
    channel: '#새공고',
    ts: '11.30 17:05',
    kind: '마감 겹침',
    title: '12/08 (화) 투찰 마감 2건 겹침',
    lines: [`10:00 ${short(n2)}(${n2.ag}) · 14:00 ${short(n5)}(${n5.ag})`, '서류 준비 일정 확인'],
    phase2: true,
  },
  {
    id: 'a7',
    channel: '#개찰결과',
    ts: '11.29 11:10',
    kind: '경쟁 업체 낙찰',
    title: '관심 업체 B업체가 해솔군 공고 1순위',
    lines: ['연안 부유쓰레기 처리 용역 · 참가 5곳 · B업체 해솔군 첫 1순위', '해솔군 판 변화로 월간 리포트에 반영'],
    phase2: true,
  },
];
const tsKey = (t: string) => t.replace(/[.: ]/g, '');
/** 최신이 위로 */
export const ALERTS = [...ALERTS_RAW].sort((p, q) => tsKey(q.ts).localeCompare(tsKey(p.ts)));
export const tsLabel = (ts: string) => {
  const [md, hm] = ts.split(' ');
  const d = Number(md.split('.')[1]);
  const diff = TODAY.d - d + (md.startsWith('11.') ? 30 : 0);
  return `${diff === 0 ? '오늘' : diff === 1 ? '어제' : diff === 2 ? '그저께' : md} ${hm}`;
};

// ---------------------------------------------------------------------------
// 분석 표 (발주처·경쟁 업체·톤당 단가)
// ---------------------------------------------------------------------------
export const AGENCIES = Object.values(AG)
  .filter(a => a.market !== '다른 시·군 관내' && a.top !== '-')
  .map(a => ({
    id: a.name,
    market: a.market,
    name: a.name,
    notices: `${a.notices5y}건`,
    bidders: `${a.avg5y.toFixed(1)}곳`,
    top: a.top,
    second: secondText(a),
    rebid: a.market === '도 단위' ? rebidText(a) : '— (관내)',
    mine: a.mine,
  }));

export const RIVALS = [
  {id: 'r1', market: '관내', name: 'A업체', met: 52, regions: '해솔군·남빛군', wins: 24, trend: '2024년부터 관내 참여 늘어남'},
  {id: 'r2', market: '관내', name: 'C업체', met: 30, regions: '남빛군·해솔군', wins: 16, trend: '변화 없음'},
  {id: 'r3', market: '관내', name: 'B업체', met: 4, regions: '해솔군(올해 처음)', wins: 1, trend: '올해 처음 해솔군 참여 · 11월 첫 1순위'},
  {id: 'r4', market: '도 단위', name: 'B업체', met: 24, regions: '바람시·○○도청', wins: 8, trend: '바람시 꾸준히 참여'},
  {id: 'r5', market: '도 단위', name: 'D업체', met: 18, regions: '바람시', wins: 4, trend: '변화 없음'},
  {id: 'r6', market: '도 단위', name: 'E업체', met: 15, regions: '모래군', wins: 5, trend: '모래군 최종 낙찰 후 재참여 적음'},
  {id: 'r7', market: '도 단위', name: 'F업체', met: 9, regions: '○○도청', wins: 3, trend: '올해 참여 늘어남'},
];

// 비슷한 공고 톤당 단가(만 원, 하한율 기준) — 지난 공고 + 지금 공고(같은 함수로 계산)
const tonMan = (n: Notice) => +((perTon(n) ?? 0) / 10_000).toFixed(1);
export const PER_TON: {market: Market; name: string; v: number}[] = [
  {market: '관내', name: '해솔 9월', v: 36.3},
  {market: '관내', name: '남빛 10월', v: 32.4},
  {market: '관내', name: '해솔 10월', v: 38.7},
  {market: '관내', name: '해솔 11월', v: 34.8},
  {market: '관내', name: '해솔 12월(이번)', v: tonMan(n1)},
  {market: '관내', name: '남빛 12월(이번)', v: tonMan(n3)},
  {market: '도 단위', name: '바람 9월', v: 44.1},
  {market: '도 단위', name: '모래 10월', v: 30.5},
  {market: '도 단위', name: '도청 11월', v: 41.0},
  {market: '도 단위', name: '바람 11월', v: 46.2},
  {market: '도 단위', name: '바람 12월(이번)', v: tonMan(n2)},
  {market: '도 단위', name: '모래 12월(이번)', v: tonMan(n5)},
];

// ---------------------------------------------------------------------------
// 검색·사전규격·일정·진행 보드·낙찰 정보
// ---------------------------------------------------------------------------
export type SearchRow = {id: string; noticeId: string; title: string; agency: string; method: string; base: number; deadline: string; verdict: Judge | '-'};
export const SEARCH_ROWS: SearchRow[] = NOTICES.filter(n => n.id !== 'n4').map(n => ({
  id: `s${n.id}`,
  noticeId: n.id,
  title: n.title,
  agency: n.ag,
  method: n.method.split(' · ')[0],
  base: n.base,
  deadline: n.deadline.slice(0, 5),
  verdict: n.verdict,
}));

export type PreSpec = {id: string; stage: '발주계획' | '사전규격' | '본공고'; title: string; agency: string; when: string; note: string};
export const PRESPECS: PreSpec[] = [
  {id: 'p1', stage: '사전규격', title: '2027년 연안 해양쓰레기 수거 처리 용역', agency: '해솔군', when: '의견마감 12.04', note: '본공고 예상 12월 중순 · 작년 1순위 A업체'},
  {id: 'p2', stage: '발주계획', title: '2027년 폐어구 회수 처리 용역', agency: '바람시', when: '발주 예정 2027.02', note: '예산 1억 8천만 원 · 관심 발주처'},
  {id: 'p3', stage: '본공고', title: n3.title, agency: '남빛군', when: `${n3.deadline.slice(0, 5)} 마감`, note: '사전규격(11.20) → 본공고(11.29) 연결됨'},
];

export type Sched = {id: string; date: string; kind: '참가등록 마감' | '공동수급협정 마감' | '현장설명' | '투찰 마감' | '개찰'; noticeId: string};
const SCHEDULE_RAW: Sched[] = [
  {id: 'c1', date: '12.02 (수) 18:00', kind: '참가등록 마감', noticeId: 'n1'},
  {id: 'c2', date: n3.deadline, kind: '투찰 마감', noticeId: 'n3'},
  {id: 'c3', date: n3.opening, kind: '개찰', noticeId: 'n3'},
  {id: 'c4', date: n1.deadline, kind: '투찰 마감', noticeId: 'n1'},
  {id: 'c5', date: n1.opening, kind: '개찰', noticeId: 'n1'},
  {id: 'c6', date: '12.07 (월) 14:00', kind: '현장설명', noticeId: 'n2'},
  {id: 'c7', date: n2.deadline, kind: '투찰 마감', noticeId: 'n2'},
  {id: 'c8', date: n5.deadline, kind: '투찰 마감', noticeId: 'n5'},
  {id: 'c9', date: n2.opening, kind: '개찰', noticeId: 'n2'},
];
const schedKey = (d: string) => d.slice(0, 5) + d.slice(-5);
export const SCHEDULE = [...SCHEDULE_RAW].sort((p, q) => schedKey(p.date).localeCompare(schedKey(q.date)));
/** 기본 관심 공고 (참여 공고는 Notice.joined) */
export const DEFAULT_INTEREST = ['n2', 'n5'];

export const BOARD = (interest: string[]): {col: string; items: string[]}[] => [
  {col: '검토 중', items: NOTICES.filter(n => !n.joined && interest.includes(n.id)).map(n => n.title)},
  {col: '참가 신청', items: NOTICES.filter(n => n.joined === '참가 신청').map(n => n.title)},
  {col: '투찰 완료', items: NOTICES.filter(n => n.joined === '투찰 완료').map(n => n.title)},
  {col: '결과', items: [`${RI.title} · ${RI.ours.rank}위 → 최종 낙찰`, `${MY_BIDS[1].title} · 1순위`]},
];

export type Award = {id: string; date: string; title: string; agency: string; bidders: number; winner: string; final: string; rate: string; amount: number};
export const AWARDS: Award[] = [
  {id: 'w1', date: RI.date, title: RI.title, agency: RI.agency, bidders: RI.bids.length, winner: RI.first.corp, final: `${RI.finalWinner} (차순위)`, rate: `${RI.firstRate.toFixed(3)}%`, amount: RI.first.amt},
  {id: 'w2', date: '11.30', title: '연안 부유쓰레기 처리 용역', agency: '바람시', bidders: 13, winner: 'B업체', final: 'B업체', rate: '87.806%', amount: 92_100_000},
  {id: 'w3', date: '11.28', title: '어항 정화 폐기물처리 용역', agency: '남빛군', bidders: 3, winner: 'C업체', final: 'C업체', rate: '88.104%', amount: 27_450_000},
  {id: 'w4', date: '11.27', title: '해양쓰레기 운반 처리 용역(3차)', agency: '해솔군', bidders: 4, winner: '우리 회사', final: '우리 회사', rate: '87.955%', amount: 38_200_000},
];

export const MONTHLY_TOP = [
  {id: 't1', rank: 1, name: 'A업체', wins: 6, region: '해솔군·남빛군'},
  {id: 't2', rank: 2, name: 'B업체', wins: 3, region: '바람시'},
  {id: 't3', rank: 3, name: 'C업체', wins: 3, region: '남빛군'},
  {id: 't4', rank: 4, name: '우리 회사', wins: LAST30.wins, region: '해솔군'},
];

export const DOCS = [
  {id: 'd1', name: '폐기물 처리업 허가증', until: '2027.03.31'},
  {id: 'd2', name: '신용평가 등급확인서', until: '2026.12.20'},
  {id: 'd3', name: '영업배상 책임보험', until: '2027.06.30'},
  {id: 'd4', name: '공동인증서(사업자용)', until: '2026.12.10'},
].map(d => ({...d, left: `${daysLeft(d.until)}일`}));

export const LOWER_RATES = [
  {id: 'l1', org: '지자체 용역(일반)', range: '추정가격 2억 원 미만', rate: '88%'},
  {id: 'l2', org: '지자체 용역(일반)', range: '2억 원 이상 ~ 고시금액 미만', rate: '87.745%'},
  {id: 'l3', org: '조달청 일반용역', range: '고시금액 미만', rate: '87.745%'},
  {id: 'l4', org: '소액수의견적', range: '2인 이상 견적', rate: '88%'},
];

// ---------------------------------------------------------------------------
// 사정률 입력 (값 − 100, 소수 넷째 자리). 계산기·브리핑·분석이 같은 검사를 쓴다.
// ---------------------------------------------------------------------------
export type SjParse = {ok: true; ratio: number} | {ok: false; msg: string};
export function parseSj(raw: string): SjParse {
  const t = raw.trim().replace(/^\+/, '');
  if (t === '') return {ok: false, msg: '값을 넣어 주세요. 예: -0.5234'};
  if (!/^-?(\d+(\.\d*)?|\.\d+)$/.test(t)) return {ok: false, msg: '숫자로만 넣어 주세요. 예: -0.5234'};
  const v = Number(t);
  if (v < -3 || v > 3) return {ok: false, msg: '100을 뺀 값으로 넣어 주세요. 예: 99.4766 → -0.5234 (−3 ~ +3 사이)'};
  return {ok: true, ratio: 100 + v};
}
/** 사정률 표기: (값 − 100)을 소수 넷째 자리로. 99.4766 → -0.5234 */
export function sj4(v: number): string {
  const dlt = v - 100;
  return (Math.abs(dlt) < 0.00005 ? 0 : dlt).toFixed(4);
}

// ---------------------------------------------------------------------------
// 입찰 브리핑 (2차) — 발주처별 가상 과거 20건. 관내(3~4곳) / 도 단위(10~15곳) 따로.
// 업체 값 x = 투찰금액 ÷ (기초금액 × 하한율), 1순위 = x ≥ 예가 s 중 가장 작은 x
// ---------------------------------------------------------------------------
function rng(seed: number) {
  let t = seed;
  return () => {
    t = (t * 1664525 + 1013904223) % 4294967296;
    return t / 4294967296;
  };
}
export type PastAuction = {date: string; s: number; bids: {corp: string; x: number}[]};
type Spec = {corp: string; m: number; w: number; p: number; from?: number};

function makePast(seed: number, specs: Spec[], sMid: number, minBids: number): PastAuction[] {
  const R = rng(seed);
  return Array.from({length: 20}, (_, i) => {
    const s = sMid - 0.2 + (i / 19) * 0.4 + (R() - 0.5) * 0.9;
    let bids = specs
      .filter(sp => (sp.from ?? 0) <= i && R() < sp.p)
      .map(sp => ({corp: sp.corp, x: +(sp.m + (R() - 0.5) * 2 * sp.w).toFixed(4)}));
    // 너무 적게 들어온 회차는 단골부터 채운다
    for (const sp of specs) {
      if (bids.length >= minBids) break;
      if ((sp.from ?? 0) <= i && !bids.some(b => b.corp === sp.corp)) bids = [...bids, {corp: sp.corp, x: +(sp.m + (R() - 0.5) * 2 * sp.w).toFixed(4)}];
    }
    const month = 1 + Math.floor(i / 2);
    return {date: `2026.${String(month).padStart(2, '0')}`, s: +s.toFixed(4), bids};
  });
}
const OCC = (seed: number, count: number, p: number): Spec[] => {
  const R = rng(seed);
  return Array.from({length: count}, (_, k) => ({corp: `기타 업체 ${String(k + 1).padStart(2, '0')}`, m: 99.45 + R() * 1.2, w: 0.2 + R() * 0.25, p}));
};

export type Brief = {
  agency: string;
  market: '관내' | '도 단위';
  past: PastAuction[];
  riskTable: {band: string; miss: number}[];
  warnScore?: {period: string; actual: number; follow: number; missActual: number; missFollow: number}; // 관내만
};
const RISK_GWAN = [
  {band: '0~20%', miss: 3},
  {band: '20~40%', miss: 23},
  {band: '40~60%', miss: 46},
  {band: '60~80%', miss: 63},
  {band: '80~100%', miss: 91},
];
const RISK_DO = [
  {band: '0~20%', miss: 4},
  {band: '20~40%', miss: 21},
  {band: '40~60%', miss: 44},
  {band: '60~80%', miss: 66},
  {band: '80~100%', miss: 89},
];
const WARN_GWAN = {period: '2024년 이후', actual: 55, follow: 58, missActual: 48, missFollow: 34};

export const BRIEFS: Record<string, Brief> = {
  해솔군: {
    agency: '해솔군',
    market: '관내',
    past: makePast(
      7,
      [
        {corp: 'A업체', m: 100.1, w: 0.45, p: 1},
        {corp: 'C업체', m: 100.0, w: 0.3, p: 1},
        {corp: 'B업체', m: 99.95, w: 0.35, p: 1, from: 16},
      ],
      99.97,
      2,
    ),
    riskTable: RISK_GWAN,
    warnScore: WARN_GWAN,
  },
  남빛군: {
    agency: '남빛군',
    market: '관내',
    past: makePast(
      11,
      [
        {corp: 'C업체', m: 100.05, w: 0.35, p: 1},
        {corp: 'A업체', m: 100.15, w: 0.4, p: 0.7},
      ],
      99.98,
      1,
    ),
    riskTable: RISK_GWAN,
    warnScore: WARN_GWAN,
  },
  바람시: {
    agency: '바람시',
    market: '도 단위',
    past: makePast(
      23,
      [
        {corp: 'B업체', m: 99.95, w: 0.25, p: 0.85},
        {corp: 'D업체', m: 100.1, w: 0.2, p: 0.8},
        {corp: 'G업체', m: 100.2, w: 0.3, p: 0.7},
        {corp: 'H업체', m: 99.9, w: 0.35, p: 0.65},
        {corp: 'J업체', m: 100.3, w: 0.25, p: 0.6},
        {corp: 'K업체', m: 100.05, w: 0.4, p: 0.55},
        {corp: 'M업체', m: 100.0, w: 0.3, p: 0.5},
        {corp: 'N업체', m: 100.25, w: 0.35, p: 0.45},
        ...OCC(31, 30, 0.17),
      ],
      99.98,
      8,
    ),
    riskTable: RISK_DO,
  },
  모래군: {
    agency: '모래군',
    market: '도 단위',
    past: makePast(
      41,
      [
        {corp: 'E업체', m: 100.0, w: 0.3, p: 0.85},
        {corp: 'G업체', m: 100.2, w: 0.3, p: 0.7},
        {corp: 'H업체', m: 99.9, w: 0.35, p: 0.65},
        {corp: 'K업체', m: 100.05, w: 0.4, p: 0.6},
        {corp: 'L업체', m: 100.15, w: 0.25, p: 0.55},
        {corp: 'M업체', m: 100.0, w: 0.3, p: 0.5},
        {corp: 'N업체', m: 100.25, w: 0.35, p: 0.5},
        {corp: 'P업체', m: 99.85, w: 0.3, p: 0.45},
        ...OCC(53, 28, 0.17),
      ],
      100.0,
      8,
    ),
    riskTable: RISK_DO,
  },
};
/** 분석 화면의 시장별 대표 발주처 */
export const MARKET_AGENCY: Record<'관내' | '도 단위', string> = {관내: '해솔군', '도 단위': '바람시'};

export function outcome(p: PastAuction, x: number): number | '미달' {
  if (x < p.s) return '미달';
  return 1 + p.bids.filter(b => b.x >= p.s && b.x < x).length;
}
export function simulate(past: PastAuction[], x: number) {
  const outs = past.map(p => outcome(p, x));
  return {
    wins: outs.filter(o => o === 1).length,
    r23: outs.filter(o => o === 2 || o === 3).length,
    miss: outs.filter(o => o === '미달').length,
    risk: Math.round((past.filter(p => p.s > x).length / past.length) * 100),
  };
}
export const avgBidders = (past: PastAuction[]) => past.reduce((p, a) => p + a.bids.length + 1, 0) / past.length; // 우리 회사 포함
/** 업체별 참여·1순위·주로 쓰는 값(가운데 절반) — 브리핑 ②와 분석이 같은 함수 */
export function rivalStats(past: PastAuction[]) {
  const names = [...new Set(past.flatMap(p => p.bids.map(b => b.corp)))];
  return names
    .map(corp => {
      const xs = past.flatMap(p => p.bids.filter(b => b.corp === corp).map(b => b.x)).sort((p, q) => p - q);
      const w = past.filter(p => {
        const ok = p.bids.filter(b => b.x >= p.s).sort((m, n) => m.x - n.x);
        return ok[0]?.corp === corp;
      }).length;
      return {corp, n: xs.length, w, lo: xs[Math.floor(xs.length / 4)], hi: xs[Math.min(xs.length - 1, Math.floor((xs.length * 3) / 4))]};
    })
    .sort((p, q) => q.n - p.n || q.w - p.w || p.corp.localeCompare(q.corp));
}
/** 지난 20건 빈 구간 후보: 0.01 간격으로 똑같이 넣었다면 1순위가 많았던 구간 2~3개 (값 순서로, 우선순위 없음) */
export function gapCandidates(past: PastAuction[]) {
  const grid = Array.from({length: 121}, (_, i) => +(99.4 + i * 0.01).toFixed(2));
  const sc = grid.map(g => past.filter(p => outcome(p, g) === 1).length);
  const runs: {lo: number; hi: number; n: number}[] = [];
  grid.forEach((g, i) => {
    const last = runs[runs.length - 1];
    if (last && last.n === sc[i] && Math.abs(last.hi + 0.01 - g) < 1e-6) last.hi = g;
    else runs.push({lo: g, hi: g, n: sc[i]});
  });
  const picked: typeof runs = [];
  for (const r of [...runs].filter(r => r.n > 0).sort((p, q) => q.n - p.n || q.hi - q.lo - (p.hi - p.lo))) {
    if (picked.every(p => r.lo > p.hi + 0.05 || r.hi < p.lo - 0.05)) picked.push(r);
    if (picked.length === 3) break;
  }
  return picked.sort((p, q) => p.lo - q.lo);
}
/** 기본 입력값: 위험이 40% 안팎이 되는 값 (0번/100%로 뜨면 고장처럼 보인다) */
export const defaultSj = (past: PastAuction[]) => {
  const s = past.map(p => p.s).sort((p, q) => p - q);
  return sj4(s[Math.floor(s.length * 0.6)]);
};
