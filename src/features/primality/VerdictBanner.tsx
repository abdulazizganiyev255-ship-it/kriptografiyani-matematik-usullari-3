import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  BarChart3,
  Check,
  CircleAlert,
  Copy,
  FileJson,
  RotateCcw,
  Scale,
  ShieldCheck,
} from 'lucide-react'
import { EvidenceText } from '../../components/controls/EvidenceText'
import type { CheckResponse } from '../../domain/contracts'
import { ALGO_LABELS, smallNumber, verdictTitle } from '../../domain/mathFormat'

interface VerdictBannerProps {
  result: CheckResponse
  staleNotice?: boolean
  onNewCheck: () => void
  onOpenBenchmark: () => void
  onScrollToExplorer: () => void
}

export function VerdictBanner({
  result,
  staleNotice = false,
  onNewCheck,
  onOpenBenchmark,
  onScrollToExplorer,
}: VerdictBannerProps) {
  const [copied, setCopied] = useState(false)
  const [exported, setExported] = useState(false)
  const [actionError, setActionError] = useState('')
  const copyTimerRef = useRef<number | null>(null)
  const exportTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
      if (exportTimerRef.current) window.clearTimeout(exportTimerRef.current)
    }
  }, [])

  const Icon =
    result.verdict === 'composite'
      ? CircleAlert
      : result.verdict === 'verified_prime'
        ? ShieldCheck
        : Scale

  const evidenceLabel =
    result.verdict === 'verified_prime'
      ? 'Deterministik tasdiq (n < 2⁶⁴ etalon yoki kichik tublar ro‘yxati)'
      : result.verdict === 'composite'
        ? 'Deterministik bo‘luvchi yoki murakkablik guvohi topildi'
        : 'Ehtimoliy xulosa (barcha raundlar o‘tdi, qat’iy isbot emas)'

  const factor = result.algorithms.find(item => item.prefilter_factor)?.prefilter_factor
  const witnessAlgorithm = result.algorithms.find(item => item.logs.some(log => !log.passed))
  const witness = witnessAlgorithm?.logs.find(log => !log.passed)
  const evidence = factor
    ? { label: 'Aniqlangan bo‘luvchi', value: factor }
    : witness && witnessAlgorithm
      ? { label: `Murakkablik guvohi · ${ALGO_LABELS[witnessAlgorithm.algorithm]}`, value: witness.witness_a }
      : null

  const longEvidence = result.explanation.length > 320 || /\d{49,}/.test(result.explanation)
  const compactExplanation = result.verdict === 'composite'
    ? 'Murakkablik matematik dalil bilan tasdiqlandi.'
    : result.verdict === 'verified_prime'
      ? 'Tublik deterministik tekshiruv bilan tasdiqlandi.'
      : 'Sinovlar o‘tdi, ammo bu tublikning qat’iy isboti emas.'

  async function copyCandidate() {
    setActionError('')
    try {
      await navigator.clipboard.writeText(result.n)
      setCopied(true)
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setActionError('Sonni buferga nusxalab bo‘lmadi.')
    }
  }

  function exportJson() {
    setActionError('')
    try {
      const payload = JSON.stringify(result, null, 2)
      const blob = new Blob([payload], { type: 'application/json;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `primeguard_check_${result.bit_length}bit.json`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      setExported(true)
      if (exportTimerRef.current) window.clearTimeout(exportTimerRef.current)
      exportTimerRef.current = window.setTimeout(() => setExported(false), 2000)
    } catch {
      setActionError('Natijani JSON formatida yuklab bo‘lmadi.')
    }
  }

  return (
    <section
      className={`verdict-banner pg-enter ${result.verdict}${longEvidence ? ' long-evidence-verdict' : ''}`}
      aria-live="polite"
      aria-label="Yakuniy matematik xulosa"
    >
      <div className="verdict-top">
        <div className="verdict-identity">
          <div className="verdict-icon-wrap" aria-hidden="true">
            <Icon size={24} />
          </div>
          <div>
            <div className="verdict-heading-label">
              {staleNotice ? 'Oldingi hisoblangan natija · ' : 'Yakuniy xulosa · '}
              {evidenceLabel}
            </div>
            <h2 className="verdict-title">{verdictTitle(result.verdict)}</h2>
            <EvidenceText key={result.n} text={result.explanation} className="verdict-explanation" compactSummary={compactExplanation} />
          </div>
        </div>

        <div className="verdict-actions">
          <button
            type="button"
            className={`btn-secondary ${copied ? 'is-confirmed' : ''}`}
            onClick={copyCandidate}
          >
            {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
            {copied ? 'Nusxalandi' : 'Sonni nusxalash'}
          </button>
          <button
            type="button"
            className={`btn-secondary ${exported ? 'is-confirmed' : ''}`}
            onClick={exportJson}
          >
            {exported ? <Check size={15} aria-hidden="true" /> : <FileJson size={15} aria-hidden="true" />}
            {exported ? 'JSON yuklandi' : 'Natijani yuklab olish (JSON)'}
          </button>
        </div>
      </div>

      <div className="verdict-readout">
        <span className="verdict-readout-label">Tekshirilgan son · n</span>
        <div className="verdict-number" title={result.n}>{smallNumber(result.n, result.n.length > 48 ? 10 : 22)}</div>
        {result.n.length > 48 && <details className="verdict-full-number"><summary>To‘liq sonni ko‘rish</summary><code>{result.n}</code></details>}
      </div>
      <dl className="verdict-metrics tabular">
        <div><dt>Bit uzunligi</dt><dd>{result.bit_length}<small> bit</small></dd></div>
        <div><dt>Raqamlar</dt><dd>{result.digit_length}</dd></div>
        <div><dt>So‘ralgan raundlar</dt><dd>{result.k}</dd></div>
      </dl>
      {evidence && <div className="verdict-proof"><span>{evidence.label}</span><code title={evidence.value}>{smallNumber(evidence.value, 20)}</code></div>}

      <div className="verdict-next-paths">
        <button type="button" className="text-link-btn" onClick={onNewCheck}>
          <RotateCcw size={14} aria-hidden="true" />
          Yangi tekshiruv
        </button>
        <span aria-hidden="true" style={{ color: 'var(--border-strong)' }}>·</span>
        <button type="button" className="text-link-btn" onClick={onScrollToExplorer}>
          <ArrowDown size={14} aria-hidden="true" />
          Raund qadamlarini ko‘rish
        </button>
        <span aria-hidden="true" style={{ color: 'var(--border-strong)' }}>·</span>
        <button type="button" className="text-link-btn" onClick={onOpenBenchmark}>
          <BarChart3 size={14} aria-hidden="true" />
          Algoritmlarni taqqoslash
        </button>
      </div>

      {actionError && (
        <div className="verdict-meta-row" role="alert">
          <span>{actionError}</span>
        </div>
      )}
    </section>
  )
}
