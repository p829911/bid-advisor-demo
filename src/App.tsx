import {createContext, useContext, useEffect, useState, type ReactNode} from 'react';
import {AppShell} from '@astryxdesign/core/AppShell';
import {TopNav} from '@astryxdesign/core/TopNav';
import {SideNav, SideNavHeading, SideNavItem, SideNavSection} from '@astryxdesign/core/SideNav';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {TabList, Tab} from '@astryxdesign/core/TabList';
import {StatusDot} from '@astryxdesign/core/StatusDot';
import {Stepper, Step} from '@astryxdesign/core/Stepper';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {Avatar} from '@astryxdesign/core/Avatar';
import {HStack, VStack, StackItem} from '@astryxdesign/core/Stack';
import {Heading, Text} from '@astryxdesign/core/Text';
import {Card} from '@astryxdesign/core/Card';
import {Button} from '@astryxdesign/core/Button';
import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {Grid} from '@astryxdesign/core/Grid';
import {List, ListItem} from '@astryxdesign/core/List';
import {Table} from '@astryxdesign/core/Table';
import type {TableColumn} from '@astryxdesign/core/Table';
import {Divider} from '@astryxdesign/core/Divider';
import {Icon} from '@astryxdesign/core/Icon';
import {Switch} from '@astryxdesign/core/Switch';
import {TextInput} from '@astryxdesign/core/TextInput';
import {TextArea} from '@astryxdesign/core/TextArea';
import {Token} from '@astryxdesign/core/Token';
import {Link} from '@astryxdesign/core/Link';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {useToast} from '@astryxdesign/core/Toast';
import {Theme} from '@astryxdesign/core/theme';
import {Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis} from 'recharts';
import {
  ArrowLeftIcon,
  BellAlertIcon,
  ChartBarIcon,
  ClipboardDocumentListIcon,
  Cog6ToothIcon,
  ComputerDesktopIcon,
  DocumentMagnifyingGlassIcon,
  MoonIcon,
  PaperClipIcon,
  PhoneIcon,
  MagnifyingGlassIcon,
  CalendarDaysIcon,
  SunIcon,
  TrophyIcon,
  CalculatorIcon,
  HomeIcon,
  StarIcon,
} from '@heroicons/react/24/outline';
import {StarIcon as StarSolidIcon} from '@heroicons/react/24/solid';
import {themes, defaultThemeSlug} from './astryx-themes';
import {
  ACTIVE,
  AG,
  AGENCIES,
  ALERTS,
  AWARDS,
  BOARD,
  BRIEFS,
  DEFAULT_INTEREST,
  DOCS,
  DO_SECOND,
  FAIR_GWAN,
  LAST30,
  LOWER_RATES,
  MARKET_AGENCY,
  MONTHLY_TOP,
  MY_BIDS,
  MY_STATS,
  NEW_COUNT,
  NOTICES,
  PER_TON,
  PRESPECS,
  RI,
  RIVALS,
  SCHEDULE,
  SCORE,
  SEARCH_ROWS,
  TODAY,
  amountLine,
  avgBidders,
  countBy,
  daysLeft,
  defaultSj,
  gapCandidates,
  man1,
  noticeById,
  parseSj,
  perTonFormula,
  perTonText,
  rebidText,
  rivalStats,
  secondText,
  simulate,
  sj4,
  tsLabel,
  winRate,
  won,
  type Alert,
  type Award,
  type Brief,
  type Judge,
  type Market,
  type MyBid,
  type Notice,
  type PastAuction,
  type PreSpec,
  type Sched,
  type SearchRow,
  type Verdict,
} from './data';

type Page = 'home' | 'notices' | 'search' | 'detail' | 'schedule' | 'alerts' | 'history' | 'awards' | 'analysis' | 'tools' | 'settings';
const PAGES: Page[] = ['home', 'notices', 'search', 'detail', 'schedule', 'alerts', 'history', 'awards', 'analysis', 'tools', 'settings'];
type MainMarket = '관내' | '도 단위';

// 차트 색은 테마 토큰만 쓴다 (다크 모드에서도 보이게)
const C = {
  accent: 'var(--color-accent)',
  quiet: 'var(--color-accent-muted)',
  warn: 'var(--color-data-categorical-orange)',
  grid: 'var(--color-border)',
  tick: 'var(--color-text-secondary)',
};
const tick = {fontSize: 12, fill: C.tick};

const fmt = new Intl.NumberFormat('ko-KR');
const useNarrow = () => useMediaQuery('(max-width: 700px)', false);

// ---------------------------------------------------------------------------
// 관심 공고 (공고 카드·상세에서 담기, 일정·기초금액 알림·개찰 알림의 기준)
// ---------------------------------------------------------------------------
const INTEREST_KEY = 'bid-demo-interest';
type InterestApi = {ids: string[]; toggle: (id: string) => void};
const InterestCtx = createContext<InterestApi>({ids: DEFAULT_INTEREST, toggle: () => {}});
const useInterest = () => useContext(InterestCtx);
/** 일정·알림 기준 = 관심 공고 + 참여 공고 */
const tracked = (ids: string[]) => NOTICES.filter(n => n.joined || ids.includes(n.id)).map(n => n.id);

function InterestButton({n, size = 'sm'}: {n: Notice; size?: 'sm' | 'md'}) {
  const {ids, toggle} = useInterest();
  const showToast = useToast();
  const on = ids.includes(n.id);
  return (
    <Button
      label={on ? '관심 공고에 담김' : '관심 공고에 담기'}
      variant={on ? 'secondary' : 'ghost'}
      size={size}
      icon={<Icon icon={on ? StarSolidIcon : StarIcon} />}
      onClick={() => {
        toggle(n.id);
        showToast({
          body: on ? '관심 공고에서 뺐어요. 일정·기초금액 알림·개찰 알림도 멈춰요(참여 공고는 계속).' : '관심 공고에 담았어요. 일정·기초금액 알림·개찰 알림을 받아요.',
          uniqueID: 'interest',
        });
      }}
    />
  );
}

// ---------------------------------------------------------------------------
// 공용 부품
// ---------------------------------------------------------------------------

const JUDGE_LABEL: Record<Judge, string> = {
  '참가 가능': '참가 가능',
  공동수급: '공동수급으로만 가능',
  '업종 문의': '업종 문의 여지',
  '참가 불가': '참가 불가',
};

function verdictBadge(v: Judge) {
  const variant = v === '참가 가능' ? 'green' : v === '공동수급' ? 'blue' : v === '업종 문의' ? 'orange' : 'red';
  return <Badge variant={variant} label={JUDGE_LABEL[v]} />;
}

function marketBadge(m: Market) {
  return <Badge variant="neutral" label={m === '다른 시·군 관내' ? '다른 시·군 관내 입찰' : `${m} 입찰`} />;
}

function judgeTone(v: Judge): 'success' | 'warning' | 'error' {
  return v === '참가 가능' ? 'success' : v === '참가 불가' ? 'error' : 'warning';
}

function checkBadge(v: Verdict) {
  if (v === '충족') return <Badge variant="green" label="충족" />;
  if (v === '미충족') return <Badge variant="red" label="미충족" />;
  return <Badge variant="orange" label="확인 필요" />;
}

/** 단가 높음/보통/낮음(비슷한 공고 대비)은 2차 */
function levelBadge(l: Notice['perTonLevel']) {
  if (!l) return null;
  return <Badge variant="neutral" label={`단가 ${l} · 2차`} />;
}

function PhaseBadge() {
  return <Badge variant="neutral" label="2차" />;
}

function useDemoToast() {
  const showToast = useToast();
  return (body: string) => showToast({body: `예시 화면이에요 — ${body}`, uniqueID: 'demo'});
}

/** 페이지 제목 — 화면마다 h1 하나 */
function PageTitle({title, desc, tag}: {title: string; desc: string; tag?: boolean}) {
  return (
    <VStack gap={2}>
      <HStack gap={2} vAlign="center">
        <Heading level={1}>{title}</Heading>
        {tag && <PhaseBadge />}
      </HStack>
      <VStack maxWidth="42rem">
        <Text type="body" color="secondary" textWrap="pretty">
          {desc}
        </Text>
      </VStack>
    </VStack>
  );
}

/** 카드 하나 = 독립된 한 덩어리. 제목은 h2(또는 지정 단계) */
function Panel({
  title,
  desc,
  tag,
  action,
  level = 2,
  icon,
  children,
}: {
  title: string;
  desc?: ReactNode;
  tag?: boolean;
  action?: ReactNode;
  level?: 2 | 3;
  icon?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Card padding={5}>
      <VStack gap={4}>
        <HStack gap={3} hAlign="between" vAlign="start" wrap="wrap">
          <VStack gap={1}>
            <HStack gap={2} vAlign="center">
              {icon}
              <Heading level={level}>{title}</Heading>
              {tag && <PhaseBadge />}
            </HStack>
            {desc && (
              <VStack maxWidth="44rem">
                <Text type="supporting" color="secondary" textWrap="pretty">
                  {desc}
                </Text>
              </VStack>
            )}
          </VStack>
          {action}
        </HStack>
        {children}
      </VStack>
    </Card>
  );
}

/** 장부 칸: 라벨 · 큰 숫자(+단위) · 보조 설명 */
function Figure({label, value, unit, hint, tag}: {label: string; value: string | number; unit?: string; hint?: string; tag?: boolean}) {
  const narrow = useNarrow();
  return (
    <VStack gap={1}>
      <HStack gap={2} vAlign="center" wrap="wrap">
        <Text type="supporting" color="secondary">
          {label}
        </Text>
        {tag && <PhaseBadge />}
      </HStack>
      <HStack gap={1} vAlign="end">
        <Text type={narrow ? 'display-3' : 'display-2'} weight="semibold" hasTabularNumbers>
          {value}
        </Text>
        {unit && (
          <Text type="body" color="secondary" weight="medium">
            {unit}
          </Text>
        )}
      </HStack>
      {hint && (
        <Text type="supporting" color="secondary" textWrap="pretty">
          {hint}
        </Text>
      )}
    </VStack>
  );
}

/** 지표 여러 개를 한 장의 카드(장부 한 줄)에 */
function Ledger({children}: {children: ReactNode}) {
  const narrow = useNarrow();
  return (
    <Card padding={5}>
      <Grid columns={{minWidth: narrow ? 120 : 150, max: 4, repeat: 'fit'}} gap={5}>
        {children}
      </Grid>
    </Card>
  );
}

/** 두 단(본문 + 오른쪽 레일), 좁으면 세로로 */
function TwoCol({main, rail, railWidth = 320}: {main: ReactNode; rail: ReactNode; railWidth?: number}) {
  const stacked = useMediaQuery('(max-width: 1080px)', false);
  if (stacked)
    return (
      <VStack gap={5}>
        {main}
        {rail}
      </VStack>
    );
  return (
    <HStack gap={6} vAlign="start">
      <StackItem size="fill" style={{minWidth: 0}}>{main}</StackItem>
      <VStack gap={5} width={railWidth} style={{flexShrink: 0}}>
        {rail}
      </VStack>
    </HStack>
  );
}

/** 폰에서 탭이 화면 밖으로 넘칠 때 */
function TabHint() {
  const narrow = useNarrow();
  if (!narrow) return null;
  return (
    <Text type="supporting" color="secondary">
      탭이 더 있어요 — 옆으로 밀어 보세요
    </Text>
  );
}

/** 'MM.DD (요) HH:MM' → 남은 날 수 */
const ddayOf = (date: string) => daysLeft(`${TODAY.y}.${date.slice(0, 2)}.${date.slice(3, 5)}`);

// ---------------------------------------------------------------------------
// 홈 (오늘)
// ---------------------------------------------------------------------------

/** 최근 7일 새 맞춤 공고 (지난 날은 마감된 공고 포함, 최근 사흘은 지금 공고 목록에서 센다) */
const postedOn = (md: string) => NOTICES.filter(n => n.posted.startsWith(md)).length;
const WEEK = [
  {d: '수', n: 4},
  {d: '목', n: 5},
  {d: '금', n: 3},
  {d: '토', n: postedOn('11.28')},
  {d: '일', n: postedOn('11.29')},
  {d: '월', n: postedOn('11.30')},
  {d: '오늘', n: postedOn('12.01')},
];

function HomePage({open, go}: {open: (id: string) => void; go: (p: Page) => void}) {
  const {ids} = useInterest();
  const fresh = [...ACTIVE].sort((p, q) => p.dday - q.dday).slice(0, 3);
  const tr = tracked(ids);
  const sched = SCHEDULE.filter(s => tr.includes(s.noticeId));
  const firstDeadline = sched.find(s => s.kind !== '개찰' && s.kind !== '현장설명');
  return (
    <VStack gap={6}>
      <VStack gap={2}>
        <Text type="supporting" color="secondary">
          {TODAY.label}, 마지막 수집 {TODAY.collected}
        </Text>
        <Heading level={1}>{`대표님, 오늘 볼 공고는 ${ACTIVE.length}건이에요`}</Heading>
        <Text type="body" color="secondary" textWrap="pretty">
          {`새 공고 ${NEW_COUNT}건은 첨부 요약과 자격 확인까지 끝났어요. 내일 참가등록 마감 1건을 먼저 챙기세요.`}
        </Text>
      </VStack>

      <Ledger>
        <Figure
          label="진행 중 맞춤 공고"
          value={NOTICES.length}
          unit="건"
          hint={`참가 가능 ${countBy('참가 가능')} · 공동수급 ${countBy('공동수급')} · 업종 문의 ${countBy('업종 문의')} · 참가 불가 ${countBy('참가 불가')}`}
        />
        <Figure label="관심 · 참여 공고" value={tr.length} unit="건" hint="일정·기초금액 알림·개찰 알림 기준" />
        <Figure label="가장 빠른 마감" value={firstDeadline ? `D-${ddayOf(firstDeadline.date)}` : '-'} hint={firstDeadline ? `${firstDeadline.kind} ${firstDeadline.date}` : undefined} />
        <Figure label="최근 30일 낙찰" value={LAST30.wins + LAST30.second} unit="건" hint={`1순위 ${LAST30.wins} · 차순위 낙찰 ${LAST30.second} · 참가 ${LAST30.bids}건`} />
      </Ledger>

      <TwoCol
        railWidth={340}
        main={
          <VStack gap={4}>
            <HStack hAlign="between" vAlign="center">
              <Heading level={2}>먼저 볼 공고</Heading>
              <Button label="맞춤 공고 전체" variant="ghost" size="sm" onClick={() => go('notices')} />
            </HStack>
            {fresh.map(n => (
              <NoticeCard key={n.id} n={n} open={open} />
            ))}
          </VStack>
        }
        rail={
          <>
            <Panel title="다가오는 일정" desc="관심 공고 + 참여 공고" action={<Button label="일정 전체" variant="ghost" size="sm" onClick={() => go('schedule')} />}>
              <List density="compact" hasDividers edge="flush">
                {sched.slice(0, 4).map(s => (
                  <ListItem
                    key={s.id}
                    align="start"
                    label={<Text type="body">{noticeById(s.noticeId)?.title}</Text>}
                    description={
                      <Text type="supporting" color="secondary" hasTabularNumbers>
                        {s.date}
                      </Text>
                    }
                    endContent={<Badge variant={kindVariant(s.kind)} label={s.kind} />}
                  />
                ))}
              </List>
            </Panel>
            <Panel title="최근 7일 새 맞춤 공고" action={<Text type="body" weight="semibold">{`${WEEK.reduce((p, w) => p + w.n, 0)}건`}</Text>}>
              <ResponsiveContainer width="100%" height={140}>
                <BarChart data={WEEK} margin={{top: 4, right: 4, left: -24, bottom: 0}}>
                  <XAxis dataKey="d" tick={tick} axisLine={false} tickLine={false} />
                  <YAxis tick={tick} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Bar isAnimationActive={false} dataKey="n" radius={[3, 3, 0, 0]} name="공고">
                    {WEEK.map(w => (
                      <Cell key={w.d} fill={w.d === '오늘' ? C.accent : C.quiet} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Panel>
            <Panel title="최근 개찰">
              <List density="compact" hasDividers edge="flush">
                {MY_BIDS.slice(0, 3).map(b => (
                  <ListItem
                    key={b.id}
                    align="start"
                    label={<Text type="body">{b.title}</Text>}
                    description={
                      <Text type="supporting" color="secondary" hasTabularNumbers>
                        {`${b.date} · 참가 ${b.bidders}곳 · ${b.rank === '-' ? b.result : b.rank}`}
                      </Text>
                    }
                    endContent={resultBadge(b.result)}
                  />
                ))}
              </List>
            </Panel>
          </>
        }
      />
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 맞춤 공고
// ---------------------------------------------------------------------------

function ddayBadge(d: number) {
  return <Badge variant={d <= 2 ? 'red' : d <= 4 ? 'orange' : 'neutral'} label={`D-${d}`} />;
}

/** 공고 카드: 왼쪽 마감 칸(D-day) + 오른쪽 내용 */
function NoticeCard({n, open}: {n: Notice; open: (id: string) => void}) {
  const narrow = useNarrow();
  const urgent = n.dday <= 2;
  const dday = (
    <VStack gap={0.5} width={narrow ? undefined : 72} style={{flexShrink: 0}}>
      <Text type="supporting" color="secondary" textWrap="nowrap">
        투찰 마감
      </Text>
      <Text type="display-3" weight="semibold" hasTabularNumbers textWrap="nowrap" color={urgent ? 'accent' : 'primary'}>
        {`D-${n.dday}`}
      </Text>
      {urgent && (
        <HStack gap={1} vAlign="center">
          <StatusDot variant="error" label="마감 임박" />
          <Text type="supporting" color="secondary" textWrap="nowrap">
            임박
          </Text>
        </HStack>
      )}
    </VStack>
  );
  const body = (
    <VStack gap={3}>
      <HStack gap={2} vAlign="center" wrap="wrap">
        {verdictBadge(n.verdict)}
        {marketBadge(n.market)}
        {n.isNew && <Badge variant="blue" label="새 공고" />}
        {n.joined && <Badge variant="neutral" label={n.joined} />}
        {levelBadge(n.perTonLevel)}
        {n.changes.length > 0 && <Badge variant="neutral" label="정정" />}
        {n.deposit && <Badge variant="orange" label="입찰보증금" />}
      </HStack>
      <VStack gap={1}>
        <Text type="large" weight="semibold" textWrap="pretty">
          {n.title}
        </Text>
        <Text type="supporting" color="secondary">
          {n.agency} · {n.method}
        </Text>
      </VStack>
      <Text type="body" color="secondary" textWrap="pretty">
        {n.oneLine}
      </Text>
      <Divider />
      <MetadataList columns={narrow ? 2 : 4} orientation="horizontal">
        <MetadataListItem label="기초금액">{won(n.base)}</MetadataListItem>
        <MetadataListItem label={`톤당 단가(하한율 ${n.lowerRate}%)`}>{perTonText(n)}</MetadataListItem>
        <MetadataListItem label="과업량">{n.qty}</MetadataListItem>
        <MetadataListItem label="투찰 마감">{n.deadline}</MetadataListItem>
      </MetadataList>
      {n.verdict !== '참가 불가' && (
        <HStack gap={2}>
          <InterestButton n={n} />
        </HStack>
      )}
    </VStack>
  );
  return (
    <ClickableCard label={n.title} onClick={() => open(n.id)} padding={5}>
      {narrow ? (
        <VStack gap={3}>
          {dday}
          {body}
        </VStack>
      ) : (
        <HStack gap={5} vAlign="start">
          {dday}
          <StackItem size="fill" style={{minWidth: 0}}>{body}</StackItem>
        </HStack>
      )}
    </ClickableCard>
  );
}

const EMPTY_TEXT: Record<Judge, string> = {
  '참가 가능': '지금 참가 가능한 공고가 없어요. 새 공고가 오면 디스코드로 바로 알려드려요.',
  공동수급: '공동수급으로만 들어갈 수 있는 공고가 없어요.',
  '업종 문의': '업종을 물어볼 만한 공고가 없어요. 품목은 허가 안인데 업종이 다른 공고가 오면 여기 모아요.',
  '참가 불가': '참가 불가로 걸러진 공고가 없어요.',
};

function NoticesPage({open, notFound}: {open: (id: string) => void; notFound?: boolean}) {
  const [filter, setFilter] = useState<'all' | Judge>('all');
  const rows = NOTICES.filter(n => filter === 'all' || n.verdict === filter);
  return (
    <VStack gap={6}>
      {notFound && <Banner status="info" title="찾는 공고가 없어요" description="주소의 공고 번호가 목록에 없어서 맞춤 공고 목록을 보여드려요." />}
      <PageTitle title="맞춤 공고" desc="등록한 조건에 맞는 진행 중 공고예요. 첨부파일 요약과 자격 판정이 끝난 상태로 보여드려요." />
      <VStack gap={2}>
        <TabList value={filter} onChange={v => setFilter(v as 'all' | Judge)} hasDivider>
          <Tab value="all" label="전체" endContent={<Badge variant="neutral" label={String(NOTICES.length)} />} />
          <Tab value="참가 가능" label="참가 가능" endContent={<Badge variant="green" label={String(countBy('참가 가능'))} />} />
          <Tab value="공동수급" label="공동수급" endContent={<Badge variant="blue" label={String(countBy('공동수급'))} />} />
          <Tab value="업종 문의" label="업종 문의" endContent={<Badge variant="orange" label={String(countBy('업종 문의'))} />} />
          <Tab value="참가 불가" label="참가 불가" endContent={<Badge variant="red" label={String(countBy('참가 불가'))} />} />
        </TabList>
        <TabHint />
      </VStack>
      {filter === '참가 불가' && rows.length > 0 && (
        <Text type="supporting" color="secondary">
          참가 불가 공고는 디스코드 알림을 보내지 않고 아침 요약과 이 화면에서만 보여드려요.
        </Text>
      )}
      <VStack gap={4}>
        {rows.length === 0 ? (
          <Card padding={6}>
            <EmptyState title="해당하는 공고가 없어요" description={filter === 'all' ? '진행 중인 맞춤 공고가 없어요.' : EMPTY_TEXT[filter]} headingLevel={2} />
          </Card>
        ) : (
          rows.map(n => <NoticeCard key={n.id} n={n} open={open} />)
        )}
      </VStack>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 입찰 브리핑 (2차) — 공고의 시장(관내/도 단위)별로 다른 데이터·다른 규칙
// ---------------------------------------------------------------------------

/** 예가(사정률) 추이 — x축은 회차, 같은 달 라벨은 한 번만 */
function STrend({past, x, height = 200}: {past: PastAuction[]; x?: number | null; height?: number}) {
  const data = past.map((p, i) => ({i, d: p.date, s: +(p.s - 100).toFixed(4)}));
  const label = (i: number) => {
    const d = data[i]?.d;
    if (!d || (i > 0 && data[i - 1].d === d)) return '';
    return `${Number(d.slice(5))}월`;
  };
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{top: 8, right: 12, left: 0, bottom: 4}}>
        <CartesianGrid vertical={false} stroke={C.grid} />
        <XAxis dataKey="i" tick={tick} axisLine={false} tickLine={false} interval={0} tickFormatter={label} />
        <YAxis tick={tick} axisLine={false} tickLine={false} width={60} domain={[-1, 1]} tickFormatter={(t: number) => t.toFixed(1)} />
        <Tooltip labelFormatter={i => `${data[Number(i)]?.d} · ${Number(i) + 1}번째`} formatter={v => [Number(v).toFixed(4), '예가 사정률']} />
        <ReferenceLine y={0} stroke={C.tick} strokeDasharray="3 3" />
        {x != null && (
          <ReferenceLine y={+(x - 100).toFixed(4)} stroke={C.warn} strokeWidth={1.5} strokeDasharray="4 3" label={{value: '입력한 값', fontSize: 12, fill: C.tick, position: 'insideTopLeft'}} />
        )}
        <Line isAnimationActive={false} type="monotone" dataKey="s" stroke={C.accent} strokeWidth={2} dot={{r: 2.5, fill: C.accent}} name="예가 사정률" />
      </LineChart>
    </ResponsiveContainer>
  );
}

/** 모든 업체 값 분포 */
function ValueDist({past}: {past: PastAuction[]}) {
  const all = past.flatMap(p => p.bids.map(b => b.x - 100));
  const bins = Array.from({length: 11}, (_, k) => -1 + k * 0.2);
  const dist = bins.map(b0 => ({bin: b0.toFixed(1), n: all.filter(v => v >= b0 - 0.1 && v < b0 + 0.1).length}));
  return (
    <ResponsiveContainer width="100%" height={150}>
      <BarChart data={dist} margin={{top: 4, right: 12, left: 0, bottom: 4}}>
        <XAxis dataKey="bin" tick={tick} axisLine={false} tickLine={false} />
        <YAxis tick={tick} axisLine={false} tickLine={false} width={28} allowDecimals={false} />
        <Tooltip />
        <Bar isAnimationActive={false} dataKey="n" fill={C.accent} radius={[3, 3, 0, 0]} name="투찰 수" />
      </BarChart>
    </ResponsiveContainer>
  );
}

type RivalRow = ReturnType<typeof rivalStats>[number];
function RivalTable({rows}: {rows: RivalRow[]}) {
  const narrow = useNarrow();
  if (narrow)
    return (
      <List density="compact" hasDividers edge="flush">
        {rows.map(r => (
          <ListItem
            key={r.corp}
            label={<Text type="body" weight="medium">{r.corp}</Text>}
            description={<Text type="supporting" color="secondary" hasTabularNumbers>{`주로 ${sj4(r.lo)} ~ ${sj4(r.hi)}`}</Text>}
            endContent={<Text type="supporting" hasTabularNumbers>{`참여 ${r.n} · 1순위 ${r.w}`}</Text>}
          />
        ))}
      </List>
    );
  return (
    <Table
      data={rows}
      idKey="corp"
      density="compact"
      columns={
        [
          {key: 'corp', header: '업체'},
          {key: 'n', header: '참여', renderCell: r => `${r.n}회`},
          {key: 'w', header: '1순위', renderCell: r => `${r.w}회`},
          {key: 'lo', header: '주로 쓰는 값(가운데 절반)', renderCell: r => `${sj4(r.lo)} ~ ${sj4(r.hi)}`},
        ] as TableColumn<RivalRow>[]
      }
    />
  );
}

/** 지난 20건 빈 구간 후보 2~3개 (값 순서, 우선순위 없음) */
function GapCandidates({past}: {past: PastAuction[]}) {
  const cands = gapCandidates(past);
  return (
    <List density="compact" hasDividers edge="flush">
      {cands.map(c => (
        <ListItem
          key={c.lo}
          label={<Text type="body" weight="medium" hasTabularNumbers>{c.lo === c.hi ? sj4(c.lo) : `${sj4(c.lo)} ~ ${sj4(c.hi)}`}</Text>}
          description={<Text type="supporting" color="secondary">{`지난 ${past.length}건에 이 값을 똑같이 넣었다면 1순위 ${c.n}번`}</Text>}
          endContent={<Badge variant="neutral" label="후보" />}
        />
      ))}
    </List>
  );
}

function BriefingTab({notice}: {notice: Notice}) {
  const brief: Brief | undefined = BRIEFS[notice.ag];
  if (!brief)
    return (
      <Card padding={6}>
        <EmptyState title="이 발주처는 과거 자료가 부족해요" description="최근 5년 관련 공고가 적어서 브리핑을 만들지 않았어요." headingLevel={2} />
      </Card>
    );
  return <Briefing brief={brief} key={brief.agency} />;
}

function Briefing({brief}: {brief: Brief}) {
  const isDo = brief.market === '도 단위';
  const ag = AG[brief.agency];
  const [val, setVal] = useState(() => defaultSj(brief.past));
  const [allRivals, setAllRivals] = useState(false);
  const parsed = parseSj(val);
  const x = parsed.ok ? parsed.ratio : null;
  const past = brief.past;
  const sList = past.map(p => p.s);
  const sorted = [...sList].sort((p, q) => p - q);
  const median = sorted[Math.floor(sorted.length / 2)];
  const lo = sorted[2];
  const hi = sorted[sorted.length - 3];
  const recent = sList.slice(-10);
  const recentAvg = recent.reduce((p, q) => p + q, 0) / recent.length;
  const sim = x != null ? simulate(past, x) : null;
  const risk = sim?.risk ?? 0;
  const riskTone: 'success' | 'warning' | 'error' = risk >= 60 ? 'error' : risk >= 40 ? 'warning' : 'success';
  const rivals = rivalStats(past);
  const avg = avgBidders(past);
  const shown = isDo ? rivals.slice(0, 8) : rivals;
  const sc = SCORE[brief.market];
  const topBand = brief.riskTable[brief.riskTable.length - 1];

  return (
    <VStack gap={5}>
      <Banner
        status="info"
        title={`${brief.market} 입찰 브리핑 — 참고용, 과거엔 이랬어요`}
        description={`이 공고는 ${brief.market} 입찰이에요. ${brief.agency} ${brief.market} 관련 공고 최근 ${past.length}건(개찰 전 데이터만) 기준이에요. 값은 대표님이 정하고, 여기선 근거와 점검 결과만 보여드려요.`}
      />
      <Panel title="① 이 발주처 예가는 어디서 나왔나">
        <MetadataList columns={3} orientation="horizontal">
          <MetadataListItem label="가운데 값">{sj4(median)}</MetadataListItem>
          <MetadataListItem label="10건 중 8건">
            {sj4(lo)} ~ {sj4(hi)}
          </MetadataListItem>
          <MetadataListItem label="최근 10건 평균">
            {sj4(recentAvg)} {recentAvg > median ? '— 위로 올라오는 중' : ''}
          </MetadataListItem>
        </MetadataList>
        <STrend past={past} x={x} />
      </Panel>
      <Panel
        title={isDo ? '② 자주 들어오는 업체 8곳 (예측 아님)' : '② 최근 20건 들어온 업체 (예측 아님)'}
        desc={`최근 ${past.length}건 평균 ${avg.toFixed(1)}곳 참여(우리 포함) — 공평하게 나누면 ${Math.round(avg)}번에 1번꼴(약 ${Math.round(100 / avg)}%)`}
      >
        <RivalTable rows={shown} />
        <Text type="supporting" color="secondary" textWrap="pretty">
          {isDo
            ? `최근 ${past.length}건에 다녀간 업체는 ${rivals.length}곳이에요. 많이 들어오는 입찰은 가끔 오는 업체가 1순위를 가져가는 경우가 많아서(이 8곳의 1순위는 ${past.length}건 중 ${shown.reduce((p, r) => p + r.w, 0)}번) 아래 분포 그래프를 같이 봐요.`
            : `관내는 다녀간 업체가 ${rivals.length}곳뿐이라 전부 보여드려요. 지난 공개 개찰 결과 기준이고, 이번 공고에 누가 얼마를 쓸지는 알 수 없어요.`}
        </Text>
        {isDo && (
          <>
            <HStack gap={2}>
              <Button
                label={allRivals ? '전체 업체 접기' : `전체 업체 보기 (최근 ${past.length}건 다녀간 ${rivals.length}곳)`}
                variant="secondary"
                size="sm"
                onClick={() => setAllRivals(!allRivals)}
              />
            </HStack>
            {allRivals && <RivalTable rows={rivals} />}
          </>
        )}
        <Divider />
        <Text type="body" weight="medium">
          모든 업체 값이 몰린 곳
        </Text>
        <ValueDist past={past} />
      </Panel>
      <Panel title="③ 이 값이었다면">
        <TextInput
          label="넣을 값(사정률, 예: -0.5234)"
          value={val}
          onChange={setVal}
          inputMode="decimal"
          width={260}
          status={parsed.ok ? undefined : {type: 'error', message: parsed.msg}}
        />
        {sim && (
          <>
            <Grid columns={{minWidth: 120, max: 3, repeat: 'fit'}} gap={5}>
              <Figure label="1순위였을 횟수" value={sim.wins} unit="번" hint={`최근 ${past.length}건 중`} />
              <Figure label="2~3순위" value={sim.r23} unit="번" hint="차순위 낙찰 가능성" />
              <Figure label="하한 미달" value={sim.miss} unit="번" hint="예가가 더 높게 나옴" />
            </Grid>
            <ProgressBar label={`하한 미달 위험 ${risk}%`} value={risk} max={100} variant={riskTone} />
            {risk >= 60 && (
              <Banner
                status="warning"
                title={`하한 미달 위험 ${risk}%`}
                description={`최근 이 발주처 예가가 이 값보다 높게 나온 경우가 많아요. ${brief.market} 5년 기록에서 위험 ${topBand.band.split('~')[0]} 이상인 값은 실제로 ${topBand.miss}% 미달이었어요.`}
              />
            )}
            <Text type="supporting" color="secondary" textWrap="pretty">
              위험 구간별 실제 미달({brief.market} 5년 기록): {brief.riskTable.map(r => `${r.band} → ${r.miss}%`).join(' · ')}
            </Text>
            {brief.warnScore ? (
              <Text type="supporting" color="secondary" textWrap="pretty">
                {`관내 성적표: 위험이 높을 때 값을 위험 40%까지 높였다면 ${brief.warnScore.period} 1순위 ${brief.warnScore.actual}→${brief.warnScore.follow}번, 하한 미달 ${brief.warnScore.missActual}→${brief.warnScore.missFollow}번이었어요.`}
              </Text>
            ) : (
              <Text type="supporting" color="secondary" textWrap="pretty">
                도 단위 입찰은 위험 정보만 보여드려요. 5년 기록에서 위험이 높을 때 값을 올렸다면 오히려 1순위가 줄었어요 — 위쪽에 다른 업체 값이 몰려 있어서예요.
              </Text>
            )}
          </>
        )}
      </Panel>
      <Panel
        title={`④ 지난 ${past.length}건 기준 빈 구간 후보 (예측 아님)`}
        desc={`지난 공고를 되돌아본 값이에요. 다음 공고를 맞히는 값이 아니에요. 후보는 값 순서로 나열했고 우선순위가 없어요.`}
      >
        <GapCandidates past={past} />
        <Divider />
        <Text type="body" weight="medium">{`성적표 — ${brief.market} 전체 ${sc.period} ${sc.n}건`}</Text>
        <Grid columns={{minWidth: 120, max: 3, repeat: 'fit'}} gap={5}>
          <Figure label="대표님 실제" value={sc.actual} unit="번" hint="1순위" />
          <Figure label="빈 구간 방식이었다면" value={sc.gap} unit="번" hint="같은 기간" />
          <Figure label="평균값 방식이었다면" value={sc.mean} unit="번" hint="같은 기간" />
        </Grid>
        <Text type="supporting" color="secondary">
          판이 바뀌면 빈 구간은 금방 사라져요. 성적표는 매달 1일 다시 계산해요. 이 값을 쓰라는 뜻이 아니에요.
        </Text>
      </Panel>
      <Panel title="⑤ 1순위가 끝이 아닌 곳 · 남는 일인가">
        <MetadataList label={{position: 'start', width: 96}}>
          <MetadataListItem label="차순위 낙찰">
            {isDo
              ? `${secondText(ag)} — 도 단위 전체 ${DO_SECOND}. 2~3순위면 1순위 적격심사 결과를 지켜볼 만해요`
              : `${secondText(ag)} — 거의 1순위 그대로 낙찰`}
          </MetadataListItem>
          <MetadataListItem label="재투찰률">
            {isDo ? `최종 낙찰 업체가 이 발주처 다음 공고에 다시 들어온 비율 ${rebidText(ag)}` : '관내는 표시 안 함 (단골 업체가 늘 참여해서 구분이 안 돼요)'}
          </MetadataListItem>
        </MetadataList>
      </Panel>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 공고 상세
// ---------------------------------------------------------------------------

function DetailPage({notice, back, tab, setTab}: {notice: Notice; back: () => void; tab: string; setTab: (t: string) => void}) {
  const showToast = useToast();
  const [decision, setDecision] = useState('검토 중');
  const [memo, setMemo] = useState('');
  const ag = AG[notice.ag];
  const canBrief = notice.verdict !== '참가 불가';
  const curTab = canBrief ? tab : 'summary';

  const ok = notice.checks.filter(c => c.verdict === '충족').length;
  const depositBanner = notice.deposit && <Banner status="warning" title="입찰보증금 사전 납부" description={notice.deposit} />;
  const summaryRows = [
    {k: '금액', v: amountLine(notice), src: '공고서'},
    {
      k: '톤당 단가',
      v: notice.tons ? `${perTonText(notice)} = ${perTonFormula(notice)}${notice.perTonNote ? ` (${notice.perTonNote})` : ''}` : '톤 단위가 아니라 계산하지 않았어요 — 전화로 물량 확인',
      src: '공고서·과업지시서',
    },
    ...notice.summary,
  ];

  const main = (
    <VStack gap={5}>
      {notice.market === '도 단위' && depositBanner}
      {notice.joint && <Banner status="info" title="공동수급으로만 참여 가능" description={notice.joint} />}
      {notice.changes.length > 0 && (
        <Banner status="info" title="정정 공고가 있어요" description={notice.changes.map(c => `${c.at} ${c.item}: ${c.before} → ${c.after}`).join(' / ')} />
      )}

      <Panel title="자격 자동 대조" action={verdictBadge(notice.verdict)}>
        <ProgressBar
          label={`조건 ${notice.checks.length}개 중 ${ok}개 충족`}
          value={ok}
          max={notice.checks.length}
          hasValueLabel
          formatValueLabel={(v, m) => `${v}/${m}`}
          variant={judgeTone(notice.verdict)}
        />
        <List density="compact" hasDividers edge="flush">
          {notice.checks.map(c => (
            <ListItem
              key={c.item}
              align="start"
              label={<Text type="body" weight="medium">{c.item}</Text>}
              description={
                <Text type="supporting" color="secondary" textWrap="pretty">
                  {c.why}
                </Text>
              }
              endContent={checkBadge(c.verdict)}
            />
          ))}
        </List>
        {notice.verdict === '업종 문의' && (
          <Text type="supporting" color="secondary" textWrap="pretty">
            재공고로 참가자격에 재활용업이 추가되면 ‘참가 가능’으로 바뀌었다고 디스코드로 다시 알려드려요.
          </Text>
        )}
      </Panel>

      <Panel title="첨부파일 AI 요약" action={<Badge variant="neutral" label="AI" />} desc="공고서·과업지시서·설계서에서 뽑았어요. 문서에 없는 건 “문서에 없음”으로 표시해요.">
        <MetadataList label={{position: 'start', width: 104}}>
          {summaryRows.map(r => (
            <MetadataListItem key={r.k} label={r.k}>
              <VStack gap={1}>
                <Text type="body" textWrap="pretty">
                  {r.v}
                </Text>
                <HStack gap={1}>
                  <Token label={r.src} color="gray" />
                </HStack>
              </VStack>
            </MetadataListItem>
          ))}
        </MetadataList>
      </Panel>

      {notice.phone && (
        <Panel
          title="발주처에 전화로 물어볼 것"
          icon={<Icon icon={PhoneIcon} size="md" color="secondary" />}
          desc="대표님 체크리스트를 공고마다 대조해요. 서류에서 확인된 건 ‘확인됨’, 서류에 없거나 애매한 건 ‘전화 확인’으로 표시해요. 항목은 설정에서 추가할 수 있어요."
        >
          <List density="compact" hasDividers edge="flush">
            {notice.phone.map(p => (
              <ListItem
                key={p.item}
                align="start"
                label={<Text type="body" weight="medium">{p.item}</Text>}
                description={
                  <Text type="supporting" color="secondary" textWrap="pretty">
                    {p.detail}
                  </Text>
                }
                endContent={<Badge variant={p.status === '확인됨' ? 'green' : p.status === '해당 없음' ? 'neutral' : 'orange'} label={p.status} />}
              />
            ))}
          </List>
        </Panel>
      )}

      <Grid columns={{minWidth: 280, max: 2, repeat: 'fit'}} gap={5}>
        <Panel title="특수사항" level={3}>
          {notice.specials.length ? (
            <List density="compact" listStyle="disc">
              {notice.specials.map(s => (
                <ListItem key={s} label={<Text type="body">{s}</Text>} />
              ))}
            </List>
          ) : (
            <Text type="supporting" color="secondary">
              없음
            </Text>
          )}
        </Panel>
        <Panel title="놓치기 쉬운 서류" level={3}>
          {notice.papers.length ? (
            <List density="compact" listStyle="disc">
              {notice.papers.map(s => (
                <ListItem key={s} label={<Text type="body">{s}</Text>} />
              ))}
            </List>
          ) : (
            <Text type="supporting" color="secondary">
              없음
            </Text>
          )}
        </Panel>
      </Grid>

      {notice.history && (
        <Panel title="작년에 누가 땄나" level={3}>
          <Text type="body" textWrap="pretty">
            {notice.history}
          </Text>
        </Panel>
      )}
      {notice.market !== '도 단위' && depositBanner}
    </VStack>
  );

  const rail = (
    <>
      <Panel title="핵심 정보">
        <MetadataList label={{position: 'start', width: 84}}>
          <MetadataListItem label="기초금액">
            <Text type="body" weight="semibold">
              {won(notice.base)}
            </Text>
          </MetadataListItem>
          <MetadataListItem label="낙찰하한율">{`${notice.lowerRate}%`}</MetadataListItem>
          <MetadataListItem label="톤당 단가">
            <VStack gap={1}>
              <Text type="body">{notice.tons ? `${perTonText(notice)} (${perTonFormula(notice)})` : perTonText(notice)}</Text>
              {notice.perTonLevel && (
                <HStack gap={2} vAlign="center" wrap="wrap">
                  <Text type="supporting" color="secondary">
                    {notice.perTonLevel === '높음' ? '비슷한 공고보다 높은 편' : notice.perTonLevel === '낮음' ? '비슷한 공고보다 낮은 편' : '비슷한 공고와 비슷한 편'}
                  </Text>
                  <PhaseBadge />
                </HStack>
              )}
            </VStack>
          </MetadataListItem>
          <MetadataListItem label="과업량">{notice.qty}</MetadataListItem>
          <MetadataListItem label="투찰 마감">
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Text type="body">{notice.deadline}</Text>
              {ddayBadge(notice.dday)}
            </HStack>
          </MetadataListItem>
          <MetadataListItem label="개찰">{notice.opening}</MetadataListItem>
          <MetadataListItem label="적격심사">{notice.screening}</MetadataListItem>
        </MetadataList>
        <Button label="나라장터 원문 열기" variant="primary" onClick={() => showToast({body: '예시 화면이에요 — 실제로는 나라장터 공고 페이지로 이동해요', uniqueID: 'g2b'})} />
      </Panel>
      {notice.preDeadlines && (
        <Panel title="투찰보다 먼저인 마감" level={3}>
          <List density="compact" hasDividers edge="flush">
            {notice.preDeadlines.map(d => (
              <ListItem
                key={d.k}
                label={<Text type="body">{d.k}</Text>}
                description={
                  <Text type="supporting" color="secondary">
                    {d.v}
                  </Text>
                }
                startContent={<StatusDot variant="warning" label="마감" />}
              />
            ))}
          </List>
        </Panel>
      )}
      <Panel title={`첨부파일 ${notice.attachments.length}개`} level={3}>
        <List density="compact" edge="outset">
          {notice.attachments.map(a => (
            <ListItem
              key={a.name}
              label={a.kind}
              description={a.name}
              startContent={<Icon icon={PaperClipIcon} size="sm" color="secondary" />}
              onClick={() => showToast({body: '예시 화면이에요 — 실제로는 원문 파일을 열어요', uniqueID: 'attach'})}
            />
          ))}
        </List>
      </Panel>
      <Panel title="이 발주처" level={3} tag desc={`최근 5년 · ${ag.market} 입찰`}>
        <MetadataList label={{position: 'start', width: 84}}>
          <MetadataListItem label="공고">{`${ag.notices5y}건`}</MetadataListItem>
          <MetadataListItem label="평균 참여">{`${ag.avg5y.toFixed(1)}곳`}</MetadataListItem>
          <MetadataListItem label="최종 낙찰 최다">{ag.topWinner}</MetadataListItem>
          <MetadataListItem label="차순위 낙찰">{secondText(ag)}</MetadataListItem>
          <MetadataListItem label="재투찰률">
            {ag.market === '도 단위' ? `최종 낙찰 업체 다음 공고 재참여 ${rebidText(ag)}` : '재투찰률은 도 단위 입찰에서만 봐요'}
          </MetadataListItem>
        </MetadataList>
      </Panel>
      <Panel title="내 메모" level={3}>
        <SegmentedControl label="결정" value={decision} onChange={v => setDecision(String(v))} layout="fill">
          <SegmentedControlItem value="검토 중" label="검토" />
          <SegmentedControlItem value="참여" label="참여" />
          <SegmentedControlItem value="보류" label="보류" />
          <SegmentedControlItem value="포기" label="포기" />
        </SegmentedControl>
        <TextArea label="이유" value={memo} onChange={v => setMemo(v)} description="나중에 ‘왜 안 들어갔지?’를 찾을 수 있게." />
      </Panel>
    </>
  );

  return (
    <VStack gap={6}>
      <HStack gap={2} vAlign="center">
        <Button label="맞춤 공고" variant="ghost" size="sm" icon={<Icon icon={ArrowLeftIcon} />} onClick={back} />
      </HStack>
      <VStack gap={3}>
        <HStack gap={2} vAlign="center" wrap="wrap">
          {verdictBadge(notice.verdict)}
          {marketBadge(notice.market)}
          {ddayBadge(notice.dday)}
          {notice.joined && <Badge variant="neutral" label={notice.joined} />}
          {levelBadge(notice.perTonLevel)}
        </HStack>
        <Heading level={1} textWrap="balance">
          {notice.title}
        </Heading>
        <Text type="supporting" color="secondary">
          {notice.agency} · {notice.method} · 게시 {notice.posted}
        </Text>
        <Text type="body" color="secondary" textWrap="pretty">
          {notice.oneLine}
        </Text>
        {canBrief && (
          <HStack gap={3} vAlign="center" wrap="wrap">
            <InterestButton n={notice} />
            <Text type="supporting" color="secondary">
              일정·기초금액 알림·개찰 알림은 관심 공고 + 참여 공고 기준이에요.
            </Text>
          </HStack>
        )}
      </VStack>
      {canBrief ? (
        <TabList value={curTab} onChange={v => setTab(v)} hasDivider>
          <Tab value="summary" label="공고 요약" />
          <Tab value="brief" label={`입찰 브리핑 · ${notice.market}`} endContent={<PhaseBadge />} />
        </TabList>
      ) : (
        <Text type="supporting" color="secondary">
          참가 불가 공고라 입찰 브리핑은 만들지 않아요.
        </Text>
      )}
      {curTab === 'brief' ? <BriefingTab notice={notice} /> : <TwoCol main={main} rail={rail} />}
      <Text type="supporting" color="secondary">
        가격(사정률)은 추천하지 않아요. 투찰은 나라장터에서 직접 해주세요.
      </Text>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 디스코드 알림 미리보기
// ---------------------------------------------------------------------------

function kindBadge(k: Alert['kind']) {
  const variant: Record<Alert['kind'], 'neutral' | 'blue' | 'orange' | 'red' | 'green'> = {
    '새 공고': 'blue',
    정정: 'orange',
    취소: 'red',
    '기초금액 발표': 'neutral',
    '아침 요약': 'neutral',
    '마감 겹침': 'orange',
    '마감 임박': 'orange',
    '경쟁 업체 낙찰': 'neutral',
    '최종 낙찰': 'green',
    '개찰 결과': 'green',
  };
  return <Badge variant={variant[k] ?? 'neutral'} label={k} />;
}

const CHANNELS = [
  {name: '#새공고', desc: '새 공고·정정·취소·기초금액·아침 요약'},
  {name: '#마감임박', desc: '마감 전날 알림 (2차)'},
  {name: '#개찰결과', desc: '내 순위·1순위와 차이·최종 낙찰'},
  {name: '#리포트', desc: '월간 리포트'},
];

function AlertsPage({open, nav}: {open: (id: string) => void; nav: (h: string) => void}) {
  const feed = (
    <Card padding={0}>
      <VStack gap={0}>
        {ALERTS.map((a, i) => (
          <VStack key={a.id} gap={0}>
            {i > 0 && <Divider />}
            <HStack gap={3} vAlign="start" padding={5}>
              <Avatar name="입찰 도우미" size="sm" />
              <StackItem size="fill" style={{minWidth: 0}}>
                <VStack gap={2}>
                  <HStack gap={2} vAlign="center" wrap="wrap">
                    <Text type="body" weight="semibold">
                      입찰 도우미
                    </Text>
                    <Badge variant="neutral" label="앱" />
                    <Text type="supporting" color="secondary" hasTabularNumbers>
                      {a.channel} · {tsLabel(a.ts)}
                    </Text>
                  </HStack>
                  <HStack gap={2} vAlign="center" wrap="wrap">
                    {kindBadge(a.kind)}
                    <Text type="body" weight="semibold" textWrap="pretty">
                      {a.title}
                    </Text>
                    {a.phase2 && <PhaseBadge />}
                  </HStack>
                  <VStack gap={1}>
                    {a.lines.map(l => (
                      <Text key={l} type="body" color="secondary" textWrap="pretty">
                        {l}
                      </Text>
                    ))}
                  </VStack>
                  {(a.noticeId || a.action) && (
                    <HStack gap={2} wrap="wrap">
                      {a.action && <Button label={a.action.label} size="sm" variant="primary" icon={<Icon icon={CalculatorIcon} />} onClick={() => nav(a.action!.to)} />}
                      {a.noticeId && <Button label="요약 전체 보기" size="sm" variant="secondary" onClick={() => open(a.noticeId!)} />}
                    </HStack>
                  )}
                </VStack>
              </StackItem>
            </HStack>
          </VStack>
        ))}
      </VStack>
    </Card>
  );
  return (
    <VStack gap={6} maxWidth={820}>
      <PageTitle
        title="디스코드 알림"
        desc="전용 디스코드 서버로 바로 와요. 대표님·직원이 같이 받고, 채널별로 나눠져요. 아래는 실제로 오는 모양이에요(최신이 위). 기초금액 발표·개찰 결과는 관심 공고 + 참여 공고 기준이에요."
      />
      <HStack gap={6} wrap="wrap" vAlign="start">
        {CHANNELS.map(c => (
          <VStack key={c.name} gap={0.5}>
            <Text type="body" weight="semibold">
              {c.name}
            </Text>
            <Text type="supporting" color="secondary">
              {c.desc}
            </Text>
          </VStack>
        ))}
      </HStack>
      {feed}
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 나의 투찰 기록
// ---------------------------------------------------------------------------

function resultBadge(r: MyBid['result']) {
  if (r === '1순위') return <Badge variant="green" label="1순위" />;
  if (r === '차순위 낙찰') return <Badge variant="green" label="차순위 낙찰" />;
  if (r === '하한 미달') return <Badge variant="orange" label="하한 미달" />;
  return <Badge variant="neutral" label="탈락" />;
}

function HistoryPage() {
  const showToast = useToast();
  const narrow = useNarrow();
  const g = SCORE['관내'];
  const cols: TableColumn<MyBid>[] = [
    {key: 'date', header: '개찰'},
    {
      key: 'title',
      header: '공고',
      renderCell: b => (
        <VStack gap={1}>
          <Text type="body">{b.title}</Text>
          <Text type="supporting" color="secondary">
            {b.agency} · 참가 {b.bidders}곳
          </Text>
        </VStack>
      ),
    },
    {key: 'rank', header: '내 순위'},
    {key: 'gap', header: '1순위와 차이'},
    {key: 'result', header: '결과', renderCell: b => resultBadge(b.result)},
    {key: 'memo', header: '메모'},
  ];
  return (
    <VStack gap={6}>
      <PageTitle title="나의 투찰 기록" desc="사업자번호로 나라장터 개찰 결과를 자동으로 모아요. 10년 치 과거 기록도 처음에 한 번 채워 넣어요." />
      <Ledger>
        <Figure label={`${MY_STATS.period} 투찰`} value={MY_STATS.bids} unit="건" hint={`그 전 12개월 ${MY_STATS.prevYearBids}건`} />
        <Figure label={`${MY_STATS.period} 1순위`} value={MY_STATS.wins} unit="건" hint={`${winRate(MY_STATS.wins, MY_STATS.bids)}%`} />
        <Figure label={`${MY_STATS.period} 하한 미달`} value={MY_STATS.miss['관내'] + MY_STATS.miss['도 단위']} unit="건" hint="예정가격이 높게 나온 경우" />
        <Figure label={`관내 1순위 비율 (${g.period})`} value={winRate(g.actual, g.n)} unit="%" hint={`${g.n}건 중 ${g.actual}건 · 똑같이 나눌 때 ${FAIR_GWAN}%`} tag />
      </Ledger>
      <Panel
        title="개찰 결과"
        action={<Button label="엑셀로 내보내기" variant="secondary" size="sm" onClick={() => showToast({body: '예시 화면이에요 — 실제로는 엑셀 파일을 내려받아요', uniqueID: 'xls'})} />}
      >
        {narrow ? (
          <List hasDividers edge="flush">
            {MY_BIDS.map(b => (
              <ListItem
                key={b.id}
                align="start"
                label={<Text type="body">{b.title}</Text>}
                description={
                  <Text type="supporting" color="secondary" hasTabularNumbers>
                    {`${b.date} · 참가 ${b.bidders}곳 · ${b.rank} · 차이 ${b.gap}`}
                  </Text>
                }
                endContent={resultBadge(b.result)}
              />
            ))}
          </List>
        ) : (
          <Table<MyBid> data={MY_BIDS} columns={cols} idKey="id" density="balanced" hasHover verticalAlign="middle" />
        )}
      </Panel>
      <Panel title="1순위는 이렇게 정해졌어요" tag desc={`${RI.title} (${RI.opening} 개찰)`}>
        <Stepper activeStep={4} orientation="vertical" label="1순위 결정 과정">
          <Step
            step={0}
            label={`예정가격 ${man1(RI.plan)} (사정률 ${sj4(RI.s)})`}
            description={`기초금액 ${man1(RI.base)} × ${RI.s}% — 복수예비가격 15개 중 업체들이 가장 많이 뽑은 4개의 평균`}
            status="success"
          />
          <Step step={1} label={`낙찰하한가 ${man1(RI.lower)}`} description={`예정가격 × ${RI.rate}%`} status="success" />
          <Step
            step={2}
            label={`1순위 ${RI.first.corp} ${man1(RI.first.amt)} (투찰률 ${RI.firstRate.toFixed(3)}%)`}
            description={`하한가 이상 중 가장 낮은 금액. 우리는 ${man1(RI.ours.amt)}(투찰률 ${RI.ours.bidRate.toFixed(3)}%)로 ${RI.ours.rank}위, 차이 ${RI.gapPct}%. 투찰률 = 투찰금액 ÷ 예정가격`}
            status="success"
          />
          <Step
            step={3}
            label={`근소 미달 ${RI.nearMiss.length}곳 · 단독응찰·유찰 아님`}
            description={RI.nearMiss.map(b => `${b.corp} ${man1(b.amt)} — 하한가보다 ${(((RI.lower - b.amt) / RI.lower) * 100).toFixed(2)}% 낮음`).join(' · ')}
            status="success"
          />
          <Step step={4} label={`최종 낙찰: ${RI.finalWinner}`} description={`${RI.finalAt} · ${RI.finalReason} → 차순위 낙찰`} status="success" />
        </Stepper>
        <Text type="supporting" color="secondary">
          결과를 설명할 뿐 다음 가격을 추천하지는 않아요.
        </Text>
      </Panel>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 분석 (2차) — 관내/도 단위 전환 시 모든 탭이 그 시장 데이터로 바뀐다
// ---------------------------------------------------------------------------

function PriceRef({market}: {market: MainMarket}) {
  const agency = MARKET_AGENCY[market];
  const brief = BRIEFS[agency];
  const past = brief.past;
  const [val, setVal] = useState(() => defaultSj(past));
  const parsed = parseSj(val);
  const sim = parsed.ok ? simulate(past, parsed.ratio) : null;
  const sc = SCORE[market];
  const bands = rivalStats(past).slice(0, market === '관내' ? 8 : 6);
  return (
    <VStack gap={5}>
      <Banner status="info" title="참고용 — 과거엔 이랬다" description="빈 구간·후보 값은 과거 데이터일 뿐이에요. 아래 성적표로 이 방법이 요즘 잘 맞는지 같이 보고, 최종 값은 대표님이 정해요." />
      <Card padding={5}>
        <VStack gap={4}>
          <Heading level={2}>{`성적표 — ${market} 전체 ${sc.period} ${sc.n}건`}</Heading>
          <Grid columns={{minWidth: 120, max: 3, repeat: 'fit'}} gap={5}>
            <Figure label="대표님 실제" value={sc.actual} unit="건" hint="1순위" />
            <Figure label="빈 구간 방식이었다면" value={sc.gap} unit="건" hint={`대표님보다 ${sc.actual - sc.gap}건 적음`} />
            <Figure label="평균값 방식이었다면" value={sc.mean} unit="건" hint="매달 1일 다시 계산" />
          </Grid>
        </VStack>
      </Card>
      <Grid columns={{minWidth: 320, max: 2, repeat: 'fit'}} gap={5}>
        <Panel title={`${agency} 예가(사정률) 추이`} desc={`${market} 관련 공고 최근 ${past.length}건`}>
          <STrend past={past} />
        </Panel>
        <Panel title="같이 들어오는 업체가 주로 쓰는 값" desc={`${agency} 최근 ${past.length}건 · 가운데 절반 · 입찰 브리핑과 같은 계산${market === '도 단위' ? ' · 자주 오는 순 6곳' : ''}`}>
          <List density="compact" hasDividers edge="flush">
            {bands.map(b => (
              <ListItem
                key={b.corp}
                label={<Text type="body">{b.corp}</Text>}
                description={<Text type="supporting" color="secondary" hasTabularNumbers>{`${sj4(b.lo)} ~ ${sj4(b.hi)}`}</Text>}
                endContent={<Text type="supporting" hasTabularNumbers>{`참여 ${b.n} · 1순위 ${b.w}`}</Text>}
              />
            ))}
          </List>
        </Panel>
      </Grid>
      <Panel title={`빈 구간 후보 (지난 ${past.length}건 기준, 예측 아님)`} desc="값 순서로 나열했고 우선순위가 없어요. 지난 공고를 되돌아본 값이라 다음 공고를 맞히는 값이 아니에요.">
        <GapCandidates past={past} />
        <Divider />
        <HStack gap={4} vAlign="end" wrap="wrap">
          <TextInput
            label="이 값이었다면 (사정률, 예: -0.5234)"
            value={val}
            onChange={x => setVal(x)}
            width={260}
            inputMode="decimal"
            status={parsed.ok ? undefined : {type: 'error', message: parsed.msg}}
          />
          {sim && (
            <Text type="body" textWrap="pretty">
              {`${agency} 최근 ${past.length}건 기준 → 1순위 `}
              <Text type="inherit" weight="semibold">{`${sim.wins}번`}</Text>
              {' · 2~3순위 '}
              <Text type="inherit" weight="semibold">{`${sim.r23}번`}</Text>
              {' · 하한 미달 '}
              <Text type="inherit" weight="semibold">{`${sim.miss}번`}</Text>
            </Text>
          )}
        </HStack>
        <Text type="supporting" color="secondary">
          ‘비슷한 공고’ = 같은 발주처 · 같은 시장(관내/도) · 최근 5년. 계산은 통계로 해서 AI 비용이 들지 않아요.
        </Text>
      </Panel>
    </VStack>
  );
}

function AnalysisPage() {
  const [tab, setTab] = useState('price-ref');
  const [market, setMarket] = useState<MainMarket>('관내');
  const agency = MARKET_AGENCY[market];
  const past = BRIEFS[agency].past;
  const ton = PER_TON.filter(p => p.market === market);
  const tonAvg = ton.reduce((p, t) => p + t.v, 0) / ton.length;
  const sDist = (() => {
    const xs = past.map(p => p.s - 100);
    const bins = Array.from({length: 9}, (_, k) => -0.8 + k * 0.2);
    return bins.map(b0 => ({bin: b0.toFixed(1), n: xs.filter(v => v >= b0 - 0.1 && v < b0 + 0.1).length}));
  })();
  const sc = SCORE[market];
  return (
    <VStack gap={6}>
      <PageTitle title="분석" tag desc="최근 5년 공개 데이터로 발주처·경쟁 업체·가격 흐름을 봐요. 관내 입찰과 도 단위 입찰은 판이 달라서 항상 따로 봐요." />
      <HStack gap={3} vAlign="center" wrap="wrap">
        <SegmentedControl label="시장" value={market} onChange={v => setMarket(v as MainMarket)}>
          <SegmentedControlItem value="관내" label="관내 입찰 (해솔군)" />
          <SegmentedControlItem value="도 단위" label="도 단위 입찰 (바람시 등)" />
        </SegmentedControl>
        <Text type="supporting" color="secondary">
          기준: 최근 5년 (2021.12~) · 개찰 결과 + 최종 낙찰자
        </Text>
      </HStack>
      <VStack gap={2}>
        <TabList value={tab} onChange={v => setTab(v)} hasDivider>
          <Tab value="price-ref" label="가격 참고 지표" />
          <Tab value="agency" label="발주처" />
          <Tab value="rival" label="경쟁 업체" />
          <Tab value="price" label="톤당 단가" />
          <Tab value="sajeong" label="사정률 분포" />
          <Tab value="me" label="우리 회사 진단" />
        </TabList>
        <TabHint />
      </VStack>
      {tab === 'price-ref' && <PriceRef market={market} key={market} />}
      {tab === 'agency' && (
        <Panel
          title={`발주처별 — ${market} 입찰`}
          desc={
            market === '도 단위'
              ? `재투찰률 = 최종 낙찰 업체가 같은 발주처의 다음 비슷한 용역에 다시 들어온 비율. 낮으면 손해였거나 까다로운 일이었다는 신호. 차순위 낙찰 = 1순위가 아닌 업체가 최종 낙찰된 건수(도 단위 전체 ${DO_SECOND}).`
              : '관내는 단골 업체가 늘 들어와서 재투찰률을 보지 않아요. 차순위 낙찰 = 1순위가 아닌 업체가 최종 낙찰된 건수.'
          }
        >
          <Table
            data={AGENCIES.filter(g => g.market === market)}
            idKey="id"
            density="balanced"
            columns={[
              {key: 'name', header: '발주처'},
              {key: 'notices', header: '공고(5년)'},
              {key: 'bidders', header: '평균 참여'},
              {key: 'top', header: '최종 낙찰 많은 업체'},
              {key: 'second', header: '차순위 낙찰'},
              ...(market === '도 단위' ? [{key: 'rebid' as const, header: '재투찰률'}] : []),
              {key: 'mine', header: '우리'},
            ]}
          />
        </Panel>
      )}
      {tab === 'rival' && (
        <Panel title={`경쟁 업체 — ${market} 입찰`} desc="같은 공고에서 마주친 업체(최근 5년). 가격 예측이 아니라 활동 지역과 변화만 보여줘요.">
          <Table
            data={RIVALS.filter(r => r.market === market)}
            idKey="id"
            density="balanced"
            columns={[
              {key: 'name', header: '업체'},
              {key: 'met', header: '마주친 공고'},
              {key: 'regions', header: '주 활동 발주처'},
              {key: 'wins', header: '1순위'},
              {key: 'trend', header: '최근 변화'},
            ]}
          />
        </Panel>
      )}
      {tab === 'price' && (
        <Panel
          title={`비슷한 공고 톤당 단가 (만 원) — ${market} 입찰`}
          desc="톤당 단가 = 기초금액 × 그 공고 낙찰하한율 ÷ 과업량. 공고 카드·상세·알림과 같은 계산이에요. 점선은 평균. 단가가 낮은 공고는 수익성을 먼저 확인하세요."
        >
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={ton} margin={{top: 20, right: 12, left: 0, bottom: 4}}>
              <CartesianGrid vertical={false} stroke={C.grid} />
              <XAxis dataKey="name" tick={tick} axisLine={false} tickLine={false} />
              <YAxis tick={tick} axisLine={false} tickLine={false} width={36} />
              <Tooltip />
              <Bar isAnimationActive={false} dataKey="v" fill={C.accent} radius={[3, 3, 0, 0]} name="톤당 단가(만 원)" />
              <ReferenceLine y={+tonAvg.toFixed(1)} stroke={C.warn} strokeDasharray="4 4" label={{value: `평균 ${tonAvg.toFixed(1)}`, fill: C.tick, fontSize: 12, position: 'top'}} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
      )}
      {tab === 'sajeong' && (
        <Panel title={`${agency} 사정률 분포 (최근 ${past.length}건)`} desc="예정가격이 어디쯤 나왔는지 보여주는 자료예요. 예정가격은 추첨으로 정해져서 분포는 참고용이에요. 가로축은 사정률(값 − 100).">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={sDist} margin={{top: 8, right: 12, left: 0, bottom: 4}}>
              <CartesianGrid vertical={false} stroke={C.grid} />
              <XAxis dataKey="bin" tick={tick} axisLine={false} tickLine={false} />
              <YAxis tick={tick} axisLine={false} tickLine={false} width={28} allowDecimals={false} />
              <Tooltip />
              <Bar isAnimationActive={false} dataKey="n" fill={C.accent} radius={[3, 3, 0, 0]} name="건수" />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
      )}
      {tab === 'me' && (
        <VStack gap={4}>
          <Ledger>
            <Figure label={`${market} 1순위율 (${sc.period})`} value={winRate(sc.actual, sc.n)} unit="%" hint={`${sc.n}건 중 ${sc.actual}건 · 전체 ${winRate(MY_STATS.wins, MY_STATS.bids)}%`} />
            <Figure label="0.1% 이내 근소 탈락" value={MY_STATS.near[market]} unit="건" hint="아깝게 2위" />
            <Figure label="하한 미달" value={MY_STATS.miss[market]} unit="건" hint="예정가격이 높게 나온 경우" />
            <Figure label="놓친 공고(자격 충족)" value={MY_STATS.missed[market]} unit="건" hint="알림 시작 후 0건 목표" tag />
          </Ledger>
          <Text type="supporting" color="secondary">
            가격 쪽은 ‘가격 참고 지표’ 탭의 성적표와 같이 봐요.
          </Text>
        </VStack>
      )}
      <Panel title="월간 판 변화 리포트" level={2}>
        <Text type="body" color="secondary" textWrap="pretty">
          매달 1일 디스코드 #리포트에 자동으로 올라가요: 관내·도 단위 경쟁 강도, 새로 들어온 업체, 놓친 공고, 단가 흐름.
        </Text>
      </Panel>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 공고 검색 (전체 + 사전규격·발주계획)
// ---------------------------------------------------------------------------

function SearchPage({open}: {open: (id: string) => void}) {
  const demo = useDemoToast();
  const narrow = useNarrow();
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('폐기물');
  const [org, setOrg] = useState('');
  const [ex, setEx] = useState('석면, 설계, 감리');
  const [paste, setPaste] = useState('');
  const verdictCell = (v: Judge | '-') => (v === '-' ? <Text type="body">-</Text> : verdictBadge(v));
  return (
    <VStack gap={6}>
      <PageTitle title="공고 검색" desc="맞춤 조건 밖의 공고까지 직접 찾아요. 검색 결과에도 자격 판정이 붙어요. 공고명을 누르면 상세로 가요." />
      <TabList value={tab} onChange={v => setTab(v)} hasDivider>
        <Tab value="all" label="입찰 공고" />
        <Tab value="pre" label="사전규격·발주계획" endContent={<PhaseBadge />} />
      </TabList>
      {tab === 'all' ? (
        <>
          <Card padding={5}>
            <VStack gap={4}>
              <Grid columns={{minWidth: 200, max: 3, repeat: 'fit'}} gap={4}>
                <TextInput label="공고명·키워드" value={q} onChange={v => setQ(v)} type="search" />
                <TextInput label="발주처" value={org} onChange={v => setOrg(v)} placeholder="예: 해솔군…" />
                <TextInput label="제외어" value={ex} onChange={v => setEx(v)} description="제외어는 공고명에만 적용돼요" />
              </Grid>
              <HStack gap={2} wrap="wrap" vAlign="center">
                <Token label="용역" color="gray" />
                <Token label="참가가능지역에 ○○도 포함 · 제한 없음 (인접 도 단독 제외)" color="gray" />
                <Token label="게시일 최근 30일" color="gray" />
                <Token label="계약방법 전체" color="gray" />
                <Button label="검색" size="sm" variant="primary" onClick={() => demo(`“${q}” 검색 결과는 아래 예시 목록으로 보여드려요`)} />
              </HStack>
              <Divider />
              <HStack gap={2} vAlign="end" wrap="wrap">
                <StackItem size="fill" style={{minWidth: 0}}>
                  <TextInput label="공고번호나 나라장터 주소 붙여넣기" value={paste} onChange={v => setPaste(v)} placeholder="공고번호 또는 https://www.g2b.go.kr/…" />
                </StackItem>
                <Button label="바로 불러오기" variant="secondary" onClick={() => open('n1')} />
              </HStack>
            </VStack>
          </Card>
          <Card padding={narrow ? 5 : 2}>
            {narrow ? (
              <List hasDividers edge="flush">
                {SEARCH_ROWS.map(r => (
                  <ListItem
                    key={r.id}
                    align="start"
                    onClick={() => open(r.noticeId)}
                    label={<Text type="body">{r.title}</Text>}
                    description={<Text type="supporting" color="secondary" hasTabularNumbers>{`${r.agency} · ${won(r.base)} · 마감 ${r.deadline}`}</Text>}
                    endContent={verdictCell(r.verdict)}
                  />
                ))}
              </List>
            ) : (
              <Table<SearchRow>
                data={SEARCH_ROWS}
                idKey="id"
                density="balanced"
                hasHover
                verticalAlign="middle"
                columns={[
                  {key: 'title', header: '공고', width: {type: 'proportional', value: 3, minWidth: 260}, renderCell: r => <Link href={`#/detail/${r.noticeId}`}>{r.title}</Link>},
                  {key: 'agency', header: '발주처'},
                  {key: 'method', header: '계약방법'},
                  {key: 'base', header: '기초금액', renderCell: r => <Text type="body">{won(r.base)}</Text>},
                  {key: 'deadline', header: '마감'},
                  {key: 'verdict', header: '자격', renderCell: r => verdictCell(r.verdict)},
                ]}
              />
            )}
          </Card>
        </>
      ) : (
        <Panel title="공고 전후 이야기" desc="관심 키워드·발주처의 발주계획과 사전규격을 모아 보고, 본공고가 나오면 같은 사업끼리 이어 보여줘요.">
          <Table<PreSpec>
            data={PRESPECS}
            idKey="id"
            density="balanced"
            columns={[
              {
                key: 'stage',
                header: '단계',
                renderCell: r => <Badge variant={r.stage === '본공고' ? 'green' : r.stage === '사전규격' ? 'blue' : 'neutral'} label={r.stage} />,
              },
              {key: 'title', header: '사업'},
              {key: 'agency', header: '발주처'},
              {key: 'when', header: '일정'},
              {key: 'note', header: '메모'},
            ]}
          />
        </Panel>
      )}
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 일정 (관심 + 참여 공고) · 진행 보드(2차)
// ---------------------------------------------------------------------------

function kindVariant(k: Sched['kind']) {
  if (k === '투찰 마감') return 'red' as const;
  if (k === '개찰') return 'green' as const;
  if (k === '현장설명') return 'blue' as const;
  return 'orange' as const;
}

function SchedulePage({open}: {open: (id: string) => void}) {
  const showToast = useToast();
  const {ids} = useInterest();
  const tr = tracked(ids);
  const sched = SCHEDULE.filter(s => tr.includes(s.noticeId));
  const overlaps = (() => {
    const by: Record<string, Set<string>> = {};
    sched.filter(s => s.kind === '투찰 마감').forEach(s => (by[s.date.slice(0, 5)] ??= new Set()).add(s.noticeId));
    return Object.entries(by).filter(([, v]) => v.size >= 2);
  })();
  return (
    <VStack gap={6}>
      <PageTitle
        title="일정"
        desc="관심 공고에 담거나 참여(참가 신청·투찰)한 공고의 참가등록·현장설명·투찰 마감·개찰이 자동으로 들어가요. 기초금액 발표·개찰 알림도 같은 기준이에요."
      />
      <HStack gap={3} wrap="wrap" vAlign="center">
        <Button
          label="휴대폰 캘린더에 구독(ICS)"
          variant="secondary"
          size="sm"
          icon={<Icon icon={CalendarDaysIcon} />}
          onClick={() => showToast({body: '예시 화면이에요 — 구독 주소를 복사하면 휴대폰 캘린더에 자동 표시돼요', uniqueID: 'ics'})}
        />
        <PhaseBadge />
        {overlaps.map(([d, v]) => (
          <HStack key={d} gap={2} vAlign="center">
            <Badge variant="orange" label={`${d.replace('.', '/')} 투찰 마감 ${v.size}건 겹침`} />
            <PhaseBadge />
          </HStack>
        ))}
      </HStack>
      <Panel title="다가오는 일정" desc={`관심 공고 ${ids.length}건 + 참여 공고 ${NOTICES.filter(n => n.joined).length}건`}>
        {sched.length ? (
          <List density="compact" hasDividers edge="flush">
            {sched.map(s => {
              const n = noticeById(s.noticeId)!;
              return (
                <ListItem
                  key={s.id}
                  onClick={() => open(n.id)}
                  label={<Text type="body">{n.title}</Text>}
                  description={
                    <Text type="supporting" color="secondary" hasTabularNumbers>
                      {`${s.date} · ${n.joined ?? '관심 공고'}`}
                    </Text>
                  }
                  endContent={<Badge variant={kindVariant(s.kind)} label={s.kind} />}
                />
              );
            })}
          </List>
        ) : (
          <EmptyState title="일정이 없어요" description="공고 카드에서 ‘관심 공고에 담기’를 누르면 일정이 들어와요." isCompact />
        )}
      </Panel>
      <VStack gap={3}>
        <HStack gap={2} vAlign="center">
          <Heading level={2}>진행 보드</Heading>
          <PhaseBadge />
        </HStack>
        <Grid columns={{minWidth: 200, max: 4, repeat: 'fit'}} gap={4}>
          {BOARD(ids).map(c => (
            <Card key={c.col} padding={4}>
              <VStack gap={2}>
                <HStack hAlign="between" vAlign="center">
                  <Heading level={3}>{c.col}</Heading>
                  <Badge variant="neutral" label={String(c.items.length)} />
                </HStack>
                <List density="compact" hasDividers edge="flush">
                  {c.items.map(i => (
                    <ListItem key={i} label={<Text type="supporting">{i}</Text>} />
                  ))}
                </List>
              </VStack>
            </Card>
          ))}
        </Grid>
      </VStack>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 낙찰 정보
// ---------------------------------------------------------------------------

function AwardsPage() {
  const narrow = useNarrow();
  return (
    <VStack gap={6}>
      <PageTitle title="낙찰 정보" desc="관심 지역·업종의 최근 개찰 결과를 발주처·업체로 찾아봐요. 투찰률 = 1순위 투찰금액 ÷ 예정가격." />
      <Panel title="최근 개찰 결과">
        {narrow ? (
          <List hasDividers edge="flush">
            {AWARDS.map(a => (
              <ListItem
                key={a.id}
                align="start"
                label={<Text type="body">{a.title}</Text>}
                description={
                  <Text type="supporting" color="secondary" hasTabularNumbers>{`${a.date} · ${a.agency} · 참가 ${a.bidders}곳 · 투찰률 ${a.rate} · 최종 낙찰 ${a.final}`}</Text>
                }
                endContent={
                  <VStack gap={0.5}>
                    <Text type="body" weight="semibold" justify="end">
                      {a.winner}
                    </Text>
                    <Text type="supporting" color="secondary" justify="end">
                      {man1(a.amount)}
                    </Text>
                  </VStack>
                }
              />
            ))}
          </List>
        ) : (
          <Table<Award>
            data={AWARDS}
            idKey="id"
            density="balanced"
            hasHover
            columns={[
              {key: 'date', header: '개찰'},
              {key: 'title', header: '공고', width: {type: 'proportional', value: 3, minWidth: 240}},
              {key: 'agency', header: '발주처'},
              {key: 'bidders', header: '참가', renderCell: a => <Text type="body">{a.bidders}곳</Text>},
              {key: 'winner', header: '1순위', renderCell: a => (a.winner === '우리 회사' ? <Badge variant="green" label="우리 회사" /> : <Text type="body">{a.winner}</Text>)},
              {key: 'rate', header: '투찰률'},
              {key: 'amount', header: '1순위 금액', renderCell: a => <Text type="body">{man1(a.amount)}</Text>},
              {key: 'final', header: '최종 낙찰', renderCell: a => (a.final.startsWith('우리 회사') ? <Badge variant="green" label={a.final} /> : <Text type="body">{a.final}</Text>)},
            ]}
          />
        )}
      </Panel>
      <Panel title="최근 30일 1순위 업체 순위 (관심 지역)" tag>
        <Table
          data={MONTHLY_TOP}
          idKey="id"
          density="compact"
          columns={[
            {key: 'rank', header: '순위'},
            {key: 'name', header: '업체'},
            {key: 'wins', header: '1순위'},
            {key: 'region', header: '주 발주처'},
          ]}
        />
      </Panel>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 계산기·자료
// ---------------------------------------------------------------------------

/** 계산 과정 한 줄: 기호 · 항목 · 값(오른쪽 정렬) */
function CalcRow({op, label, value, isTotal}: {op: string; label: string; value: string; isTotal?: boolean}) {
  return (
    <HStack gap={3} vAlign="center" hAlign="between">
      <HStack gap={3} vAlign="center">
        <VStack width={16} style={{flexShrink: 0}}>
          <Text type="body" color="secondary" hasTabularNumbers justify="center">
            {op}
          </Text>
        </VStack>
        <Text type="body" weight={isTotal ? 'semibold' : 'normal'}>
          {label}
        </Text>
      </HStack>
      <Text type={isTotal ? 'display-3' : 'body'} weight={isTotal ? 'semibold' : 'medium'} hasTabularNumbers justify="end">
        {value}
      </Text>
    </HStack>
  );
}

function ToolsPage({notice}: {notice: Notice}) {
  const [base, setBase] = useState(String(notice.base));
  const [sj, setSj] = useState('0.0000');
  const [lr, setLr] = useState(String(notice.lowerRate));
  const bRaw = base.replace(/,/g, '').trim();
  const bOk = /^\d+$/.test(bRaw) && Number(bRaw) > 0;
  const b = bOk ? Number(bRaw) : 0;
  const sjP = parseSj(sj);
  const lrOk = /^\d+(\.\d+)?$/.test(lr.trim()) && Number(lr) >= 80 && Number(lr) <= 100;
  const allOk = bOk && sjP.ok && lrOk;
  const plan = allOk && sjP.ok ? (b * sjP.ratio) / 100 : 0;
  const amt = allOk ? Math.ceil((plan * Number(lr)) / 100) : 0;
  const dash = '—';
  return (
    <VStack gap={6}>
      <PageTitle title="계산기·자료" desc="공고를 고르면 기초금액·하한율이 자동으로 채워져요. 사정률은 대표님이 직접 넣어요(추천하지 않아요)." />
      <Grid columns={{minWidth: 320, max: 2, repeat: 'fit'}} gap={5}>
        <Panel title="투찰금액 계산기" desc={`불러온 공고: ${notice.title}`}>
          <TextInput
            label="기초금액(원)"
            value={base}
            onChange={v => setBase(v)}
            inputMode="numeric"
            description={bOk ? `${fmt.format(b)}원` : undefined}
            status={bOk ? undefined : {type: 'error', message: '숫자로만 넣어 주세요. 예: 31900000'}}
          />
          <Grid columns={{minWidth: 140, max: 2, repeat: 'fit'}} gap={4}>
            <TextInput
              label="사정률 — 직접 입력 (예: -0.5234)"
              value={sj}
              onChange={v => setSj(v)}
              inputMode="decimal"
              status={sjP.ok ? undefined : {type: 'error', message: sjP.msg}}
            />
            <TextInput
              label="낙찰하한율(%)"
              value={lr}
              onChange={v => setLr(v)}
              inputMode="decimal"
              status={lrOk ? undefined : {type: 'error', message: '80 ~ 100 사이 숫자로 넣어 주세요. 예: 87.745'}}
            />
          </Grid>
          <Divider />
          <VStack gap={3}>
            <CalcRow op="" label="기초금액" value={bOk ? `${fmt.format(b)}원` : dash} />
            <CalcRow op="×" label="사정률" value={sjP.ok ? sj.trim() : dash} />
            <CalcRow op="=" label="예정가격(가정)" value={allOk ? `${fmt.format(Math.round(plan))}원` : dash} />
            <CalcRow op="×" label="낙찰하한율" value={lrOk ? `${lr.trim()}%` : dash} />
            <Divider variant="strong" />
            <CalcRow op="=" label="투찰금액" value={allOk ? `${fmt.format(amt)}원` : dash} isTotal />
          </VStack>
          <Text type="supporting" color="secondary">
            {allOk ? '원 단위 절상 · A값 적용 공고는 A값을 빼고 계산해요' : '입력을 고치면 바로 계산해요'}
          </Text>
        </Panel>
        <Panel title="낙찰하한율표" desc="예시 값이에요. 실제 표는 기준 개정 이력과 함께 보여줘요. 적격심사 점수 계산기는 3차(선택).">
          <Table
            data={LOWER_RATES}
            idKey="id"
            density="compact"
            columns={[
              {key: 'org', header: '구분'},
              {key: 'range', header: '금액'},
              {key: 'rate', header: '하한율'},
            ]}
          />
        </Panel>
      </Grid>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 설정
// ---------------------------------------------------------------------------

/** 설정 한 묶음: 왼쪽 제목·설명, 오른쪽 카드 (좁으면 세로) */
function SettingsGroup({title, desc, tag, children}: {title: string; desc: string; tag?: boolean; children: ReactNode}) {
  const stacked = useMediaQuery('(max-width: 1000px)', false);
  const head = (
    <VStack gap={1} width={stacked ? undefined : 240} style={{flexShrink: 0}}>
      <HStack gap={2} vAlign="center">
        <Heading level={2}>{title}</Heading>
        {tag && <PhaseBadge />}
      </HStack>
      <Text type="supporting" color="secondary" textWrap="pretty">
        {desc}
      </Text>
    </VStack>
  );
  const body = (
    <Card padding={5}>
      <VStack gap={4}>{children}</VStack>
    </Card>
  );
  if (stacked)
    return (
      <VStack gap={3}>
        {head}
        {body}
      </VStack>
    );
  return (
    <HStack gap={8} vAlign="start">
      {head}
      <StackItem size="fill" style={{minWidth: 0}}>{body}</StackItem>
    </HStack>
  );
}

function TokenRow({label, children}: {label: string; children: ReactNode}) {
  return (
    <VStack gap={2}>
      <Text type="body" weight="semibold">
        {label}
      </Text>
      <HStack gap={2} wrap="wrap">
        {children}
      </HStack>
    </VStack>
  );
}

const STAGE_ALERT: {v: Judge; how: string}[] = [
  {v: '참가 가능', how: '바로 알림 (#새공고)'},
  {v: '공동수급', how: '참고 알림 — 어떤 업종과 짝지어야 하는지 같이 (#새공고)'},
  {v: '업종 문의', how: '전화 문의 알림 — 물어볼 것 포함, 재공고로 바뀌면 다시 알림 (#새공고)'},
  {v: '참가 불가', how: '알림 없음 — 아침 요약과 웹에서만'},
];

function SettingsPage() {
  const demo = useDemoToast();
  const [biz, setBiz] = useState('000-00-00000');
  const [alerts, setAlerts] = useState({notice: true, change: true, base: true, result: true, final: true, morning: true, deadline: false});
  const set = (k: keyof typeof alerts) => (v: boolean) => setAlerts({...alerts, [k]: v});
  const switches: {label: string; description: string; value: boolean; onChange: (v: boolean) => void; phase2?: boolean}[] = [
    {label: '새 공고', description: '올라오는 즉시 · 판정 단계별 방식은 위 표 · #새공고', value: alerts.notice, onChange: set('notice')},
    {label: '정정 · 취소', description: '바뀐 항목만 · #새공고', value: alerts.change, onChange: set('change')},
    {label: '기초금액 발표', description: '관심 공고 + 참여 공고 · #새공고', value: alerts.base, onChange: set('base')},
    {label: '개찰 결과', description: '관심 공고 + 참여 공고 · 내 순위·1순위와 차이 · 2·3순위면 ‘적격심사 지켜볼 것’ · #개찰결과', value: alerts.result, onChange: set('result')},
    {label: '최종 낙찰 확정', description: '적격심사 후 최종 낙찰자 확정 시 · #개찰결과', value: alerts.final, onChange: set('final')},
    {label: '아침 요약', description: '매일 아침 · 참가 가능 / 공동수급 / 업종 문의 / 참가 불가 개수와 목록', value: alerts.morning, onChange: set('morning')},
    {label: '마감 임박', description: '마감 전날 낮 12:00 · 관심 공고 + 참여 공고 · #마감임박 (기본 꺼짐)', value: alerts.deadline, onChange: set('deadline'), phase2: true},
  ];
  return (
    <VStack gap={8}>
      <PageTitle title="설정" desc="처음 한 번 등록하면 맞는 공고·자격 판정·알림이 자동으로 와요." />
      <SettingsGroup title="회사 정보" desc="자격 대조 기준이에요. 공고의 참가자격과 이 정보를 맞춰 봐요.">
        <TextInput label="사업자번호" value={biz} onChange={v => setBiz(v)} description="내 투찰 기록을 개찰 결과에서 찾는 데 써요." width={280} inputMode="numeric" />
        <Divider />
        <TokenRow label="허가 업종">
          <Token label="폐기물 처리업(허가 종류)" color="blue" />
          <Token label="폐기물 수집·운반업" color="blue" />
        </TokenRow>
        <TokenRow label="소재지 · 장비 · 처리능력">
          <Token label="본점: ○○도 해솔군" color="gray" />
          <Token label="5톤 집게차 5대" color="gray" />
          <Token label="25톤 암롤 1대" color="gray" />
          <Token label="처리능력 30톤/일" color="gray" />
          <Token label="허용보관량 500톤" color="gray" />
        </TokenRow>
      </SettingsGroup>
      <Divider />
      <SettingsGroup title="맞춤 조건" desc="조건마다 지역·키워드·금액을 따로 정해요. 제외어가 공고명에 들어간 공고는 빼고 보여드려요.">
        <TokenRow label="조건 1 · 해양쓰레기">
          <Token label="○○도 · 인접 도" color="gray" />
          <Token label="해양쓰레기 · 폐어구 · 부유 · 침적" color="blue" />
          <Token label="용역" color="gray" />
        </TokenRow>
        <Divider />
        <TokenRow label="조건 2 · 폐기물 처리">
          <Token label="○○도" color="gray" />
          <Token label="폐기물 · 재활용" color="blue" />
          <Token label="기초금액 1,000만 원 이상" color="gray" />
        </TokenRow>
        <Divider />
        <TokenRow label="제외어 · 제외 발주처">
          <Token label="석면" color="red" />
          <Token label="음식물" color="red" />
          <Token label="설계" color="red" />
          <Token label="감리" color="red" />
        </TokenRow>
        <Text type="supporting" color="secondary" textWrap="pretty">
          제외어는 공고명에만 적용돼요. 업종 이름(예: 건설폐기물)은 제외어로 넣지 마세요 — 업종 문의로 들어갈 수 있는 공고까지 빠져요.
        </Text>
        <HStack gap={2} wrap="wrap" vAlign="center">
          <Button label="조건 추가" variant="secondary" size="sm" onClick={() => demo('실제로는 지역·키워드·금액을 고르는 창이 열려요')} />
          <Button label="투찰 이력으로 조건 추천받기" variant="ghost" size="sm" onClick={() => demo('2차 기능 — 지난 투찰 기록에서 자주 들어간 발주처·키워드를 조건으로 제안해요')} />
          <PhaseBadge />
        </HStack>
      </SettingsGroup>
      <Divider />
      <SettingsGroup title="전화 문의 체크리스트" desc="공고마다 첨부에서 확인하고, 없거나 애매하면 ‘전화로 물어볼 것’으로 알려줘요. 업종 문의 공고엔 ‘재활용업 참가 가능 여부’가 자동으로 붙어요.">
        <HStack gap={2} wrap="wrap">
          <Token label="암롤박스 비치·규격(10/30루베)" color="gray" />
          <Token label="계량 방식·장소·비용" color="gray" />
          <Token label="처리 품목·성상" color="gray" />
          <Token label="반출 일정·작업 시간" color="gray" />
          <Token label="섬 지역 배편·항만료" color="gray" />
          <Token label="차량 진입 톤수" color="gray" />
        </HStack>
        <HStack gap={2}>
          <Button label="항목 추가" variant="secondary" size="sm" onClick={() => demo('실제로는 새 항목 이름을 넣는 칸이 열려요')} />
        </HStack>
      </SettingsGroup>
      <Divider />
      <SettingsGroup title="디스코드 알림" desc="함께 받는 사람: 대표님 · 직원 1명 (디스코드 서버 멤버). 참가 불가 공고는 알림에서 빼고 아침 요약·웹에서만 보여줘요.">
        <VStack gap={2}>
          <Text type="body" weight="semibold">
            자격 판정 4단계별 알림 방식
          </Text>
          <List density="compact" hasDividers edge="flush">
            {STAGE_ALERT.map(s => (
              <ListItem key={s.v} label={<Text type="body">{s.how}</Text>} startContent={verdictBadge(s.v)} />
            ))}
          </List>
        </VStack>
        <Divider />
        <VStack gap={0}>
          {switches.map((s, i) => (
            <VStack key={s.label} gap={0}>
              {i > 0 && <Divider />}
              <HStack gap={2} vAlign="start" paddingBlock={3}>
                <Switch label={s.label} description={s.description} value={s.value} onChange={s.onChange} />
                {s.phase2 && <PhaseBadge />}
              </HStack>
            </VStack>
          ))}
        </VStack>
      </SettingsGroup>
      <Divider />
      <SettingsGroup title="회사 서류 만료일" tag desc={`만료 30일·7일 전에 디스코드로 알려줘요. 남은 기간은 오늘(${TODAY.m}/${TODAY.d}) 기준.`}>
        <Table
          data={DOCS}
          idKey="id"
          density="compact"
          columns={[
            {key: 'name', header: '서류'},
            {key: 'until', header: '만료일'},
            {key: 'left', header: '남은 기간'},
          ]}
        />
      </SettingsGroup>
    </VStack>
  );
}

// ---------------------------------------------------------------------------
// 앱 셸
// ---------------------------------------------------------------------------

type NavKey = Exclude<Page, 'detail'>;
const NAV_GROUPS: {title: string; items: {key: NavKey; label: string; icon: typeof ChartBarIcon; count?: string}[]}[] = [
  {
    title: '공고',
    items: [
      {key: 'home', label: '오늘', icon: HomeIcon},
      {key: 'notices', label: '맞춤 공고', icon: DocumentMagnifyingGlassIcon, count: String(ACTIVE.length)},
      {key: 'search', label: '공고 검색', icon: MagnifyingGlassIcon},
      {key: 'alerts', label: '디스코드 알림', icon: BellAlertIcon, count: '2'},
    ],
  },
  {
    title: '업무',
    items: [
      {key: 'schedule', label: '일정', icon: CalendarDaysIcon},
      {key: 'history', label: '나의 투찰 기록', icon: ClipboardDocumentListIcon},
      {key: 'tools', label: '계산기', icon: CalculatorIcon},
    ],
  },
  {
    title: '데이터',
    items: [
      {key: 'awards', label: '낙찰 정보', icon: TrophyIcon},
      {key: 'analysis', label: '분석', icon: ChartBarIcon},
    ],
  },
];

type Mode = 'light' | 'dark' | 'system';
const MODE_KEY = 'bid-demo-mode';
const MODE_NEXT: Record<Mode, Mode> = {light: 'dark', dark: 'system', system: 'light'};
const MODE_LABEL: Record<Mode, string> = {light: '밝게', dark: '어둡게', system: '기기 설정'};
const MODE_ICON = {light: SunIcon, dark: MoonIcon, system: ComputerDesktopIcon};

/** 주소 뒤 #/page/id/tab 로 화면을 기억해요 (뒤로 가기·새로고침 지원) */
function readHash(): {page: Page; id: string; tab: string} {
  const [p, id, tab] = window.location.hash.replace(/^#\/?/, '').split('/');
  const page = PAGES.includes(p as Page) ? (p as Page) : 'home';
  return {page, id: id || '', tab: tab === 'brief' ? 'brief' : 'summary'};
}

function loadInterest(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(INTEREST_KEY) ?? 'null');
    return Array.isArray(v) ? v : DEFAULT_INTEREST;
  } catch {
    return DEFAULT_INTEREST;
  }
}

export default function App() {
  const [route, setRoute] = useState(readHash);
  const [mode, setMode] = useState<Mode>(() => (localStorage.getItem(MODE_KEY) as Mode) || 'light');
  const [interest, setInterest] = useState<string[]>(loadInterest);
  const narrow = useNarrow();
  const {page, id: noticeId, tab} = route;
  const found = noticeById(noticeId);
  const navKey: NavKey = page === 'detail' ? 'notices' : page;

  useEffect(() => {
    const onHash = () => {
      // 건너뛰기 링크(#astryx-app-shell-main) 같은 일반 앵커는 화면 전환이 아님
      if (window.location.hash && !window.location.hash.startsWith('#/')) return;
      const next = readHash();
      setRoute(prev => {
        // 탭만 바뀌면 스크롤은 그대로, 화면이 바뀌면 맨 위로
        if (prev.page !== next.page || prev.id !== next.id) window.scrollTo({top: 0});
        return next;
      });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const interestApi: InterestApi = {
    ids: interest,
    toggle: id =>
      setInterest(prev => {
        const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
        localStorage.setItem(INTEREST_KEY, JSON.stringify(next));
        return next;
      }),
  };

  const nav = (hash: string) => {
    window.location.hash = hash;
  };
  const go = (p: Page) => nav(`/${p}`);
  const open = (id: string) => nav(`/detail/${id}`);
  const cycleMode = () => {
    const next = MODE_NEXT[mode];
    localStorage.setItem(MODE_KEY, next);
    setMode(next);
  };

  return (
    <Theme theme={themes[defaultThemeSlug]} mode={mode}>
      <InterestCtx.Provider value={interestApi}>
        <AppShell
          height="auto"
          variant="wash"
          contentPadding={narrow ? 4 : 8}
          banner={<Banner status="warning" container="section" title="완성 화면 예시(데모)" description="기관·업체 이름과 숫자는 모두 예시예요. PRD v1.4 기준." />}
          topNav={
            <TopNav
              heading={
                <Text type="large" weight="bold">
                  입찰 도우미
                </Text>
              }
              endContent={
                <HStack gap={2} vAlign="center">
                  {!narrow && (
                    <HStack gap={2} vAlign="center">
                      <StatusDot variant="success" label="수집 정상" />
                      <Text type="supporting" color="secondary" hasTabularNumbers>
                        {TODAY.collected} 수집
                      </Text>
                    </HStack>
                  )}
                  <Button label="알림" variant="ghost" size="sm" isIconOnly icon={<Icon icon={BellAlertIcon} />} onClick={() => go('alerts')} />
                  <Button label={`화면 모드: ${MODE_LABEL[mode]}`} variant="ghost" size="sm" isIconOnly icon={<Icon icon={MODE_ICON[mode]} />} onClick={cycleMode} />
                  <Avatar name="대표" size="sm" />
                </HStack>
              }
            />
          }
          sideNav={
            <SideNav
              header={<SideNavHeading heading="(유)○○환경" subheading="○○도 해솔군 · 폐기물 처리" />}
              footer={<SideNavItem label="설정" icon={<Icon icon={Cog6ToothIcon} />} isSelected={navKey === 'settings'} onClick={() => go('settings')} />}
            >
              {NAV_GROUPS.map(g => (
                <SideNavSection key={g.title} title={g.title}>
                  {g.items.map(i => (
                    <SideNavItem
                      key={i.key}
                      label={i.label}
                      icon={<Icon icon={i.icon} />}
                      isSelected={navKey === i.key}
                      onClick={() => go(i.key)}
                      endContent={i.count ? <Badge variant="neutral" label={i.count} /> : undefined}
                    />
                  ))}
                </SideNavSection>
              ))}
            </SideNav>
          }
        >
          <VStack gap={6} maxWidth={1180}>
            {page === 'home' && <HomePage open={open} go={go} />}
            {page === 'notices' && <NoticesPage open={open} />}
            {page === 'detail' &&
              (found ? (
                <DetailPage key={found.id} notice={found} back={() => go('notices')} tab={tab} setTab={t => nav(`/detail/${found.id}/${t}`)} />
              ) : (
                <NoticesPage open={open} notFound />
              ))}
            {page === 'alerts' && <AlertsPage open={open} nav={nav} />}
            {page === 'history' && <HistoryPage />}
            {page === 'analysis' && <AnalysisPage />}
            {page === 'search' && <SearchPage open={open} />}
            {page === 'schedule' && <SchedulePage open={open} />}
            {page === 'awards' && <AwardsPage />}
            {page === 'tools' && <ToolsPage key={noticeId || 'n3'} notice={noticeById(noticeId) ?? noticeById('n3')!} />}
            {page === 'settings' && <SettingsPage />}
          </VStack>
        </AppShell>
      </InterestCtx.Provider>
    </Theme>
  );
}
