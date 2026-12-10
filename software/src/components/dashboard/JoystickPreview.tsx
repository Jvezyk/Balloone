import { useRef } from 'react'
import type { PointerEvent } from 'react'

type Props = { label: string; vertical?: boolean; value: number; change: (value: number) => void }

export function JoystickPreview({ label, vertical = false, value, change }: Props) {
  const active = useRef<number | null>(null)
  function move(e: PointerEvent<SVGSVGElement>) {
    if (active.current !== e.pointerId) return
    const box = e.currentTarget.getBoundingClientRect()
    const distance = vertical ? box.top + box.height / 2 - e.clientY : e.clientX - box.left - box.width / 2
    change(Math.round(Math.max(-1, Math.min(1, distance / (Math.min(box.width, box.height) * 0.28))) * 100))
  }
  function release(e: PointerEvent<SVGSVGElement>) {
    if (active.current !== e.pointerId) return
    active.current = null
    change(0)
  }
  return (
    <figure className="stick-preview">
      <svg viewBox="0 0 160 160" aria-label={label} role="img" style={{ touchAction: 'none', cursor: 'grab' }}
        onPointerDown={e => {
          if (active.current !== null || e.button !== 0) return
          active.current = e.pointerId
          e.currentTarget.setPointerCapture(e.pointerId)
          move(e)
        }}
        onPointerMove={move} onPointerUp={release} onLostPointerCapture={release} onPointerCancel={release}>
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
        <circle cx="80" cy="80" r="21" className="stick-center" />
      </g>
      </svg>
      <figcaption>{label} · {value}%</figcaption>
    </figure>
  )
}


