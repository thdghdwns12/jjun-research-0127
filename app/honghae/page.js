import Link from 'next/link';

export const dynamic = 'force-dynamic';

const DATA_URL = 'https://raw.githubusercontent.com/thdghdwns12/jjun-research/main/data/latest.json';
const statusText = { pass: '정상', partial: '보강 중', failed: '입력 필요' };
const agentNames = {
  cio: ['CIO', '◎'], supply: ['수급', '↕'], industry: ['산업', '◇'],
  market_highs: ['시장·신고가', '⌁'], news_disclosure: ['공시·뉴스', '▤'],
  company_analysis: ['기업분석', '▦'], stock_ideas: ['아이디어', '✦'],
};
const missingNames = {
  krx_investor_flow: 'KRX 세부 투자주체 수급', market_universe_history: '전 종목 누적 이력',
  semiconductor_exports: '반도체 수출', cosmetics_exports: '화장품 수출',
  shipping_rates: '해상 운임', dram_prices: 'DRAM 가격', oil_prices: '원유 가격',
};

async function loadResearch() {
  try {
    const response = await fetch(DATA_URL, { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return { data: await response.json(), error: null };
  } catch (error) {
    return { data: null, error: '최신 리서치 데이터를 불러오지 못했습니다. 잠시 후 다시 확인해주세요.' };
  }
}

const num = (value, digits = 0) => value == null ? '-' : Number(value).toLocaleString('ko-KR', { maximumFractionDigits: digits });
const pct = value => value == null ? '-' : `${Number(value) >= 0 ? '+' : ''}${Number(value).toFixed(1)}%`;
const date = value => value ? String(value).replaceAll('-', '.') : '-';

export default async function HonghaePage() {
  const { data, error } = await loadResearch();
  if (!data) return <main className="hh-page"><div className="hh-shell"><Link className="hh-back" href="/">쭌 터미널로 돌아가기</Link><div className="hh-error"><b>데이터 연결 대기 중</b><p>{error}</p></div></div></main>;

  const ideas = data.ideas || [];
  const agents = data.agents || [];
  const indicators = Object.fromEntries((data.indicators || []).map(item => [item.indicator, item]));
  const exports = data.export_signals || [];
  const missing = [...new Set(agents.flatMap(agent => agent.missing_data || []))];
  const complete = agents.length ? Math.round(agents.filter(agent => agent.status === 'pass').length / agents.length * 100) : 0;

  return <main className="hh-page">
    <header className="hh-top"><div className="hh-shell hh-nav">
      <Link className="hh-brand" href="/"><span>쭌</span><b>JJun Terminal</b></Link>
      <div className="hh-nav-links"><a href="#ideas">후보</a><a href="#agents">에이전트</a><a href="#market">시장</a><a href="#requests">보강 요청</a></div>
      <Link className="hh-back" href="/">터미널 홈</Link>
    </div></header>

    <div className="hh-shell">
      <section className="hh-hero">
        <div><span className="hh-kicker">HONGHAE DAILY RESEARCH · {date(data.as_of)}</span><h1>오늘의 판단을<br/><em>한 화면에.</em></h1><p>{data.cio?.summary || '최종 판단을 준비 중입니다.'}</p></div>
        <aside className="hh-decision"><span>CIO 최종 상태</span><strong>{data.cio?.status === 'pass' ? '검증 완료' : '추가 검증 필요'}</strong><p>추천이 아니라 리서치 우선순위입니다.</p><div><small>데이터 완성도</small><b>{complete}%</b></div><i><u style={{ width: `${complete}%` }}/></i></aside>
      </section>

      <section className="hh-section" id="ideas">
        <div className="hh-heading"><div><span>RESEARCH QUEUE</span><h2>오늘 먼저 볼 종목</h2></div><p>가격·공시·재무 신호를 합친 검토 순서</p></div>
        <div className="hh-idea-grid">{ideas.slice(0, 3).map((item, index) => <article className="hh-idea" key={item.stock_code}>
          <div className="hh-idea-top"><span>0{index + 1}</span><b>{item.research_priority || '관찰'}</b></div>
          <h3>{item.company}</h3><div className="hh-price"><strong>{num(item.close)}원</strong><span className={Number(item.return_20d_pct) >= 0 ? 'up' : 'down'}>20일 {pct(item.return_20d_pct)}</span></div>
          <p><b>왜 지금?</b>{item.why_now || '근거 확인 중'}</p>
          <dl><div><dt>PBR</dt><dd>{item.price_to_book == null ? '-' : `${Number(item.price_to_book).toFixed(2)}배`}</dd></div><div><dt>변동성</dt><dd>{pct(item.volatility_20d_pct).replace('+', '')}</dd></div></dl>
          <div className="hh-reject"><span>먼저 볼 반대 근거</span>{item.first_rejection || item.kill_conditions || '핵심 근거 소멸 여부'}</div>
        </article>)}</div>
      </section>

      <section className="hh-market" id="market"><div className="hh-section">
        <div className="hh-heading light"><div><span>MARKET PULSE</span><h2>판단 전 시장 온도</h2></div><p>후보보다 먼저 보는 위험 환경</p></div>
        <div className="hh-market-grid">{[
          ['VIX', indicators.VIXCLS, '변동성'], ['원/달러', indicators.DEXKOUS, '환율'],
          ['미국 10년', indicators.DGS10, '할인율'], ['WTI', indicators.WTI, '원가'],
        ].map(([label, item, note]) => <div key={label}><span>{label}</span><strong>{num(item?.value, 2)}{item?.unit === '%' ? '%' : ''}</strong><small>{note} · {date(item?.date)}</small></div>)}</div>
        {exports.length > 0 && <div className="hh-export"><b>반도체 수출 신호</b>{exports.slice(0, 5).map((item, index) => <span key={`${item.basket}-${item.country}-${index}`}>{item.label} · {item.country} · ${(Number(item.export_value_usd || 0) / 1000000).toFixed(0)}m</span>)}</div>}
      </div></section>

      <section className="hh-section" id="agents">
        <div className="hh-heading"><div><span>RESEARCH TEAM</span><h2>7개 에이전트 상태</h2></div><p>데이터가 없으면 의견을 만들지 않고 이유를 표시합니다.</p></div>
        <div className="hh-agent-grid">{agents.map(agent => {
          const [name, icon] = agentNames[agent.agent] || [agent.agent, '·'];
          return <article key={agent.agent}><div className="hh-agent-head"><i>{icon}</i><div><h3>{name}</h3><small>기준 {date(agent.as_of)}</small></div><b className={agent.status}>{statusText[agent.status] || agent.status}</b></div><p>{agent.summary}</p>{(agent.missing_data || []).length > 0 && <div className="hh-missing-mini">미확보 {agent.missing_data.length}개</div>}</article>;
        })}</div>
      </section>

      <section className="hh-section" id="requests">
        <div className="hh-heading"><div><span>ACTION NEEDED</span><h2>다음으로 채울 데이터</h2></div><p>부족하다는 말 대신 필요한 입력과 용도를 표시합니다.</p></div>
        <div className="hh-request-grid">{missing.map(key => <article key={key}><span>{key === 'krx_investor_flow' ? '사용자 연결 필요' : '보강 예정'}</span><h3>{missingNames[key] || key}</h3><p>{key === 'krx_investor_flow' ? '후보의 외국인·연기금·투신 방향을 검증하는 데 필요합니다.' : '산업·시장 판단의 확신도를 높이는 입력입니다.'}</p></article>)}</div>
      </section>
    </div>

    <footer className="hh-footer"><b>홍해리서치 × JJun Terminal</b><p>자동 수집 결과를 읽는 리서치 화면이며 투자 권유가 아닙니다. 마지막 생성 {date(data.as_of)}</p></footer>
  </main>;
}
