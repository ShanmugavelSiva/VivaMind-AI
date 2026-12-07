import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, BrainCircuit, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { useAuth } from '../context/useAuth'
import { getErrorMessage } from '../services/api'
import { Button } from './ui'

export default function AuthForm({ mode }) {
  const isSignup = mode === 'signup'
  const { signIn, signUp, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const update = (event) => setValues({ ...values, [event.target.name]: event.target.value })
  const validate = () => {
    const next = {}
    if (isSignup && !values.name.trim()) next.name = 'Enter your name.'
    if (!values.email.trim()) next.email = 'Enter your email address.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) next.email = 'Enter a valid email address.'
    if (!values.password) next.password = 'Enter your password.'
    else if (isSignup && values.password.length < 8) next.password = 'Use at least 8 characters.'
    if (isSignup && values.confirmPassword !== values.password) next.confirmPassword = 'Passwords do not match.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const submit = async (event) => {
    event.preventDefault()
    setServerError('')
    if (!validate()) return
    try {
      if (isSignup) {
        await signUp({ name: values.name.trim(), email: values.email.trim(), password: values.password })
        const nextPath = new URLSearchParams(location.search).get('next')
        const loginPath = nextPath?.startsWith('/') && !nextPath.startsWith('//') ? `/login?next=${encodeURIComponent(nextPath)}` : '/login'
        navigate(loginPath)
        return
      }

      await signIn({ email: values.email.trim(), password: values.password })
      const nextPath = new URLSearchParams(location.search).get('next')
      navigate(nextPath?.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/dashboard')
    } catch (error) {
      setServerError(getErrorMessage(error, isSignup ? 'Unable to create your account.' : 'Unable to sign in with those details.'))
    }
  }

  const field = (name, label, type, Icon) => <label className="form-field" htmlFor={name}><span>{label}</span><div className={`input-wrap ${errors[name] ? 'input-error' : ''}`}><Icon size={17} /><input id={name} name={name} type={name === 'password' && showPassword ? 'text' : type} value={values[name]} onChange={update} autoComplete={name === 'confirmPassword' ? 'new-password' : name} aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? `${name}-error` : undefined} />{name === 'password' && <button className="password-toggle" type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button>}</div>{errors[name] && <small className="field-error" id={`${name}-error`}>{errors[name]}</small>}</label>

  return <main className="auth-page"><div className="auth-side"><Link to="/" className="brand"><span className="brand-mark"><BrainCircuit size={21} /></span><span>VivaMind<span className="brand-ai"> AI</span></span></Link><div className="auth-side-copy"><span className="eyebrow">THINK CLEAR. SPEAK WITH CONFIDENCE.</span><h1>Your project has a story. Learn to tell it.</h1><p>Turn the hours you put into building into a conversation you can own.</p><div className="auth-orbit" aria-hidden="true"><span className="orbit-center"><BrainCircuit size={28} /></span><span className="orbit-dot orbit-dot-one">01</span><span className="orbit-dot orbit-dot-two">02</span><span className="orbit-dot orbit-dot-three">03</span></div></div><div className="auth-side-note">A calmer way to prepare for what comes next.</div></div><section className="auth-panel"><div className="auth-mobile-brand"><Link to="/" className="brand"><span className="brand-mark"><BrainCircuit size={21} /></span>VivaMind<span className="brand-ai"> AI</span></Link></div><div className="auth-form-box"><div className="eyebrow">YOUR WORKSPACE AWAITS</div><h2>{isSignup ? 'Create your account' : 'Welcome back'}</h2><p className="auth-intro">{isSignup ? 'A little preparation goes a long way.' : 'Pick up where your preparation left off.'}</p><form onSubmit={submit} noValidate>{isSignup && field('name', 'Full name', 'text', UserRound)}{field('email', 'Email address', 'email', Mail)}{field('password', 'Password', 'password', LockKeyhole)}{isSignup && field('confirmPassword', 'Confirm password', 'password', LockKeyhole)}{serverError && <div className="form-alert" role="alert">{serverError}</div>}<Button className="auth-submit" type="submit" disabled={loading} icon={ArrowRight}>{loading ? 'Connecting...' : isSignup ? 'Create account' : 'Sign in'}</Button></form><div className="auth-switch">{isSignup ? 'Already have an account?' : 'New to VivaMind AI?'} <Link to={isSignup ? '/login' : '/signup'}>{isSignup ? 'Sign in' : 'Create one'}</Link></div><p className="auth-privacy">Your project files are processed by your connected VivaMind service.</p></div></section></main>
}
