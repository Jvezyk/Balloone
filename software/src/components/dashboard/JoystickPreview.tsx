export function JoystickPreview({ label }: { label: string }) {
  return (
    <figure className="stick-preview">
      <svg viewBox="0 0 160 160" aria-hidden="true">
        <circle cx="80" cy="80" r="74" className="stick-base" />
        <circle cx="80" cy="80" r="53" className="stick-ring" />
        <path d="M80 6V154M6 80H154" className="stick-axis" />
        <circle cx="80" cy="80" r="30" className="stick-knob" />
        <circle cx="80" cy="80" r="21" className="stick-center" />
      </svg>
      <figcaption>{label} · Prévia visual</figcaption>
    </figure>
  )
}

