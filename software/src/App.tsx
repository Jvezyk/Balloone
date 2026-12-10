import { Header } from './components/layout/Header'
import { Footer } from './components/layout/Footer'
import { Dashboard } from './components/dashboard/Dashboard'

import './styles/global.css'
import './styles/activity.css'

export default function App() {
  return (
    <>
      <Header />
      <Dashboard />
      <Footer />
    </>
  )
}