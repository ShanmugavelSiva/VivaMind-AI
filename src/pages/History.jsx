import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, FileText, MessageSquareText, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, EmptyState, ErrorState, LoadingState, PageTitle, Panel } from '../components/ui'
import { formatDate } from '../utils/formatters'
import { getProjects } from '../services/projectService'
import { getVivaHistory } from '../services/vivaService'
import { getErrorMessage } from '../services/api'

const filters = ['All activity', 'Reviewed', 'Viva completed', 'Pending']

export default function History() {
  const [projects, setProjects] = useState([])
  const [sessions, setSessions] = useState([])
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState(filters[0])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const load = async () => {
    const results = await Promise.allSettled([getProjects(), getVivaHistory()])
    if (results[0].status === 'fulfilled') setProjects(results[0].value)
    if (results[1].status === 'fulfilled') setSessions(results[1].value)
    const failures = results.filter((item) => item.status === 'rejected')
    if (failures.length) setError(getErrorMessage(failures[0].reason, 'Unable to load all of your history.'))
    else setError('')
    setLoading(false)
  }
  useEffect(() => { load() }, [])
  const retry = () => { setLoading(true); setError(''); load() }
  const visibleProjects = useMemo(() => projects.filter((project) => {
    const matches = `${project.title} ${project.filename}`.toLowerCase().includes(query.toLowerCase())
    if (!matches) return false
    if (filter === 'Viva completed') return sessions.some((session) => String(session.project_id) === String(project.id) && session.is_complete !== false)
    if (filter === 'Reviewed') return project.status === 'reviewed'
    if (filter === 'Pending') return project.status !== 'reviewed'
    return true
  }), [projects, query, filter, sessions])
  const visibleSessions = sessions.filter((session) => {
    const matchesSearch = `${session.project_title || session.project_name || ''} ${session.interview_style || ''}`.toLowerCase().includes(query.toLowerCase())
    const matchesFilter = filter === 'All activity' || filter === 'Reviewed' || (filter === 'Viva completed' && session.is_complete !== false) || (filter === 'Pending' && session.is_complete === false)
    return matchesSearch && matchesFilter
  })
  return <div className="page-stack"><PageTitle eyebrow="YOUR PREPARATION TIMELINE" title="Activity" description="Project reviews and viva sessions, all in one place." /><div className="history-tools"><label className="search-field"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search projects and sessions" aria-label="Search history" /></label><div className="filter-tabs" role="tablist" aria-label="Filter activity">{filters.map((item) => <button role="tab" aria-selected={filter === item} className={filter === item ? 'active' : ''} key={item} onClick={() => setFilter(item)}>{item}</button>)}</div></div>{error && <ErrorState message={error} onRetry={retry} />}{loading ? <LoadingState label="Loading activity" /> : <><section className="history-section"><div className="section-heading-row"><div><span className="eyebrow">DOCUMENTS</span><h2>Past projects</h2></div><span className="count-label">{visibleProjects.length} projects</span></div>{visibleProjects.length ? <Panel className="history-table-wrap"><table className="history-table"><thead><tr><th>PROJECT</th><th>DATE</th><th>REVIEW STATUS</th><th>ACTION</th></tr></thead><tbody>{visibleProjects.map((project) => <tr key={project.id || project.filename}><td><span className="table-project"><FileText size={17} />{project.title || project.filename}</span></td><td>{formatDate(project.createdAt)}</td><td><Badge tone={project.status === 'reviewed' ? 'success' : 'default'}>{project.status === 'reviewed' ? 'Reviewed' : 'Pending'}</Badge></td><td>{project.status === 'reviewed' ? <Link to={`/review/${project.id}`} className="action-link">View review <ArrowUpRight size={14} /></Link> : <span className="muted-copy">Analysis pending</span>}</td></tr>)}</tbody></table></Panel> : <EmptyState icon={FileText} title="No matching projects" description="Try another search or upload a report to start a project review." />}</section><section className="history-section"><div className="section-heading-row"><div><span className="eyebrow">PRACTICE</span><h2>Past viva sessions</h2></div><span className="count-label">{visibleSessions.length} sessions</span></div>{visibleSessions.length ? <Panel className="session-list">{visibleSessions.map((session) => <article className="session-row" key={session.id || session.session_id}><span className="session-icon"><MessageSquareText size={18} /></span><div className="session-info"><b>{session.project_title || session.project_name || 'Project viva'}</b><span>{formatDate(session.created_at || session.started_at)}{session.questions_completed ? ` · ${session.questions_completed} questions` : ''}</span></div><Badge tone={session.is_complete === false ? 'default' : 'success'}>{session.is_complete === false ? 'In progress' : 'Completed'}</Badge><div className="project-actions">{session.is_complete === false ? <Link className="action-link" to={`/viva/${session.id || session.session_id}`}>Continue <ArrowUpRight size={14} /></Link> : <Link className="action-link" to={`/viva/${session.id || session.session_id}/result`}>Result <ArrowUpRight size={14} /></Link>}{session.project_id && <Link className="action-link" to={`/viva/${session.project_id}/setup`}>Practice again</Link>}</div></article>)}</Panel> : <EmptyState icon={MessageSquareText} title="No viva sessions yet" description="Complete a project review, then start a tailored practice session." />}</section></>}</div>
}
