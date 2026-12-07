import { type FormEvent, type KeyboardEvent, lazy, Suspense, useState } from 'react'
import { BookOpen, Play } from 'lucide-react'
import { InlineNotice } from '../components/feedback/InlineNotice'
import type { CheckResponse } from '../domain/contracts'
import { smallNumber } from '../domain/mathFormat'
import {
  MAX_ROUNDS,
  MIN_ROUNDS,
  normalizeIntegerInput,
  validateIntegerString,
  validateRoundCount,
} from '../domain/validation'
import { CarmichaelSection } from '../features/carmichael/CarmichaelSection'
import { AlgorithmComparison } from '../features/primality/AlgorithmComparison'
import { InputWorkbench } from '../features/primality/InputWorkbench'
const RuntimeChart = lazy(() => import('../features/primality/RuntimeChart').then(m => ({default:m.RuntimeChart})))
import { VerdictBanner } from '../features/primality/VerdictBanner'
const ProbabilityExplorer = lazy(() => import('../features/probability/ProbabilityExplorer').then(m => ({default:m.ProbabilityExplorer})))
import { RoundExplorer } from '../features/round-explorer/RoundExplorer'

type ResultDetailView = 'math' | 'algorithms' | 'probability'

interface PrimalityPageProps {
  candidate: string
  roundsText: string
  result: CheckResponse | null
  busy: boolean
  error: string
  onChangeCandidate: (next: string) => void
  onChangeRoundsText: (next: string) => void
  onSelectPreset: (presetValue: string) => void
  onSubmitCheck: () => void
  onOpenBenchmark: () => void
}

export function PrimalityPage({
  candidate,
  roundsText,
  result,
  busy,
  error,
  onChangeCandidate,
  onChangeRoundsText,
  onSelectPreset,
  onSubmitCheck,
  onOpenBenchmark,
}: PrimalityPageProps) {
  const [detailView, setDetailView] = useState<ResultDetailView>('math')

  const parsedRounds = Number(roundsText)
  const safeRounds =
    Number.isInteger(parsedRounds) && parsedRounds >= MIN_ROUNDS && parsedRounds <= MAX_ROUNDS
      ? parsedRounds
      : 20

  const normalizedCandidate = normalizeIntegerInput(candidate)
  const isStaleResult = Boolean(
    result && (normalizedCandidate !== result.n || roundsText.trim() !== String(result.k)),
  )
  const canQuickRecheck =
    !busy &&
    !validateIntegerString(candidate) &&
    !validateRoundCount(roundsText, MIN_ROUNDS, MAX_ROUNDS)

  function getScrollBehavior(): ScrollBehavior {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return 'auto'
    }
    return 'smooth'
  }

  function handleNewCheck() {
    const input = document.getElementById('candidate-input') as HTMLTextAreaElement | null
    if (input) {
      input.scrollIntoView({ behavior: getScrollBehavior(), block: 'center' })
      input.focus({ preventScroll: true })
      input.select()
    }
  }

  function handleScrollToExplorer() {
    setDetailView('math')
    window.requestAnimationFrame(() => {
      const explorer = document.getElementById('round-explorer')
      if (explorer) {
        explorer.scrollIntoView({ behavior: getScrollBehavior(), block: 'start' })
      }
    })
  }

  function handleTabKeys(event: KeyboardEvent<HTMLDivElement>) {
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'))
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement)
    if (current < 0) return
    const next = event.key === 'ArrowRight' ? (current + 1) % buttons.length : event.key === 'ArrowLeft' ? (current + buttons.length - 1) % buttons.length : event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : -1
    if (next < 0) return
    event.preventDefault()
    buttons[next].focus()
    buttons[next].click()
  }

  function handleCheck(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmitCheck()
  }

  const activePreCheckView: 'math' | 'probability' =
    detailView === 'probability' ? 'probability' : 'math'

  return (
    <div className="workspace workspace-stack">
      <header className="page-header">
        <span className="section-kicker">01 · Sonni tublikka tekshirish</span>
        <h1>Ehtimoliy tublik <em>laboratoriyasi</em></h1>
        <p>
          Ferma va Miller–Rabin yordamida sonni tekshiring va matematik dalillarni o‘rganing.
        </p>
      </header>

      <InputWorkbench
        value={candidate}
        roundsText={roundsText}
        busy={busy}
        onChangeValue={onChangeCandidate}
        onChangeRoundsText={onChangeRoundsText}
        onSelectPreset={onSelectPreset}
        onSubmit={handleCheck}
      />

      {error && <InlineNotice variant="error" message={error} />}

      {busy && (
        <section className="loading-panel pg-enter" role="status" aria-live="polite">
          <div className="loading-panel-head">
            <span>Algoritmlar ishga tushirilmoqda…</span>
            <span className="loading-panel-sub">
              Ferma va Miller–Rabin ({safeRounds} raund)
            </span>
          </div>
          <div className="loading-bar-track" aria-hidden="true">
            <div className="loading-bar-runner" />
          </div>
        </section>
      )}

      {!result && !busy && (
        <>
          <section className="ready-guide" aria-label="Tekshirish tartibi">
            <div className="ready-step">
              <span className="ready-step-num">01</span>
              <strong>Sonni kiriting</strong>
              <span>Natural son (n ≥ 2) kiriting yoki tezkor namunalardan birini tanlang.</span>
            </div>
            <div className="ready-step">
              <span className="ready-step-num">02</span>
              <strong>Raundlar sonini tanlang</strong>
              <span>Ehtimoliy aniqlik uchun raundlar sonini (tavsiya: 20) belgilang.</span>
            </div>
            <div className="ready-step">
              <span className="ready-step-num">03</span>
              <strong>Dalillarni ko‘ring</strong>
              <span>Yakuniy xulosa, ikki algoritm qiyosi va haqiqiy raund qadamlarini tekshiring.</span>
            </div>
          </section>

          <div className="layer-divider" aria-hidden="true">
            <span>02 · O‘quv rejimi va nazariy tadqiqot</span>
          </div>

          <div className="detail-tabs" role="tablist" onKeyDown={handleTabKeys} aria-label="Boshlang‘ich tadqiqot bo‘limlari">
            <button
              type="button"
              role="tab"
              aria-selected={activePreCheckView === 'math'}
              id="pre-math-tab"
              aria-controls="pre-math-panel"
              tabIndex={activePreCheckView === 'math' ? 0 : -1}
              className={`detail-tab-btn ${activePreCheckView === 'math' ? 'active' : ''}`}
              onClick={() => setDetailView('math')}
            >
              Matematik asos (O‘quv rejimi)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activePreCheckView === 'probability'}
              id="pre-probability-tab"
              aria-controls="pre-probability-panel"
              tabIndex={activePreCheckView === 'probability' ? 0 : -1}
              className={`detail-tab-btn ${activePreCheckView === 'probability' ? 'active' : ''}`}
              onClick={() => setDetailView('probability')}
            >
              Nazariy ehtimollik va Karmaykl
            </button>
          </div>

          {activePreCheckView !== 'math' && <div id="pre-math-panel" role="tabpanel" aria-labelledby="pre-math-tab" hidden />}
          {activePreCheckView !== 'probability' && <div id="pre-probability-panel" role="tabpanel" aria-labelledby="pre-probability-tab" hidden />}
          {activePreCheckView === 'math' ? (
            <div id="pre-math-panel" role="tabpanel" aria-labelledby="pre-math-tab"><RoundExplorer key="educational-only" data={null} /></div>
          ) : (
            <div id="pre-probability-panel" className="observatory-stack" role="tabpanel" aria-labelledby="pre-probability-tab">
              <Suspense fallback={<div className="surface-panel panel-loading" role="status">Grafik yuklanmoqda…</div>}><ProbabilityExplorer initialK={safeRounds} /></Suspense>
              <CarmichaelSection rounds={safeRounds} />
            </div>
          )}
        </>
      )}

      {result && (
        <>
          <div className="layer-divider" aria-hidden="true">
            <span>02 · Natijani tushunish</span>
          </div>

          {isStaleResult && !busy && (
            <div className="stale-result-bar" role="status" aria-live="polite">
              <InlineNotice
                variant="warning"
                message={`Kiritish maydonidagi qiymatlar o‘zgartirildi. Quyida avvalgi tekshiruv natijasi ko‘rsatilmoqda: n = ${smallNumber(result.n, 10)}, k = ${result.k}.`}
              />
              {canQuickRecheck && (
                <button type="button" className="btn-secondary" onClick={onSubmitCheck}>
                  <Play size={14} aria-hidden="true" />
                  Joriy qiymatni tekshirish
                </button>
              )}
            </div>
          )}

          <VerdictBanner
            result={result}
            staleNotice={isStaleResult}
            onNewCheck={handleNewCheck}
            onScrollToExplorer={handleScrollToExplorer}
            onOpenBenchmark={onOpenBenchmark}
          />

          <div className="detail-tabs" role="tablist" onKeyDown={handleTabKeys} aria-label="Natija tafsilotlari bo‘limlari">
            <button
              type="button"
              role="tab"
              aria-selected={detailView === 'math'}
              id="result-math-tab"
              aria-controls="result-math-panel"
              tabIndex={detailView === 'math' ? 0 : -1}
              className={`detail-tab-btn ${detailView === 'math' ? 'active' : ''}`}
              onClick={() => setDetailView('math')}
            >
              Matematik asos
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={detailView === 'algorithms'}
              id="result-algorithms-tab"
              aria-controls="result-algorithms-panel"
              tabIndex={detailView === 'algorithms' ? 0 : -1}
              className={`detail-tab-btn ${detailView === 'algorithms' ? 'active' : ''}`}
              onClick={() => setDetailView('algorithms')}
            >
              Algoritmlar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={detailView === 'probability'}
              id="result-probability-tab"
              aria-controls="result-probability-panel"
              tabIndex={detailView === 'probability' ? 0 : -1}
              className={`detail-tab-btn ${detailView === 'probability' ? 'active' : ''}`}
              onClick={() => setDetailView('probability')}
            >
              Nazariy ehtimollik
            </button>
          </div>

          {detailView !== 'math' && <div id="result-math-panel" role="tabpanel" aria-labelledby="result-math-tab" hidden />}
          {detailView !== 'algorithms' && <div id="result-algorithms-panel" role="tabpanel" aria-labelledby="result-algorithms-tab" hidden />}
          {detailView !== 'probability' && <div id="result-probability-panel" role="tabpanel" aria-labelledby="result-probability-tab" hidden />}
          {detailView === 'math' && (
            <div id="result-math-panel" role="tabpanel" aria-labelledby="result-math-tab"><RoundExplorer key={`${result.n}:${result.k}`} data={result} /></div>
          )}

          {detailView === 'algorithms' && (
            <div id="result-algorithms-panel" className="observatory-stack" role="tabpanel" aria-labelledby="result-algorithms-tab">
              <AlgorithmComparison results={result.algorithms} />
              <Suspense fallback={<div className="surface-panel panel-loading" role="status">Grafik yuklanmoqda…</div>}><RuntimeChart results={result.algorithms} /></Suspense>
            </div>
          )}

          {detailView === 'probability' && (
            <div id="result-probability-panel" className="observatory-stack" role="tabpanel" aria-labelledby="result-probability-tab">
              <Suspense fallback={<div className="surface-panel panel-loading" role="status">Grafik yuklanmoqda…</div>}><ProbabilityExplorer initialK={safeRounds} /></Suspense>
              <CarmichaelSection rounds={safeRounds} />
            </div>
          )}
        </>
      )}

      <footer className="app-footer">
        <BookOpen size={15} aria-hidden="true" />
        <span>
          Ehtimoliy tublik testidan o‘tish matematik isbot emas; n &lt; 2⁶⁴ diapazondan tashqari
          holatlarda faqat nazariy yuqori xatolik chegaralari kafolatlanadi.
        </span>
      </footer>
    </div>
  )
}
