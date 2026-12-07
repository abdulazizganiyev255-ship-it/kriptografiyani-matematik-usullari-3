import { lazy, Suspense, useEffect, useRef, useState } from 'react'

interface MathFormulaProps {
  value: string
  displayMode?: boolean
  className?: string
}

const Renderer = lazy(() => import('./MathFormulaRenderer').then(m => ({ default: m.MathFormulaRenderer })))

export function MathFormula({ value, displayMode = true, className = 'math-expression' }: MathFormulaProps) {
  const slot = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (visible || !slot.current) return
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setVisible(true)
        observer.disconnect()
      }
    }, { rootMargin: '120px' })
    observer.observe(slot.current)
    return () => observer.disconnect()
  }, [visible])
  const fallback = <div className={className}><span className="math-formula-placeholder">{value}</span></div>
  return <div className="math-formula-slot" ref={slot}>
    {visible ? <Suspense fallback={fallback}><Renderer value={value} displayMode={displayMode} className={className}/></Suspense> : fallback}
  </div>
}
