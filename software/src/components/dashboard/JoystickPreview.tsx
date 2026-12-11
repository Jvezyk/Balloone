import { useRef } from 'react'
import type { PointerEvent } from 'react'

type Props = {
  label: string
  vertical?: boolean
  value: number
  enabled: boolean
  change: (value: number) => void
}

type Gesture = {
  id: number
  origin: number
  range: number
  last: number
}

export function JoystickPreview({ label, vertical = false, value, enabled, change }: Props) {
  const active = useRef<Gesture | null>(null)
  const coordinate = (e: PointerEvent<SVGSVGElement>) => vertical ? -e.clientY : e.clientX

  function move(e: PointerEvent<SVGSVGElement>) {
    const gesture = active.current
    if (!enabled || !gesture || gesture.id !== e.pointerId) return
    if (e.cancelable) e.preventDefault()
    const next = Math.round(Math.max(-1, Math.min(1, (coordinate(e) - gesture.origin) / gesture.range)) * 100)
    if (next === gesture.last) return
    gesture.last = next
    change(next)
  }

  function release(e: PointerEvent<SVGSVGElement>) {
    if (active.current?.id !== e.pointerId) return
    active.current = null
    change(0)
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
  }

  return (
    <figure className="stick-preview">
      <svg viewBox="0 0 160 160" aria-label={label} role="img" aria-disabled={!enabled}
        className="stick-input"
        onContextMenu={e => e.preventDefault()}
        onPointerDown={e => {
          if (!enabled || active.current !== null || e.button !== 0) return
          const box = e.currentTarget.getBoundingClientRect()
          const range = Math.min(box.width, box.height) * 0.28
          if (range <= 0) return
          if (e.cancelable) e.preventDefault()
          // Touch starts at neutral, regardless of where the finger lands.
          const origin = e.pointerType === 'mouse'
            ? (vertical ? -box.top - box.height / 2 : box.left + box.width / 2)
            : coordinate(e)
          e.currentTarget.setPointerCapture(e.pointerId)
          active.current = { id: e.pointerId, origin, range, last: 0 }
          move(e)
        }}
        onPointerMove={move} onPointerUp={release} onLostPointerCapture={release} onPointerCancel={release}>
        <rect width="160" height="160" fill="transparent" />
        <g className="stick-touch">
          <circle cx="80" cy="80" r="73" className="stick-base" />
          <path d={vertical ? 'M80 12V148' : 'M12 80H148'} className="stick-axis" />
        </g>
        <g className="stick-desktop" transform={vertical ? 'rotate(90 80 80)' : undefined}>
          <rect x="5" y="48" width="150" height="64" rx="32" className="stick-base" />
          <path d="M18 80H142" className="stick-axis" />
        </g>
        <g transform={`translate(${vertical ? 0 : value * 0.44} ${vertical ? -value * 0.44 : 0})`}>
        <circle cx="80" cy="80" r="30" className="stick-knob" />
        {/* Decorative record grooves; input geometry and handlers stay unchanged. */}
        <g pointerEvents="none" aria-hidden="true">
          {[28, 25, 22].map(radius => (
            <circle key={radius} cx="80" cy="80" r={radius} fill="none" stroke="#77798a" strokeWidth=".55" />
          ))}
          <circle cx="80" cy="80" r="17" className="stick-center" />
          <path d="M69 75 Q76 70 83 73 M73 89 Q81 85 90 88" stroke="#eeece5" strokeWidth="1.2" fill="none" strokeLinecap="round" />
          <circle cx="80" cy="80" r="2.5" fill="#171821" />
        </g>
      </g>
      </svg>
      <figcaption>{label} · {value}%</figcaption>
    </figure>
  )
}


