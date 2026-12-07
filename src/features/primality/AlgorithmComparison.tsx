import { useState } from 'react'
import { Check, ChevronDown, ChevronUp, CircleAlert, Scale } from 'lucide-react'
import { EvidenceText } from '../../components/controls/EvidenceText'
import { MathFormula } from '../../components/controls/MathFormula'
import type { AlgorithmName, AlgorithmResult } from '../../domain/contracts'
import { ALGO_FORMULAS, ALGO_HEX_COLORS, ALGO_LABELS, formatErrorBoundDisplay, formatTime, smallNumber } from '../../domain/mathFormat'

interface AlgorithmComparisonProps { results: AlgorithmResult[] }

export function AlgorithmComparison({ results }: AlgorithmComparisonProps) {
  const [expanded, setExpanded] = useState<Partial<Record<AlgorithmName, boolean>>>({})
  return (
    <section className="surface-panel pg-enter algorithm-comparison" aria-label="Algoritmlar bo‘yicha natijalar">
      <div className="panel-header"><div>
        <h2>Algoritmlar bo‘yicha natijalar</h2>
        <p className="panel-subtitle">Bir xil son, ikki matematik mezon. Har bir sinovning haqiqiy natijasi va dalillari.</p>
      </div></div>
      <div className="algorithm-card-grid">
        {results.map(item => {
          const witness = item.logs.find(log => !log.passed)
          const lastLog = item.logs[item.logs.length - 1]
          const earlyStopped = !item.pre_filtered && item.rounds_run > 0 && item.rounds_run < item.rounds_requested
          const isOpen = Boolean(expanded[item.algorithm])
          const tone = item.verdict === 'Prime' ? 'verified' : item.is_prime ? 'probable' : 'composite'
          const StatusIcon = item.verdict === 'Prime' ? Check : item.is_prime ? Scale : CircleAlert
          const statusLabel = item.verdict === 'Prime' ? 'Aniq tub' : item.is_prime ? 'Ehtimoliy tub' : 'Aniq murakkab'
          const witnessText = witness ? smallNumber(witness.witness_a, 10) : item.pre_filtered ? item.is_prime ? 'Kichik tublar jadvali' : item.prefilter_factor ? `Bo‘luvchi: ${item.prefilter_factor}` : 'Dastlabki bo‘linishda' : 'Topilmadi'
          const completion = item.rounds_requested > 0 ? Math.min(100, 100 * item.rounds_run / item.rounds_requested) : 0
          const detailId = `algorithm-evidence-${item.algorithm}`
          return (
            <article className="algorithm-result-card" key={item.algorithm} aria-label={ALGO_LABELS[item.algorithm]}>
              <div className="algorithm-card-heading">
                <div className="algo-name-cell"><span className="algo-swatch" style={{ background: ALGO_HEX_COLORS[item.algorithm] }} aria-hidden="true"/><h3>{ALGO_LABELS[item.algorithm]}</h3></div>
                <span className={`status-inline ${tone}`}><StatusIcon size={14} aria-hidden="true"/>{statusLabel}</span>
              </div>
              <div className="algorithm-formula-stage"><MathFormula value={ALGO_FORMULAS[item.algorithm]} displayMode={false}/></div>
              <dl className="algorithm-metrics">
                <div><dt>Bajarilgan raundlar</dt><dd className="mono tabular">{item.rounds_run} <small>/ {item.rounds_requested}</small></dd>
                  <dd className="algorithm-round-detail">
                  <div className="algorithm-round-track" aria-hidden="true"><span style={{width: `${completion}%`, background: ALGO_HEX_COLORS[item.algorithm]}}/></div>
                  <span className="algorithm-metric-note">{item.pre_filtered ? 'Dastlabki aniq tekshiruv' : earlyStopped ? 'Muddatidan oldin yakunlandi' : 'Amaliy sinov'}</span></dd>
                </div>
                <div><dt>O‘lchangan vaqt</dt><dd className="mono tabular">{formatTime(item.elapsed_ms)}</dd></div>
                <div><dt>Nazariy xatolik chegarasi</dt><dd>{!item.pre_filtered && !item.is_prime ? 'Murakkablik aniqlandi' : formatErrorBoundDisplay(item.algorithm, item.pre_filtered, item.error_bound)}</dd></div>
                <div><dt>Guvoh asos / Dalil</dt><dd title={witness?.witness_a ?? item.prefilter_detail ?? undefined}>{witnessText}</dd></div>
              </dl>
              <button type="button" className="algorithm-evidence-toggle" aria-expanded={isOpen} aria-controls={detailId} onClick={() => setExpanded(prev => ({...prev, [item.algorithm]: !isOpen}))}>
                {isOpen ? 'Dalillarni yashirish' : 'Matematik dalillarni ko‘rish'}{isOpen ? <ChevronUp size={16} aria-hidden="true"/> : <ChevronDown size={16} aria-hidden="true"/>}
              </button>
              <div id={detailId} hidden={!isOpen} className="algorithm-evidence">
                {lastLog ? <><strong>Oxirgi qayd ({lastLog.round_idx}-raund)</strong><div className="mono">{lastLog.expression} → {lastLog.computed_value}</div><p>{lastLog.note}</p></> : <EvidenceText text={item.prefilter_detail || 'Dastlabki bo‘linish yoki kichik tublar jadvali orqali natija aniqlandi; tasodifiy asos tanlanmadi.'}/>}
              </div>
            </article>
          )
        })}
      </div>
      <p className="chart-caption">Bir martalik o‘lchov algoritmlarning umumiy tezlik reytingini bermaydi; tizimli taqqoslash uchun “Algoritmlarni taqqoslash” bo‘limidan foydalaning.</p>
    </section>
  )
}
