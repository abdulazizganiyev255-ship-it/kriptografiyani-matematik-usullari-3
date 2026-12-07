import { type RefObject } from 'react'
import { BarChart3, Menu, Search } from 'lucide-react'
import type { AppPage, ApiHealthState } from './Sidebar'

interface TopBarProps {
  page: AppPage
  health: ApiHealthState
  mobileOpen: boolean
  menuButtonRef?: RefObject<HTMLButtonElement | null>
  onOpenMobile: () => void
  onSelectPage: (page: AppPage) => void
}

export function TopBar({ page, health, mobileOpen, menuButtonRef, onOpenMobile, onSelectPage }: TopBarProps) {
  return (
    <header className="topbar mobile-glass-header">
      <div className="mobile-brand-row">
        <div className="mobile-brand"><span className="brand-mark" aria-hidden="true">ℙ</span><strong>PrimeGuard</strong></div>
        <span className={`mobile-health ${health}`} role="status"><i aria-hidden="true" />{health === 'online' ? 'API faol' : health === 'checking' ? 'API tekshirilmoqda' : 'API uzilgan'}</span>
        <button ref={menuButtonRef} type="button" className="menu-toggle" onClick={onOpenMobile} aria-label="Menyuni ochish" aria-expanded={mobileOpen} aria-controls="primary-navigation-drawer"><Menu size={19} aria-hidden="true" /></button>
      </div>
      <nav className="mobile-workspace-nav" aria-label="Mobil ishchi bo‘limlar">
        <button type="button" aria-current={page === 'check' ? 'page' : undefined} onClick={() => onSelectPage('check')}><Search size={16} aria-hidden="true" />Tekshirish</button>
        <button type="button" aria-current={page === 'compare' ? 'page' : undefined} onClick={() => onSelectPage('compare')}><BarChart3 size={16} aria-hidden="true" />Taqqoslash</button>
      </nav>
    </header>
  )
}
