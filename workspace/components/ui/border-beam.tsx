import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'
interface BorderBeamProps { className?: string; size?: number; duration?: number; borderWidth?: number; anchor?: number; colorFrom?: string; colorTo?: string; delay?: number }
export function BorderBeam({ className, size = 200, duration = 15, anchor = 90, borderWidth = 1.5, colorFrom = '#ffaa40', colorTo = '#9c40ff', delay = 0 }: BorderBeamProps) {
  return <div aria-hidden="true" style={{ '--size': size, '--duration': `${duration}s`, '--anchor': anchor, '--border-width': borderWidth, '--color-from': colorFrom, '--color-to': colorTo, '--delay': `-${delay}s` } as CSSProperties} className={cn('ui-border-beam', className)} />
}
export default BorderBeam
