import { useMemo, useState } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { MathFormula } from '../../components/controls/MathFormula'
import { InlineNotice } from '../../components/feedback/InlineNotice'
import { ALGO_HEX_COLORS, formatTheoreticalBound } from '../../domain/mathFormat'
import { MAX_ROUNDS, MIN_ROUNDS } from '../../domain/validation'

interface ProbabilityExplorerProps {
  initialK?: number
}

const LOG10_4 = Math.log10(4)
const BASE_MILESTONES = [1, 5, 10, 20, 32, 40, 64]

export function ProbabilityExplorer({ initialK = 20 }: ProbabilityExplorerProps) {
  const [theoreticalK, setTheoreticalK] = useState<number>(
    Math.max(MIN_ROUNDS, Math.min(MAX_ROUNDS, initialK)),
  )
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart')

  const curveData = useMemo(() => {
    const points: Array<{
      k: number
      mrNegLog10: number
      mrLabel: string
    }> = []
    for (let k = 1; k <= 64; k++) {
      points.push({
        k,
        mrNegLog10: Number((k * LOG10_4).toFixed(3)),
        mrLabel: formatTheoreticalBound(4, k),
      })
    }
    return points
  }, [])

  const milestoneRows = useMemo(() => {
    const keys = Array.from(new Set([...BASE_MILESTONES, theoreticalK])).sort((a, b) => a - b)
    return keys.map(k => ({
      k,
      mrExact: `≤ 4^(${ -k })`,
      mrApprox: formatTheoreticalBound(4, k),
      isSelected: k === theoreticalK,
    }))
  }, [theoreticalK])

  const mrBoundText = useMemo(() => formatTheoreticalBound(4, theoreticalK), [theoreticalK])

  return (
    <section className="surface-panel probability-studio" aria-label="Nazariy xatolik chegaralari tadqiqotchisi">
      <div className="panel-header">
        <div>
          <h2>Nazariy xatolik chegaralari</h2>
          <p className="panel-subtitle">
            Mustaqil va bir tekis tanlangan asoslarda murakkab sonning tasodifan barcha k ta
            raunddan o‘tib ketish ehtimoli uchun nazariy yuqori chegaralar.
          </p>
        </div>

        <div className="segmented" role="group" aria-label="Ko‘rinish rejimi">
          <button
            type="button"
            className={viewMode === 'chart' ? 'active' : ''}
            aria-pressed={viewMode === 'chart'}
            onClick={() => setViewMode('chart')}
          >
            Grafik ko‘rinishi
          </button>
          <button
            type="button"
            className={viewMode === 'table' ? 'active' : ''}
            aria-pressed={viewMode === 'table'}
            onClick={() => setViewMode('table')}
          >
            Jadval ko‘rinishi
          </button>
        </div>
      </div>

      <div className="probability-grid">
        <div>
          <div className="slider-field">
            <div className="slider-header">
              <label htmlFor="theoretical-k-slider" style={{ fontSize: 13.5, fontWeight: 600 }}>
                Raundlar soni (nazariy k)
              </label>
              <span className="mono" style={{ fontSize: 14, color: 'var(--accent-primary)' }}>
                k = {theoreticalK}
              </span>
            </div>
            <input
              id="theoretical-k-slider"
              className="range-slider"
              type="range"
              min={MIN_ROUNDS}
              max={MAX_ROUNDS}
              step={1}
              value={theoreticalK}
              onChange={event => setTheoreticalK(Number(event.target.value))}
            />
            <div
              className="input-telemetry tabular"
              style={{ justifyContent: 'space-between', marginTop: 4 }}
            >
              <span>k = 1</span>
              <span>k = 20</span>
              <span>k = 40</span>
              <span>k = 64</span>
            </div>
          </div>

          <div className="probability-milestones" role="group" aria-label="Nazariy raund namunalari">
            {[1, 10, 20, 32, 64].map(k => <button type="button" key={k} className="preset-chip-btn" aria-pressed={k === theoreticalK} onClick={() => setTheoreticalK(k)}>{k}</button>)}
          </div>
          {viewMode === 'chart' ? (
            <>
              <div className="scientific-chart probability-chart" role="img" aria-label={`Miller–Rabin nazariy yuqori chegarasi, ${theoreticalK} raundda ${mrBoundText}. Aniq qiymatlar jadval ko‘rinishida mavjud.`}>
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={curveData} margin={{ top: 18, right: 12, bottom: 18, left: 0 }}>
                    <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 4" />
                    <XAxis
                      dataKey="k"
                      type="number"
                      domain={[1, 64]}
                      ticks={[1, 16, 32, 48, 64]}
                      stroke="var(--text-secondary)"
                      tickLine={false}
                      tick={{ fontSize: 12 }}
                      label={{
                        value: 'Raundlar soni (k)',
                        position: 'insideBottom',
                        offset: -6,
                        fill: 'var(--text-secondary)',
                        fontSize: 12,
                      }}
                    />
                    <YAxis
                      domain={[0, 40]}
                      ticks={[0, 10, 20, 30, 40]}
                      width={48}
                      stroke="var(--text-secondary)"
                      tickLine={false}
                      tick={{ fontSize: 12 }}
                      tickFormatter={val => (val === 0 ? '10⁰' : `10⁻${Math.round(val)}`)}
                    />
                    <Tooltip
                      labelFormatter={label => `k = ${label} raund`}
                      formatter={(_value, _name, props) => {
                        return [props.payload.mrLabel, 'Miller–Rabin (≤ 4⁻ᵏ)']
                      }}
                      contentStyle={{
                        background: 'var(--bg-elevated)',
                        border: '1px solid var(--border-strong)',
                        borderRadius: 8,
                        color: 'var(--text-primary)',
                        fontSize: 12.5,
                      }}
                    />
                    <Legend wrapperStyle={{ paddingTop: 12 }} />
                    <ReferenceLine
                      x={theoreticalK}
                      stroke="var(--status-probable)"
                      strokeDasharray="4 4"
                      label={{
                        value: `k=${theoreticalK}`,
                        position: 'top',
                        fill: 'var(--status-probable)',
                        fontSize: 11.5,
                      }}
                    />
                    <ReferenceDot x={theoreticalK} y={theoreticalK * LOG10_4} r={5} fill="var(--accent-primary)" stroke="var(--bg-surface)" strokeWidth={2} />
                    <Line
                      type="linear"
                      dataKey="mrNegLog10"
                      name="Miller–Rabin: 4⁻ᵏ"
                      stroke={ALGO_HEX_COLORS['Miller-Rabin']}
                      strokeWidth={2.25}
                      dot={false}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="chart-caption">
                Vertikal o‘q logarifmik miqyosda (10⁻ᵐ) ko‘rsatilgan: egri chiziq yuqoriga
                ko‘tarilgani sayin nazariy xatolik chegarasi eksponensial tarzda kichiklashadi.
              </p>
            </>
          ) : (
            <div className="table-scroll probability-table" style={{ marginTop: 8 }} tabIndex={0} role="region" aria-label="Nazariy qiymatlar">
              <table className="data-table" aria-label="Nazariy xatolik chegaralari jadvali">
                <thead>
                  <tr>
                    <th>Raundlar (k)</th>
                    <th>Miller–Rabin (≤ 4⁻ᵏ)</th>
                    <th>Ferma</th>
                  </tr>
                </thead>
                <tbody>
                  {milestoneRows.map(row => (
                    <tr
                      key={row.k}
                      style={
                        row.isSelected
                          ? { background: 'var(--accent-tint)' }
                          : undefined
                      }
                    >
                      <td className="mono tabular">
                        k = {row.k}
                        {row.isSelected ? ' (tanlangan)' : ''}
                      </td>
                      <td className="mono tabular">
                        {row.mrExact} ≈ {row.mrApprox}
                      </td>
                      <td>Universal chegara yo‘q</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bound-cards">
          <div className="bound-row">
            <div className="bound-row-head">
              <span style={{ color: ALGO_HEX_COLORS['Miller-Rabin'] }}>Miller–Rabin</span>
              <span className="bound-value">k = {theoreticalK}</span>
            </div>
            <div className="probability-readout" aria-live="polite">
              <MathFormula value={`\\le 4^{-${theoreticalK}}`} displayMode={false}/>
              <strong className="mono" data-testid="probability-bound">{mrBoundText}</strong>
            </div>
            <p className="bound-note">
              Mustaqil, bir tekis tanlangan asoslar uchun har bir qo‘shimcha raund nazariy yuqori chegarani 4 marta kichraytiradi.
            </p>
          </div>

          <div className="bound-row">
            <div className="bound-row-head">
              <span style={{ color: ALGO_HEX_COLORS.Fermat }}>Ferma</span>
              <span className="bound-value">Universal chegara yo‘q</span>
            </div>
            <p className="bound-note">
              Karmaykl sonlari o‘zaro tub barcha asoslarda Ferma tengligini qanoatlantirgani uchun
              universal 2⁻ᵏ chegarasi qo‘llanilmaydi.
            </p>
          </div>
        </div>
      </div>

      <InlineNotice
        variant="info"
        message="Bu qiymatlar berilgan shartlarda murakkab sonning tasodifan o‘tib ketishi uchun nazariy yuqori chegaradir. Ular muayyan sonning tublik ehtimolini, amaliy o‘lchov aniqligini yoki avval o‘tkazilgan sinov natijasini o‘zgartirmaydi."
      />
    </section>
  )
}
