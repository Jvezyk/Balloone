declare const __BALLOONE_HARDWARE__: boolean

export function Header() {
  return (
    <header className="header">
      <div className="brand">
        <span>TITANS ROBOTICS</span>
        <strong>BALLOONE<b>.</b></strong>
      </div>

      <span className="demo-badge">
        {__BALLOONE_HARDWARE__ ? 'Controle Wi-Fi' : 'Bancada local'}
      </span>
    </header>
  )
}
