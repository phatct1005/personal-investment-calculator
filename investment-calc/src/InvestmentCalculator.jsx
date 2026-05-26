import React from 'react'
import {
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Area, AreaChart, ComposedChart
} from 'recharts'

function formatB(value) {
  const abs = Math.abs(value)
  if (abs >= 1e9) return (value / 1e9).toFixed(2) + ' tỷ'
  if (abs >= 1e6) return Math.round(value / 1e6) + ' tr'
  return Math.round(value).toLocaleString('vi-VN')
}

function formatVND(value) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value)
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: '#1e293b', border: '1px solid #334155', borderRadius: 12,
      padding: '10px 14px', fontSize: 13, color: '#e2e8f0', minWidth: 200
    }}>
      <div style={{ fontWeight: 600, marginBottom: 6, color: '#94a3b8' }}>Năm {label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 16, marginBottom: 3 }}>
          <span style={{ color: p.color }}>{p.name}</span>
          <span style={{ fontWeight: 600 }}>{formatB(p.value)}</span>
        </div>
      ))}
    </div>
  )
}

const StatCard = ({ label, value, color, sub, highlight }) => (
  <div style={{
    background: highlight ? `${color}12` : '#f8fafc',
    borderRadius: 14, padding: '14px 16px',
    border: highlight ? `1.5px solid ${color}55` : `1px solid #e2e8f0`
  }}>
    <div style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>{label}</div>
    <div style={{ fontSize: 18, fontWeight: 700, color }}>{value}</div>
    {sub && <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>{sub}</div>}
  </div>
)

const SliderRow = ({ label, min, max, step, val, set, fmt, color }) => (
  <div style={{ marginBottom: 14 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
      <label style={{ fontSize: 13, color: '#475569' }}>{label}</label>
      <span style={{ fontSize: 13, fontWeight: 600, color: color || '#0f172a' }}>{fmt(val)}</span>
    </div>
    <input type="range" min={min} max={max} step={step} value={val}
      onChange={e => set(Number(e.target.value))} style={{ width: '100%' }} />
  </div>
)

export default function InvestmentCalculator() {
  const [budget, setBudget] = React.useState(35000000)
  const [annualReturn, setAnnualReturn] = React.useState(12)
  const [propertyPrice, setPropertyPrice] = React.useState(3000000000)
  const [downPaymentPercent, setDownPaymentPercent] = React.useState(30)
  const [promoInterest, setPromoInterest] = React.useState(6.5)
  const [floatingInterest, setFloatingInterest] = React.useState(10)
  const [fixedYears, setFixedYears] = React.useState(2)
  const [loanYears, setLoanYears] = React.useState(20)
  const [rentalYield, setRentalYield] = React.useState(4)
  const [propertyGrowth, setPropertyGrowth] = React.useState(8)
  const [horizon, setHorizon] = React.useState(10)
  const [activeChart, setActiveChart] = React.useState('total')

  // ── CCQ: dùng toàn bộ budget mỗi tháng
  const calcCCQ = (years) => {
    const r = annualReturn / 100 / 12
    const months = years * 12
    let fv = 0
    for (let i = 0; i < months; i++) fv = (fv + budget) * (1 + r)
    const principal = budget * months
    return { fv, principal, profit: fv - principal }
  }

  // ── BĐS + tiền dư tích CCQ
  const calcBDSFull = (years) => {
    const downPayment = propertyPrice * downPaymentPercent / 100
    const loanAmount = propertyPrice - downPayment
    const totalMonths = loanYears * 12
    const principalPerMonth = loanAmount / totalMonths
    const monthlyRent = propertyPrice * rentalYield / 100 / 12
    const r_ccq = annualReturn / 100 / 12

    let remainingBalance = loanAmount
    let totalInterestPaid = 0
    let firstPayment = 0
    let surplus_ccq = 0    // CCQ từ tiền dư tích lũy mỗi tháng
    let yearlyData = []

    for (let month = 1; month <= years * 12; month++) {
      const annualRate = month <= fixedYears * 12 ? promoInterest : floatingInterest
      const interest = remainingBalance * annualRate / 100 / 12
      const payment = principalPerMonth + interest
      if (month === 1) firstPayment = payment
      totalInterestPaid += interest

      // Tiền dư tháng này: budget - payment + tiền thuê (thuê bù lại phần payment)
      const net = budget - payment + monthlyRent
      const surplus = Math.max(net, 0) // không thể âm (giả sử rút từ savings nếu âm)

      // Tích CCQ từ tiền dư
      surplus_ccq = (surplus_ccq + surplus) * (1 + r_ccq)

      if (month % 12 === 0) {
        yearlyData.push({
          year: month / 12,
          payment: Math.round(payment),
          remainingBalance: Math.round(remainingBalance),
          monthlySurplus: Math.round(net),
          surplus_ccq: Math.round(surplus_ccq),
        })
      }
      remainingBalance -= principalPerMonth
    }

    const futurePropertyValue = propertyPrice * Math.pow(1 + propertyGrowth / 100, years)
    const equity = futurePropertyValue - remainingBalance
    const bdsResult = calcBDSBasic(years)
    const totalWealth = equity + surplus_ccq

    return {
      downPayment, loanAmount, firstPayment,
      monthlyRent, monthlyGap: bdsResult.currentMonthlyPayment - monthlyRent,
      futurePropertyValue, remainingBalance, equity,
      totalInterestPaid, surplus_ccq, totalWealth, yearlyData,
    }
  }

  const calcBDSBasic = (years) => {
    const downPayment = propertyPrice * downPaymentPercent / 100
    const loanAmount = propertyPrice - downPayment
    const totalMonths = loanYears * 12
    const principalPerMonth = loanAmount / totalMonths
    const monthlyRent = propertyPrice * rentalYield / 100 / 12
    let remainingBalance = loanAmount
    let totalInterestPaid = 0
    let firstMonthPayment = 0
    let currentMonthlyPayment = 0
    let yearlySnapshots = []
    for (let month = 1; month <= years * 12; month++) {
      const annualRate = month <= fixedYears * 12 ? promoInterest : floatingInterest
      const interest = remainingBalance * annualRate / 100 / 12
      const payment = principalPerMonth + interest
      if (month === 1) firstMonthPayment = payment
      currentMonthlyPayment = payment
      totalInterestPaid += interest
      if (month % 12 === 0) yearlySnapshots.push({ year: month / 12, payment: Math.round(payment), remainingBalance: Math.round(remainingBalance) })
      remainingBalance -= principalPerMonth
    }
    const futurePropertyValue = propertyPrice * Math.pow(1 + propertyGrowth / 100, years)
    const equity = futurePropertyValue - remainingBalance
    return {
      downPayment, loanAmount, firstMonthPayment, currentMonthlyPayment,
      monthlyRent, monthlyGap: currentMonthlyPayment - monthlyRent,
      futurePropertyValue, remainingBalance, equity, totalInterestPaid,
      stressMonthlyPayment: principalPerMonth + remainingBalance * ((floatingInterest + 2) / 100 / 12),
      yearlySnapshots,
    }
  }

  // ── Build timeline data
  const buildData = () => {
    const data = []
    for (let y = 0; y <= horizon; y++) {
      const ccq = calcCCQ(y)
      const bds = calcBDSFull(y)
      data.push({
        year: y,
        'CCQ thuần': Math.round(ccq.fv),
        'BĐS: Vốn chủ (equity)': Math.round(bds.equity),
        'BĐS: CCQ phụ': Math.round(bds.surplus_ccq),
        'BĐS: Tổng tài sản': Math.round(bds.totalWealth),
        'CCQ vốn bỏ vào': Math.round(ccq.principal),
        winner: ccq.fv > bds.totalWealth ? 'ccq' : 'bds',
      })
    }
    return data
  }

  const buildCashflowData = () => {
    const data = []
    for (let y = 1; y <= horizon; y++) {
      const bds = calcBDSFull(y)
      const snap = bds.yearlyData.find(d => d.year === y)
      if (snap) data.push({
        year: y,
        'Trả NH': -snap.payment,
        'Tiền thuê': Math.round(calcBDSBasic(1).monthlyRent),
        'Dư bỏ CCQ': Math.max(snap.monthlySurplus, 0),
        'Dòng tiền ròng': snap.monthlySurplus,
      })
    }
    return data
  }

  const chartData = buildData()
  const cashflowData = buildCashflowData()
  const ccq10 = calcCCQ(horizon)
  const bds10 = calcBDSFull(horizon)
  const winner = ccq10.fv > bds10.totalWealth ? 'ccq' : 'bds'
  const diff = Math.abs(ccq10.fv - bds10.totalWealth)
  const crossover = chartData.find((d, i) => i > 0 && chartData[i-1].winner !== d.winner)

  const chartTabs = [
    { id: 'total', label: 'Tổng tài sản' },
    { id: 'bdsStack', label: 'BĐS phân tích' },
    { id: 'cashflow', label: 'Dòng tiền BĐS' },
  ]

  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9', padding: 24, fontFamily: 'system-ui,sans-serif' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 30, fontWeight: 800, color: '#0f172a', margin: 0 }}>Investment Scenario Calculator</h1>
          <p style={{ color: '#64748b', marginTop: 6, fontSize: 15 }}>
            Cùng nguồn tiền 35tr/tháng — hướng nào sinh lời hơn sau {horizon} năm?
          </p>
        </div>

        {/* ── BUDGET + HORIZON controls ── */}
        <div style={{ background: 'white', borderRadius: 20, padding: '20px 24px', marginBottom: 24, boxShadow: '0 1px 3px rgba(0,0,0,.07)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 24 }}>
            <SliderRow label="Ngân sách tháng (sau chi tiêu)" min={5000000} max={100000000} step={1000000}
              val={budget} set={setBudget} fmt={v => formatVND(v)} color="#6366f1" />
            <SliderRow label="Lãi suất CCQ kỳ vọng / năm" min={4} max={20} step={0.5}
              val={annualReturn} set={setAnnualReturn} fmt={v => v + '%'} color="#16a34a" />
            <SliderRow label="Thời gian phân tích" min={1} max={30} step={1}
              val={horizon} set={setHorizon} fmt={v => v + ' năm'} color="#0369a1" />
          </div>
        </div>

        {/* ── VERDICT BANNER ── */}
        <div style={{
          background: winner === 'ccq' ? '#4f46e520' : '#0596502a',
          border: `1.5px solid ${winner === 'ccq' ? '#6366f160' : '#10b98160'}`,
          borderRadius: 18, padding: '18px 24px', marginBottom: 24,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12
        }}>
          <div>
            <div style={{ fontSize: 13, color: '#64748b', marginBottom: 4 }}>Sau {horizon} năm — hướng thắng</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: winner === 'ccq' ? '#4f46e5' : '#059669' }}>
              {winner === 'ccq' ? 'Chứng chỉ quỹ' : 'Bất động sản'} thắng
              <span style={{ fontSize: 15, fontWeight: 500, marginLeft: 10, color: '#64748b' }}>
                hơn {formatB(diff)}
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 16 }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>CCQ thuần</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#6366f1' }}>{formatB(ccq10.fv)}</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>BĐS tổng</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#10b981' }}>{formatB(bds10.totalWealth)}</div>
              <div style={{ fontSize: 10, color: '#94a3b8' }}>equity {formatB(bds10.equity)} + CCQ phụ {formatB(bds10.surplus_ccq)}</div>
            </div>
          </div>
          {crossover && (
            <div style={{ fontSize: 13, color: '#94a3b8' }}>
              Điểm giao cắt: <strong style={{ color: '#fbbf24' }}>năm {crossover.year}</strong>
            </div>
          )}
        </div>

        {/* ── CHARTS ── */}
        <div style={{ background: '#0f172a', borderRadius: 24, padding: 28, marginBottom: 28, color: 'white' }}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
            {chartTabs.map(t => (
              <button key={t.id} onClick={() => setActiveChart(t.id)} style={{
                padding: '7px 16px', borderRadius: 20, fontSize: 13, fontWeight: 500,
                border: 'none', cursor: 'pointer',
                background: activeChart === t.id ? '#6366f1' : '#1e293b',
                color: activeChart === t.id ? 'white' : '#94a3b8',
              }}>{t.label}</button>
            ))}
          </div>

          {activeChart === 'total' && (
            <>
              <div style={{ color: '#94a3b8', fontSize: 13, marginBottom: 10 }}>
                Cùng {formatB(budget)}/tháng — CCQ thuần vs BĐS equity + CCQ phụ từ tiền dư
              </div>
              <div style={{ display: 'flex', gap: 20, marginBottom: 14, fontSize: 12, color: '#94a3b8', flexWrap: 'wrap' }}>
                {[
                  { color: '#6366f1', label: 'CCQ thuần (toàn bộ ngân sách)' },
                  { color: '#a5b4fc', dash: true, label: 'CCQ vốn bỏ vào' },
                  { color: '#10b981', label: 'BĐS tổng (equity + CCQ phụ)' },
                  { color: '#34d399', dash: true, label: 'BĐS: vốn chủ equity' },
                ].map((l, i) => (
                  <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 24, height: 3, background: l.color, display: 'inline-block', borderRadius: 2, borderTop: l.dash ? `2px dashed ${l.color}` : 'none' }}></span>
                    {l.label}
                  </span>
                ))}
              </div>
              <ResponsiveContainer width="100%" height={340}>
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gCCQ" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="gBDS" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                  <XAxis dataKey="year" stroke="#475569" tick={{ fill: '#64748b', fontSize: 12 }} tickFormatter={v => `Năm ${v}`} />
                  <YAxis stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={formatB} width={72} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="CCQ thuần" stroke="#6366f1" strokeWidth={2.5} fill="url(#gCCQ)" dot={false} />
                  <Area type="monotone" dataKey="CCQ vốn bỏ vào" stroke="#a5b4fc" strokeWidth={1.5} strokeDasharray="5 4" fill="none" dot={false} />
                  <Area type="monotone" dataKey="BĐS: Tổng tài sản" stroke="#10b981" strokeWidth={2.5} fill="url(#gBDS)" dot={false} />
                  <Area type="monotone" dataKey="BĐS: Vốn chủ (equity)" stroke="#34d399" strokeWidth={1.5} strokeDasharray="4 3" fill="none" dot={false} />
                  {crossover && <ReferenceLine x={crossover.year} stroke="#fbbf24" strokeDasharray="4 3" label={{ value: `Giao cắt năm ${crossover.year}`, fill: '#fbbf24', fontSize: 11, position: 'insideTopLeft' }} />}
                </AreaChart>
              </ResponsiveContainer>
            </>
          )}

          {activeChart === 'bdsStack' && (
            <>
              <div style={{ color: '#94a3b8', fontSize: 13, marginBottom: 10 }}>
                BĐS breakdown: equity tích lũy + CCQ phụ từ tiền dư mỗi tháng
              </div>
              <div style={{ display: 'flex', gap: 20, marginBottom: 14, fontSize: 12, color: '#94a3b8' }}>
                <span><span style={{ display: 'inline-block', width: 12, height: 12, background: '#0ea5e9', borderRadius: 2, marginRight: 5 }}></span>BĐS equity</span>
                <span><span style={{ display: 'inline-block', width: 12, height: 12, background: '#34d399', borderRadius: 2, marginRight: 5 }}></span>CCQ phụ từ tiền dư</span>
                <span><span style={{ display: 'inline-block', width: 24, height: 3, background: '#fbbf24', borderRadius: 2, marginRight: 5 }}></span>CCQ thuần (benchmark)</span>
              </div>
              <ResponsiveContainer width="100%" height={340}>
                <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                  <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                  <XAxis dataKey="year" stroke="#475569" tick={{ fill: '#64748b', fontSize: 12 }} tickFormatter={v => `Năm ${v}`} />
                  <YAxis stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={formatB} width={72} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="BĐS: Vốn chủ (equity)" stackId="bds" fill="#0ea5e9" opacity={0.85} radius={[0,0,3,3]} />
                  <Bar dataKey="BĐS: CCQ phụ" stackId="bds" fill="#34d399" opacity={0.85} radius={[3,3,0,0]} />
                  <Line type="monotone" dataKey="CCQ thuần" stroke="#fbbf24" strokeWidth={2.5} dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </>
          )}

          {activeChart === 'cashflow' && (
            <>
              <div style={{ color: '#94a3b8', fontSize: 13, marginBottom: 10 }}>
                Dòng tiền hàng tháng khi đi BĐS — phần dư tích vào CCQ phụ
              </div>
              <div style={{ display: 'flex', gap: 20, marginBottom: 14, fontSize: 12, color: '#94a3b8', flexWrap: 'wrap' }}>
                <span><span style={{ display: 'inline-block', width: 12, height: 12, background: '#34d399', borderRadius: 2, marginRight: 5 }}></span>Tiền thuê thu về</span>
                <span><span style={{ display: 'inline-block', width: 12, height: 12, background: '#f43f5e', borderRadius: 2, marginRight: 5 }}></span>Trả ngân hàng</span>
                <span><span style={{ display: 'inline-block', width: 12, height: 12, background: '#818cf8', borderRadius: 2, marginRight: 5 }}></span>Tiền dư bỏ CCQ phụ</span>
                <span><span style={{ display: 'inline-block', width: 24, height: 3, background: '#fbbf24', borderRadius: 2, marginRight: 5 }}></span>Dòng tiền ròng/tháng</span>
              </div>
              <ResponsiveContainer width="100%" height={340}>
                <ComposedChart data={cashflowData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                  <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                  <XAxis dataKey="year" stroke="#475569" tick={{ fill: '#64748b', fontSize: 12 }} tickFormatter={v => `Năm ${v}`} />
                  <YAxis stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={formatB} width={72} />
                  <Tooltip content={<CustomTooltip />} />
                  <ReferenceLine y={0} stroke="#475569" />
                  <Bar dataKey="Tiền thuê" fill="#34d399" opacity={0.8} radius={[3,3,0,0]} />
                  <Bar dataKey="Trả NH" fill="#f43f5e" opacity={0.8} radius={[3,3,0,0]} />
                  <Bar dataKey="Dư bỏ CCQ" fill="#818cf8" opacity={0.8} radius={[3,3,0,0]} />
                  <Line type="monotone" dataKey="Dòng tiền ròng" stroke="#fbbf24" strokeWidth={2.5} dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </>
          )}
        </div>

        {/* ── CONTROLS 2 cols ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24 }}>

          {/* CCQ panel */}
          <div style={{ background: 'white', borderRadius: 20, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,.07)' }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 4px', color: '#6366f1' }}>Hướng 1 — Chứng chỉ quỹ</h2>
            <p style={{ color: '#94a3b8', fontSize: 13, margin: '0 0 18px' }}>Toàn bộ {formatB(budget)}/tháng → DCA + lãi kép</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <StatCard label="Vốn bỏ vào" value={formatB(ccq10.principal)} color="#475569" />
              <StatCard label="Lãi tích lũy" value={formatB(ccq10.profit)} color="#16a34a"
                sub={`${Math.round(ccq10.profit / ccq10.principal * 100)}% trên vốn`} />
              <StatCard label={`Tổng sau ${horizon} năm`} value={formatB(ccq10.fv)} color="#6366f1"
                highlight={winner === 'ccq'} />
              <StatCard label="Lãi kép / năm" value={annualReturn + '%'} color="#0369a1" />
            </div>
          </div>

          {/* BDS panel */}
          <div style={{ background: 'white', borderRadius: 20, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,.07)' }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 4px', color: '#10b981' }}>Hướng 2 — Bất động sản</h2>
            <p style={{ color: '#94a3b8', fontSize: 13, margin: '0 0 18px' }}>Trả NH + tiền dư → CCQ phụ</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <StatCard label="Vốn tối thiểu" value={formatB(bds10.downPayment)} color="#475569"
                sub={`${downPaymentPercent}% giá trị BĐS`} />
              <StatCard label="Trả NH tháng đầu" value={formatB(bds10.firstPayment)} color="#dc2626" />
              <StatCard label="Tiền thuê / tháng" value={formatB(bds10.monthlyRent)} color="#16a34a" />
              <StatCard label="Dòng tiền ròng" value={formatB(bds10.monthlyRent - calcBDSBasic(horizon).currentMonthlyPayment)}
                color={bds10.monthlyRent - calcBDSBasic(horizon).currentMonthlyPayment >= 0 ? '#16a34a' : '#dc2626'}
                sub={bds10.monthlyRent - calcBDSBasic(horizon).currentMonthlyPayment < 0 ? 'Cần bù thêm hàng tháng' : 'Tự nuôi được'} />
              <StatCard label={`BĐS equity sau ${horizon}n`} value={formatB(bds10.equity)} color="#0ea5e9" />
              <StatCard label="CCQ phụ từ tiền dư" value={formatB(bds10.surplus_ccq)} color="#818cf8" />
              <StatCard label={`Tổng tài sản sau ${horizon}n`} value={formatB(bds10.totalWealth)} color="#10b981"
                highlight={winner === 'bds'} sub={`equity + CCQ phụ`} />
              <StatCard label="Tổng lãi trả NH" value={formatB(bds10.totalInterestPaid)} color="#f43f5e" />
            </div>
          </div>
        </div>

        {/* BDS sliders */}
        <div style={{ background: 'white', borderRadius: 20, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,.07)', marginBottom: 24 }}>
          <h3 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 16px' }}>Thông số bất động sản</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
            <SliderRow label="Giá trị BĐS" min={1e9} max={10e9} step={1e8} val={propertyPrice} set={setPropertyPrice}
              fmt={v => (v/1e9).toFixed(1)+' tỷ'} color="#7c3aed" />
            <SliderRow label="% vốn tự có" min={10} max={70} step={5} val={downPaymentPercent} set={setDownPaymentPercent}
              fmt={v => v+'%'} color="#ea580c" />
            <SliderRow label="Lãi ưu đãi" min={4} max={12} step={0.5} val={promoInterest} set={setPromoInterest}
              fmt={v => v+'%/năm'} color="#16a34a" />
            <SliderRow label="Lãi thả nổi" min={7} max={18} step={0.5} val={floatingInterest} set={setFloatingInterest}
              fmt={v => v+'%/năm'} color="#dc2626" />
            <SliderRow label="Năm cố định LS" min={1} max={5} step={1} val={fixedYears} set={setFixedYears}
              fmt={v => v+' năm'} color="#0369a1" />
            <SliderRow label="Kỳ hạn vay" min={5} max={30} step={1} val={loanYears} set={setLoanYears}
              fmt={v => v+' năm'} color="#0369a1" />
            <SliderRow label="Tỷ suất cho thuê" min={1} max={10} step={0.5} val={rentalYield} set={setRentalYield}
              fmt={v => v+'%/năm'} color="#16a34a" />
            <SliderRow label="Tăng giá BĐS" min={1} max={20} step={0.5} val={propertyGrowth} set={setPropertyGrowth}
              fmt={v => v+'%/năm'} color="#0369a1" />
          </div>
        </div>

        {/* Insight */}
        <div style={{ background: '#0f172a', borderRadius: 20, padding: 24, color: 'white' }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 14px' }}>Logic so sánh</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, fontSize: 13 }}>
            {[
              { title: 'CCQ thuần', body: `Toàn bộ ${formatB(budget)}/tháng DCA vào quỹ. Không cần vốn ban đầu lớn. Thanh khoản tốt, compound ổn định.` },
              { title: 'BĐS tổng hợp', body: `Trả NH từ ngân sách + tiền thuê bù. Phần dư còn lại mỗi tháng tích thêm vào CCQ phụ. Tổng = equity + CCQ phụ.` },
              { title: 'Biến số quyết định', body: `BĐS thắng khi tăng giá > lãi suất vay. CCQ thắng khi thị trường chứng khoán tốt. Kéo slider để thấy ngưỡng lật kèo.` },
            ].map((c, i) => (
              <div key={i} style={{ background: 'rgba(255,255,255,.07)', borderRadius: 14, padding: 16 }}>
                <div style={{ fontWeight: 600, marginBottom: 8 }}>{c.title}</div>
                <div style={{ color: '#94a3b8', lineHeight: 1.65 }}>{c.body}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
