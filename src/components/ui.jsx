import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { AlertCircle, Check, LoaderCircle, Sparkles } from 'lucide-react'

export function Button({ children, variant = 'primary', icon: Icon, className = '', ...props }) {
  return <button className={`button button-${variant} ${className}`} {...props}>{children}{Icon && <Icon size={16} aria-hidden="true" />}</button>
}

export function Panel({ children, className = '', ...props }) {
  return <section className={`panel ${className}`} {...props}>{children}</section>
}

export function Card(props) {
  return <Panel {...props} />
}

export function Input({ id, label, error, className = '', ...props }) {
  return <label className="form-field" htmlFor={id}><span>{label}</span><input id={id} className={`text-input ${className}`} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} {...props} />{error && <small className="field-error" id={`${id}-error`}>{error}</small>}</label>
}

export function Badge({ children, tone = 'default' }) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}

export function PageTitle({ eyebrow, title, description, action }) {
  return <div className="page-title"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{action && <div className="page-title-action">{action}</div>}</div>
}

export function EmptyState({ icon: Icon = Sparkles, title, description, action }) {
  return <div className="empty-state"><span className="empty-icon"><Icon size={21} /></span><h3>{title}</h3><p>{description}</p>{action}</div>
}

export function ErrorState({ message, onRetry }) {
  return <div className="error-state" role="alert"><AlertCircle size={18} /><span>{message}</span>{onRetry && <button className="text-button" onClick={onRetry}>Try again</button>}</div>
}

export function LoadingState({ label = 'Loading your workspace' }) {
  return <div className="loading-state" role="status"><LoaderCircle className="spin" size={20} /><span>{label}</span></div>
}

export function Spinner({ label = 'Loading' }) {
  return <span className="loading-state" role="status"><LoaderCircle className="spin" size={18} /><span>{label}</span></span>
}

export function Skeleton({ className = '' }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />
}

export function ProgressBar({ value = 0, label }) {
  const safeValue = Math.min(100, Math.max(0, Number(value) || 0))
  return <div className="progress-wrap"><div className="progress-track" role="progressbar" aria-label={label || 'Progress'} aria-valuenow={safeValue} aria-valuemin="0" aria-valuemax="100"><motion.div className="progress-fill" initial={{ width: 0 }} animate={{ width: `${safeValue}%` }} /></div><span>{safeValue}%</span></div>
}

export function Toast({ message, type = 'success', onClose }) {
  return <motion.div className={`toast toast-${type}`} role="status" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}><span className="toast-icon">{type === 'success' ? <Check size={16} /> : <AlertCircle size={16} />}</span>{message}<button onClick={onClose} aria-label="Dismiss notification">×</button></motion.div>
}

export function Modal({ title, children, onClose }) {
  useEffect(() => {
    const dismissOnEscape = (event) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', dismissOnEscape)
    return () => document.removeEventListener('keydown', dismissOnEscape)
  }, [onClose])

  return <div className="modal-scrim" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="panel-heading"><h2 id="modal-title">{title}</h2><button className="icon-button" onClick={onClose} aria-label="Close dialog">×</button></div>{children}</section></div>
}

export function ConfirmDialog({ title, message, confirmLabel = 'Confirm', onConfirm, onClose }) {
  return <Modal title={title} onClose={onClose}><p className="muted-copy">{message}</p><div className="modal-actions"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={onConfirm}>{confirmLabel}</Button></div></Modal>
}

