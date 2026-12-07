import { useMemo } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'

export function MathFormulaRenderer({ value, displayMode, className }: { value: string; displayMode: boolean; className: string }) {
  const markup = useMemo(() => katex.renderToString(value, { displayMode, throwOnError: false, trust: false, strict: 'ignore' }), [value, displayMode])
  return <div className={className} dangerouslySetInnerHTML={{ __html: markup }}/>
}
