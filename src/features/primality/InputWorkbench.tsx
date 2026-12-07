import { type CSSProperties, type FormEvent, type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react'
import { Check, Minus, Plus, ClipboardPaste, Copy, Play, Trash2 } from 'lucide-react'
import { PRESET_CANDIDATES } from '../../components/layout/Sidebar'
import { smallNumber } from '../../domain/mathFormat'
import { inspectIntegerMetrics, MAX_ROUNDS, MIN_ROUNDS } from '../../domain/validation'

interface InputWorkbenchProps {
  value: string
  roundsText: string
  busy: boolean
  onChangeValue: (next: string) => void
  onChangeRoundsText: (next: string) => void
  onSelectPreset: (presetValue: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

export function InputWorkbench({
  value,
  roundsText,
  busy,
  onChangeValue,
  onChangeRoundsText,
  onSelectPreset,
  onSubmit,
}: InputWorkbenchProps) {
  const [copied, setCopied] = useState(false)
  const [clipboardNotice, setClipboardNotice] = useState('')
  const copyTimerRef = useRef<number | null>(null)
  const metrics = useMemo(() => inspectIntegerMetrics(value), [value])

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
    }
  }, [])

  const parsedRounds = Number(roundsText)
  const safeStepperValue =
    Number.isInteger(parsedRounds) && parsedRounds >= MIN_ROUNDS && parsedRounds <= MAX_ROUNDS
      ? parsedRounds
      : 20

  async function handleCopy() {
    setClipboardNotice('')
    try {
      await navigator.clipboard.writeText(metrics.normalized || value)
      setCopied(true)
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setClipboardNotice('Buferga nusxalash brauzer tomonidan cheklangan.')
    }
  }

  async function handlePaste() {
    setClipboardNotice('')
    try {
      const text = await navigator.clipboard.readText()
      if (text) onChangeValue(text.trim())
    } catch {
      setClipboardNotice('Buferdan o‘qish imkoni bo‘lmadi; Ctrl+V dan foydalaning.')
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      event.currentTarget.form?.requestSubmit()
    }
  }

  return (
    <section className="surface-panel workbench-console" aria-label="Sonni kiritish maydoni">
      <div className="workbench-heading"><h2>Tekshiruv konsoli</h2><span className="mono">FERMA / MILLER–RABIN</span></div>
      <form onSubmit={onSubmit}>
        <div className="workbench-grid">
          <div className="workbench-number">
            <div className="field-label">
              <label htmlFor="candidate-input">Tekshiriladigan natural son (n)</label>
              <div className="input-actions-inline">
                <button
                  type="button"
                  className="text-tool-btn"
                  onClick={handlePaste}
                  title="Buferdan joylashtirish"
                >
                  <ClipboardPaste size={13} aria-hidden="true" /> Joylashtirish
                </button>
                <button
                  type="button"
                  className="text-tool-btn"
                  onClick={handleCopy}
                  disabled={!value.trim()}
                  title="Kiritilgan sonni nusxalash"
                >
                  {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                  {copied ? 'Nusxalandi' : 'Nusxalash'}
                </button>
                <button
                  type="button"
                  className="text-tool-btn"
                  onClick={() => {
                    onChangeValue('')
                    setClipboardNotice('')
                  }}
                  disabled={!value}
                  title="Maydonni tozalash"
                >
                  <Trash2 size={13} aria-hidden="true" /> Tozalash
                </button>
              </div>
            </div>
            <textarea
              id="candidate-input"
              className="number-input"
              rows={2}
              value={value}
              onChange={event => onChangeValue(event.target.value)}
              onKeyDown={handleKeyDown}
              spellCheck={false}
              autoComplete="off"
              inputMode="numeric"
              aria-describedby="candidate-telemetry"
              placeholder="Masalan: 17 yoki 561"
            />
            <div id="candidate-telemetry" className="input-telemetry tabular">
              <span>Chegara: n ≥ 2 · 2048 raqamgacha</span>
              <span className="sep" aria-hidden="true">·</span>
              <span>
                Raqamlar: <strong>{metrics.digitLength}</strong>
              </span>
              <span className="sep" aria-hidden="true">·</span>
              <span>
                Bit uzunligi:{' '}
                <strong>{metrics.bitLength !== null ? `${metrics.bitLength} bit` : '—'}</strong>
              </span>
              {metrics.valid && metrics.normalized.length > 24 && (
                <>
                  <span className="sep" aria-hidden="true">·</span>
                  <span className="mono" title={metrics.normalized}>
                    Qisqacha: {smallNumber(metrics.normalized, 10)}
                  </span>
                </>
              )}
            </div>
            {clipboardNotice && (
              <div className="input-telemetry" role="status">
                <span>{clipboardNotice}</span>
              </div>
            )}
          </div>

          <div className="workbench-rounds">
            <div className="field-label">
              <label htmlFor="rounds-input">Raundlar soni (k)</label>
            </div>
            <div className="stepper">
              <button
                type="button"
                aria-label="Raundlar sonini kamaytirish"
                disabled={safeStepperValue <= MIN_ROUNDS}
                onClick={() => onChangeRoundsText(String(Math.max(MIN_ROUNDS, safeStepperValue - 1)))}
              >
                <Minus size={18} aria-hidden="true" />
              </button>
              <input
                id="rounds-input"
                type="text"
                inputMode="numeric"
                aria-label="Raundlar soni"
                value={roundsText}
                onChange={event => onChangeRoundsText(event.target.value)}
              />
              <button
                type="button"
                aria-label="Raundlar sonini oshirish"
                disabled={safeStepperValue >= MAX_ROUNDS}
                onClick={() => onChangeRoundsText(String(Math.min(MAX_ROUNDS, safeStepperValue + 1)))}
              >
                <Plus size={18} aria-hidden="true" />
              </button>
            </div>
            <input className="rounds-slider" style={{ '--range-fill': `${(safeStepperValue - MIN_ROUNDS) / (MAX_ROUNDS - MIN_ROUNDS) * 100}%` } as CSSProperties} type="range" min={MIN_ROUNDS} max={MAX_ROUNDS} value={safeStepperValue} onChange={event => onChangeRoundsText(event.target.value)} aria-label="Raundlar soni slayderi" />
            <div className="rounds-scale" aria-hidden="true"><span>1</span><span>64</span></div>
            <div className="round-helper-note">
              Tavsiya: 20 raund · Har raundda yangi asos.
            </div>
          <div className="workbench-submit-wrap">
            <button type="submit" className="btn-primary" disabled={busy}>
              <Play size={16} aria-hidden="true" />
              {busy ? 'Hisoblanmoqda…' : 'Sonni tekshirish'}
            </button>
          </div>
          </div>
        </div>

        <div className="preset-strip" role="group" aria-label="Namuna sonlar">
          <span className="preset-strip-label">Tezkor namunalar:</span>
          {PRESET_CANDIDATES.map(preset => (
            <button
              key={preset.value}
              type="button"
              className="preset-chip-btn"
              aria-pressed={metrics.normalized === preset.value}
              onClick={() => onSelectPreset(preset.value)}
            >
              <span>{preset.label}:</span>
              <span className="mono">{preset.note}</span>
            </button>
          ))}
        </div>
      </form>
    </section>
  )
}
