import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleAlert, RotateCcw, Sparkles } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { Button, ErrorState, LoadingState, PageTitle, Panel } from '../components/ui'
import { getVivaResult } from '../services/vivaService'
import { getErrorMessage } from '../services/api'

function ResultList({ title, items, icon: Icon }) {
  return <Panel className="result-list-panel"><div className="panel-heading"><span className="review-icon"><Icon size={17} /></span><h3>{title}</h3></div>{items?.length ? <ul className="review-list">{items.map((item, index) => <li key={`${title}-${index}`}>{typeof item === 'string' ? item : item.title || item.description || JSON.stringify(item)}</li>)}</ul> : <p className="muted-copy">No items were returned for this section.</p>}</Panel>
}

export default function VivaResult() {
  const { sessionId } = useParams()
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    getVivaResult(sessionId).then((data) => { if (active) setResult(data) }).catch((requestError) => { if (active) setError(getErrorMessage(requestError, 'Unable to load your viva result.')) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [sessionId])

  if (loading) return <LoadingState label="Loading session results" />
  if (error) return <div className="page-stack"><ErrorState message={error} /><Link to="/dashboard" className="text-link"><ArrowLeft size={15} /> Back to dashboard</Link></div>
  const categories = result?.performance_categories || result?.categories || result?.performance || {}
  const categoryRows = Array.isArray(categories) ? categories.map((item) => [item.name || item.category, item.value ?? item.rating ?? item.label]) : Object.entries(categories)
  const attempted = result?.questions_attempted ?? result?.questions_completed ?? result?.attempted
  const completed = result?.questions_completed ?? result?.completed
  const topics = result?.topics_covered || result?.topics || []
  const projectId = result?.project_id || result?.project?.id
  return <div className="page-stack"><PageTitle eyebrow="SESSION REVIEW" title="Viva completed" description="Here’s a summary from the answers you shared." action={<Link to="/dashboard"><Button variant="secondary" icon={ArrowLeft}>Dashboard</Button></Link>} /><div className="result-stats"><Panel><span>QUESTIONS ATTEMPTED</span><b>{attempted ?? '—'}</b></Panel><Panel><span>QUESTIONS COMPLETED</span><b>{completed ?? '—'}</b></Panel><Panel><span>TOPICS COVERED</span><b>{topics.length || '—'}</b></Panel></div><div className="result-layout"><div className="result-main"><Panel className="performance-panel"><div className="panel-heading"><span className="review-icon"><Sparkles size={17} /></span><h3>Performance overview</h3></div>{categoryRows.length ? <div className="category-list">{categoryRows.map(([name, value]) => <div className="category-row" key={name}><span>{String(name).replaceAll('_', ' ')}</span><b>{typeof value === 'object' ? value?.label || value?.score || '—' : value ?? '—'}</b></div>)}</div> : <p className="muted-copy">Performance categories will appear when returned by your viva service.</p>}</Panel><div className="result-two-col"><ResultList title="What you did well" items={result?.what_you_did_well || result?.strengths} icon={Check} /><ResultList title="Topics to improve" items={result?.topics_to_improve || result?.improvement_areas} icon={CircleAlert} /></div><ResultList title="Recommended preparation" items={result?.recommended_preparation || result?.recommendations} icon={Sparkles} />{topics.length > 0 && <Panel><div className="panel-heading"><span className="review-icon"><ArrowRight size={17} /></span><h3>Topics covered</h3></div><div className="tech-chips">{topics.map((topic, index) => <span key={`${topic}-${index}`} className="tech-chip">{typeof topic === 'string' ? topic : topic.name || topic.topic}</span>)}</div></Panel>}</div><aside className="result-aside"><Panel className="result-cta"><span className="result-cta-mark"><RotateCcw size={20} /></span><h3>Keep building your confidence.</h3><p>Practice again with a new session configuration, or revisit your project review.</p>{projectId ? <><Link to={`/viva/${projectId}/setup`} className="button button-primary full-button">Practice again <ArrowRight size={15} /></Link><Link to={`/review/${projectId}`} className="text-link">Back to project review <ArrowLeft size={15} /></Link></> : <p className="muted-copy">Your viva result was saved. Open the project from activity to practice again.</p>}</Panel></aside></div></div>
}
