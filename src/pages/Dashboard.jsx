import { useEffect, useState } from 'react'
import { ArrowRight, BookOpenCheck, FileUp, MessageSquareText, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, EmptyState, ErrorState, LoadingState, PageTitle, Panel } from '../components/ui'
import { formatDate } from '../utils/formatters'
import ProjectCard from '../components/ProjectCard'
import { getProjects } from '../services/projectService'
import { getVivaHistory } from '../services/vivaService'
import { getErrorMessage } from '../services/api'
import { useAuth } from '../context/useAuth'

export default function Dashboard() {
  const [projects, setProjects] = useState([])
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { user } = useAuth()
  const name = user?.name || user?.full_name || user?.email?.split('@')[0] || 'there'
  const greeting = 'Good morning'

  const load = async () => {
    const results = await Promise.allSettled([getProjects(), getVivaHistory()])
    if (results[0].status === 'fulfilled') setProjects(results[0].value)
    if (results[1].status === 'fulfilled') setSessions(results[1].value)
    const failures = results.filter((result) => result.status === 'rejected')
    if (failures.length) setError(getErrorMessage(failures[0].reason, 'Unable to load all workspace activity.'))
    else setError('')
    setLoading(false)
  }

  useEffect(() => { load() }, [])
  const retry = () => { setLoading(true); setError(''); load() }
  const questions = sessions.reduce((total, session) => total + (Number(session.questions_attempted) || Number(session.questions_completed) || 0), 0)
  const reviewedCount = projects.filter((project) => project.status === 'reviewed').length
  const latestPerformance = sessions.find((session) => session.score !== undefined || session.overall_score !== undefined)
  const score = latestPerformance?.score ?? latestPerformance?.overall_score

  return <div className="page-stack"><PageTitle eyebrow="YOUR PREPARATION SPACE" title={`${greeting}, ${name}.`} description="A little more clarity for your next project conversation." action={<Link to="/upload"><Button icon={FileUp}>Upload project</Button></Link>} />
    <div className="stats-grid"><Panel className="stat-card"><span className="stat-icon stat-blue"><BookOpenCheck size={17} /></span><span className="stat-label">PROJECTS REVIEWED</span><strong>{loading ? '–' : reviewedCount}</strong><small>Reports in your workspace</small></Panel><Panel className="stat-card"><span className="stat-icon stat-mint"><MessageSquareText size={17} /></span><span className="stat-label">VIVA SESSIONS</span><strong>{loading ? '–' : sessions.length}</strong><small>Practice sessions completed</small></Panel><Panel className="stat-card"><span className="stat-icon stat-amber"><Sparkles size={17} /></span><span className="stat-label">QUESTIONS PRACTICED</span><strong>{loading ? '–' : questions}</strong><small>Across your viva sessions</small></Panel><Panel className="stat-card"><span className="stat-icon stat-coral"><ArrowRight size={17} /></span><span className="stat-label">LATEST PERFORMANCE</span><strong>{loading ? '–' : score ?? '—'}</strong><small>{score === undefined ? 'Shared when provided by your AI service' : 'Most recent result'}</small></Panel></div>
    <section className="section-block"><div className="section-heading-row"><div><span className="eyebrow">KEEP THE MOMENTUM</span><h2>Recent projects</h2></div><Link className="text-link" to="/history">View activity <ArrowRight size={15} /></Link></div>
      {error && <ErrorState message={error} onRetry={retry} />}
      {loading ? <LoadingState label="Loading recent projects" /> : projects.length ? <Panel className="project-list">{projects.slice(0, 5).map((project) => <ProjectCard key={project.id || project.filename} project={project} />)}</Panel> : !error && <EmptyState icon={FileUp} title="Your project workspace is ready" description="Start with a report. Your project reviews and viva sessions will appear here." action={<Link to="/upload"><Button icon={ArrowRight}>Upload your first project</Button></Link>} />}
    </section>
    {!loading && sessions.length > 0 && <Panel className="last-session"><div className="last-session-icon"><MessageSquareText size={18} /></div><div><span className="eyebrow">LATEST VIVA SESSION</span><h3>{sessions[0].project_title || sessions[0].project_name || 'Project practice'}</h3><p>{formatDate(sessions[0].created_at || sessions[0].started_at)}{sessions[0].questions_completed ? ` · ${sessions[0].questions_completed} questions completed` : ''}</p></div><Link className="text-link" to={`/viva/${sessions[0].id || sessions[0].session_id}/result`}>View result <ArrowRight size={15} /></Link></Panel>}
  </div>
}
