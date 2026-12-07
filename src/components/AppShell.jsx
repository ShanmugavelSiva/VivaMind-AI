import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { BookOpenCheck, BrainCircuit, FileUp, FolderClock, LayoutDashboard, LogOut, Menu, MessageSquareText, PanelLeftClose, Settings2, UserRound } from 'lucide-react'
import { useAuth } from '../context/useAuth'
import { initials } from '../utils/formatters'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/upload', label: 'Upload project', icon: FileUp },
  { to: '/my-projects', label: 'My projects', icon: BookOpenCheck },
  { to: '/viva-practice', label: 'Viva practice', icon: MessageSquareText },
  { to: '/history', label: 'History', icon: FolderClock },
]

export default function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const name = user?.name || user?.full_name || user?.email?.split('@')[0] || 'Student'

  const logout = () => { signOut(); navigate('/') }
  const closeMobile = () => setMobileOpen(false)

  return <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <NavLink to="/dashboard" className="brand" onClick={closeMobile}><span className="brand-mark"><BrainCircuit size={21} /></span><span>VivaMind<span className="brand-ai"> AI</span></span></NavLink>
      <div className="workspace-label">WORKSPACE</div>
      <nav className="side-nav" aria-label="Main navigation">
        {navItems.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} onClick={closeMobile} className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}><Icon size={18} /><span>{label}</span></NavLink>)}
      </nav>
      <div className="sidebar-spacer" />
      <div className="side-divider" />
      <NavLink to="/profile" onClick={closeMobile} className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}><UserRound size={18} /><span>Profile</span></NavLink>
      <NavLink to="/settings" onClick={closeMobile} className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}><Settings2 size={18} /><span>Settings</span></NavLink>
      <button className="side-link logout-link" onClick={logout}><LogOut size={18} /><span>Sign out</span></button>
      <div className="sidebar-user"><span className="avatar">{initials(name)}</span><span className="user-details"><b>{name}</b><small>{user?.email || 'Personal workspace'}</small></span><button className="collapse-button" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(!collapsed)}><PanelLeftClose size={16} /></button></div>
    </aside>
    {mobileOpen && <button className="drawer-scrim" onClick={closeMobile} aria-label="Close navigation" />}
    <div className="main-column">
      <header className="mobile-topbar"><button className="icon-button" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20} /></button><NavLink to="/dashboard" className="brand"><span className="brand-mark"><BrainCircuit size={19} /></span>VivaMind<span className="brand-ai"> AI</span></NavLink><NavLink to="/profile" className="avatar" aria-label="Open profile">{initials(name)}</NavLink></header>
      <main className="app-content"><Outlet /></main>
      <footer className="app-footer"><span>VivaMind AI</span><span>Built for sharper project conversations.</span><span className="footer-status"><i /> Workspace ready</span></footer>
    </div>
  </div>
}
