import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BrainCircuit, Menu, X } from 'lucide-react'

export default function MarketingNav() {
  const [open, setOpen] = useState(false)
  return <header className="marketing-nav"><Link to="/" className="brand"><span className="brand-mark"><BrainCircuit size={21} /></span><span>VivaMind<span className="brand-ai"> AI</span></span></Link><nav className={open ? 'marketing-links open' : 'marketing-links'} aria-label="Main navigation"><a href="/#features" onClick={() => setOpen(false)}>Features</a><a href="/#process" onClick={() => setOpen(false)}>How it works</a><Link to="/login" className="mobile-login">Sign in</Link></nav><div className="nav-actions"><Link to="/login" className="nav-login">Sign in</Link><Link to="/signup" className="button button-primary nav-cta">Get started <span aria-hidden="true">↗</span></Link></div><button className="mobile-menu" onClick={() => setOpen(!open)} aria-label={open ? 'Close menu' : 'Open menu'}>{open ? <X size={21} /> : <Menu size={21} />}</button></header>
}
