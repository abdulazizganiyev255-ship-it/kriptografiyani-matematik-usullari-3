import { useState } from 'react'
import { ArrowRight, ChevronRight, FlaskConical } from 'lucide-react'
import { InlineNotice } from '../../components/feedback/InlineNotice'
import type { CarmichaelResponse, TraceResponse } from '../../domain/contracts'
import { ALGO_LABELS } from '../../domain/mathFormat'
import { validateCarmichaelInput } from '../../domain/validation'
import { api } from '../../services/api'

interface CarmichaelSectionProps {
  rounds: number
}

interface FixedExampleState {
  a2Trace: TraceResponse
  a5Trace: TraceResponse
}

export function CarmichaelSection({ rounds }: CarmichaelSectionProps) {
  const [open, setOpen] = useState(false)
  const [candidate, setCandidate] = useState('561')
  const [data, setData] = useState<CarmichaelResponse | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const [fixedBusy, setFixedBusy] = useState(false)
  const [fixedError, setFixedError] = useState('')
  const [fixedResult, setFixedResult] = useState<FixedExampleState | null>(null)

  async function runExperiment() {
    const validationErr = validateCarmichaelInput(candidate)
    if (validationErr) {
      setError(validationErr)
      return
    }
    setBusy(true)
    setError('')
    setData(null)
    try {
      const response = await api.carmichael(candidate, rounds)
      setData(response)
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Karmaykl tajribasi xatosi')
    } finally {
      setBusy(false)
    }
  }

  async function runFixedBaseExample() {
    setFixedBusy(true)
    setFixedError('')
    setFixedResult(null)
    try {
      const [a2Trace, a5Trace] = await Promise.all([
        api.educationalTrace('561', 'Fermat', '2'),
        api.educationalTrace('561', 'Miller-Rabin', '5'),
      ])
      setFixedResult({ a2Trace, a5Trace })
    } catch (problem) {
      setFixedError(problem instanceof Error ? problem.message : 'O‘quv misolini hisoblashda xato')
    } finally {
      setFixedBusy(false)
    }
  }

  return (
    <section className="surface-panel accordion-panel carmichael-lab" aria-label="Karmaykl sonlari o‘quv tajribasi">
      <button
        type="button"
        className="accordion-toggle"
        onClick={() => setOpen(prev => !prev)}
        aria-expanded={open}
        aria-controls="carmichael-lab-body"
      >
        <span className="accordion-icon" aria-hidden="true">
          <FlaskConical size={20} />
        </span>
        <span className="accordion-title-wrap">
          <strong>Karmaykl sonlari va Korselt mezoni</strong>
          <small>
            561 = 3 × 11 × 17 misolida Ferma testining cheklovi va asos tanlash ta’sirini tekshiring
          </small>
        </span>
        <ChevronRight className={`accordion-chevron ${open ? 'open' : ''}`} size={19} aria-hidden="true" />
      </button>

      {!open && <div id="carmichael-lab-body" hidden />}
      {open && (
        <div id="carmichael-lab-body" className="accordion-body">
          <div className="narrative-grid" aria-label="Karmaykl soni bo‘yicha qisqacha izoh">
            <div className="narrative-step">
              <strong>1. Nega 561 murakkab?</strong>
              <p>
                561 = 3 × 11 × 17 ko‘rinishida uchta toq tub ko‘paytuvchiga ajraladi; ya’ni u tub son
                emas.
              </p>
            </div>
            <div className="narrative-step">
              <strong>2. Nega Ferma qabul qilishi mumkin?</strong>
              <p>
                Korselt mezoniga ko‘ra 561 bilan o‘zaro tub barcha asoslarda{' '}
                <span className="mono">a⁵⁶⁰ ≡ 1 (mod 561)</span> tengligi bajariladi.
              </p>
            </div>
            <div className="narrative-step">
              <strong>3. Boshqa algoritmlar qanday baholaydi?</strong>
              <p>
                Miller–Rabin kuchliroq shartlarni tekshirib,
                murakkablik guvohlarini aniqlaydi.
              </p>
            </div>
            <div className="narrative-step">
              <strong>4. Kuzatilgan dalil nimani anglatadi?</strong>
              <p>
                Bitta asosdan o‘tish tublik isboti emas; aksincha, bitta guvoh topilishi sonning
                murakkabligini qat’iy isbotlaydi.
              </p>
            </div>
          </div>

          <div className="carmichael-split">
            <div className="sub-block">
              <h3>1. Tasodifiy asoslar va Korselt mezoni</h3>
              <p>
                Kiritilgan toq son (5–1 000 000) tub ko‘paytuvchilarga ajratiladi, Korselt mezoni
                tekshiriladi va 2 ta algoritm o‘zaro tub tasodifiy asoslarda sinab ko‘riladi.
              </p>

              <div className="carmichael-controls">
                <label className="control-group" style={{ minWidth: 210 }}>
                  <span>Namuna yoki toq son</span>
                  <select
                    className="select-input"
                    value={['561', '1105', '1729', '2465', '2821', '8911'].includes(candidate) ? candidate : 'custom'}
                    onChange={event => {
                      if (event.target.value !== 'custom') setCandidate(event.target.value)
                    }}
                  >
                    <option value="561">561 (eng kichik Karmaykl soni)</option>
                    <option value="1105">1105 = 5 × 13 × 17</option>
                    <option value="1729">1729 (Ramanujan–Hardi soni)</option>
                    <option value="2465">2465 = 5 × 17 × 29</option>
                    <option value="2821">2821 = 7 × 13 × 31</option>
                    <option value="8911">8911 = 7 × 19 × 67</option>
                    <option value="custom">Boshqa toq son…</option>
                  </select>
                </label>

                <label className="control-group" style={{ width: 130 }}>
                  <span>Son qiymati</span>
                  <input
                    type="text"
                    className="number-small-input mono"
                    value={candidate}
                    onChange={event => setCandidate(event.target.value)}
                    aria-label="Karmaykl tajribasi uchun son"
                  />
                </label>

                <button
                  type="button"
                  className="btn-secondary"
                  onClick={runExperiment}
                  disabled={busy}
                >
                  {busy ? 'Tekshirilmoqda…' : 'Tajribani boshlash'}
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>

              {error && <InlineNotice variant="error" message={error} />}

              {data && (
                <div>
                  <div className="inline-notice info factorization-readout" style={{ marginBottom: 12 }}>
                    <div>
                      <div className="mono" style={{ fontWeight: 600 }}>
                        {data.n} {data.factorization_complete ? '=' : '→'} {data.factor_powers.map(([p, e]) => e === 1 ? String(p) : `${p}^${e}`).join(' × ')}
                      </div>
                      <div style={{ fontSize: 12.5, marginTop: 4 }}>
                        {data.is_carmichael === true
                          ? 'Karmaykl soni — barcha Korselt shartlari bajarildi (aniq murakkab).'
                          : data.is_carmichael === false
                            ? 'Karmaykl soni emas.'
                            : 'Ko‘paytuvchilarga ajratish cheklovga yetdi.'}
                      </div>
                    </div>
                  </div>

                  <div className="carmichael-algo-list">
                    {data.algorithms.map(res => (
                      <div key={res.algorithm} className="carmichael-algo-row">
                        <strong>{ALGO_LABELS[res.algorithm]}</strong>
                        <span
                          className={`status-inline ${res.is_prime ? 'probable' : 'composite'}`}
                        >
                          {res.is_prime ? 'O‘zaro tub asoslardan o‘tdi' : 'Murakkablik aniqlandi'}
                        </span>
                      </div>
                    ))}
                  </div>

                  <ul className="korselt-list">
                    {data.korselt_details.map((line, i) => (
                      <li key={i}>• {line}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="sub-block">
              <h3>2. Belgilangan asosli o‘quv misoli (n = 561)</h3>
              <p>
                Ferma a = 2 asosida sinovdan o‘tishini, Miller–Rabin esa a = 5 asosida
                murakkablik guvohini topishini ko‘ring.
              </p>

              <button
                type="button"
                className="btn-secondary"
                onClick={runFixedBaseExample}
                disabled={fixedBusy}
              >
                {fixedBusy ? 'Hisoblanmoqda…' : 'a = 2 va a = 5 asoslarini tekshirish'}
                <ArrowRight size={14} aria-hidden="true" />
              </button>

              {fixedError && <InlineNotice variant="error" message={fixedError} />}

              {fixedResult && (
                <div className="fixed-outcome-list">
                  <div className="fixed-outcome-row">
                    <div className="fixed-outcome-head">
                      <strong className="mono op-base">a = 2 (Ferma)</strong>
                      <span className={`status-inline ${fixedResult.a2Trace.computed_pass ? 'probable' : 'composite'}`}>{fixedResult.a2Trace.computed_pass ? '1 raunddan o‘tdi' : 'Murakkablik guvohi'}</span>
                    </div>
                    <div className="fixed-outcome-math">
                      {fixedResult.a2Trace.steps[3]?.value ?? fixedResult.a2Trace.steps.at(-1)?.value}
                    </div>
                    <div className="fixed-outcome-note">
                      {fixedResult.a2Trace.steps.at(-1)?.explanation} {fixedResult.a2Trace.computed_pass ? 'Bitta raund tublikni isbotlamaydi.' : ''}
                    </div>
                  </div>

                  <div className="fixed-outcome-row">
                    <div className="fixed-outcome-head">
                      <strong className="mono op-base">a = 5 (Miller–Rabin)</strong>
                      <span className={`status-inline ${fixedResult.a5Trace.computed_pass ? 'probable' : 'composite'}`}>{fixedResult.a5Trace.computed_pass ? '1 raunddan o‘tdi' : 'Murakkablik guvohi'}</span>
                    </div>
                    <div className="fixed-outcome-math">
                      {fixedResult.a5Trace.steps.at(-2)?.value ?? fixedResult.a5Trace.steps.at(-1)?.value}
                    </div>
                    <div className="fixed-outcome-note">
                      {fixedResult.a5Trace.steps.at(-1)?.explanation}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
