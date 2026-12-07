import { smallNumber } from '../../domain/mathFormat'

export function EvidenceText({ text, className, compactSummary }: { text: string; className?: string; compactSummary?: string }) {
  if (text.length <= 320 && !/\d{49,}/.test(text)) return <p className={className}>{text}</p>
  const compact = text.replace(/\d{49,}/g, value => smallNumber(value, 12))
  const preview = compactSummary ?? (compact.length > 260 ? compact.slice(0, 257) + '…' : compact)
  return <>
    <p className={className}>{preview}</p>
    <details className="evidence-disclosure">
      <summary>To‘liq matematik izoh</summary>
      <div className="evidence-full-text" tabIndex={0} role="region" aria-label="To‘liq matematik dalil">{text}</div>
    </details>
  </>
}
