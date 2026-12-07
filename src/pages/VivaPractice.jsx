import { useEffect, useState } from 'react'
import { ArrowRight, MessageSquareText } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, EmptyState, ErrorState, LoadingState, PageTitle, Panel, Badge } from '../components/ui'
import { getErrorMessage } from '../services/api'
import { getProjects } from '../services/projectService'
import { formatDate } from '../utils/formatters'

export default function VivaPractice() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const load = async () => {
    try { setProjects(await getProjects()); setError('') } catch (requestError) { setError(getErrorMessage(requestError, 'Unable to load projects for viva practice.')) } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])
  const retry = () => { setLoading(true); load() }
  const reviewedProjects = projects.filter((project) => project.status === 'reviewed')

  return <div className="page-stack"><PageTitle eyebrow="PRACTICE ROOM" title="Viva practice" description="Choose a reviewed project to begin a tailored practice session." />{error && <ErrorState message={error} onRetry={retry} />}{loading ? <LoadingState label="Finding reviewed projects" /> : reviewedProjects.length ? <div className="practice-projects">{reviewedProjects.map((project) => <Panel className="practice-project" key={project.id || project.filename}><div className="practice-project-info"><span className="practice-project-icon"><MessageSquareText size={18} /></span><div><Badge tone="success">Review ready</Badge><h3>{project.title || project.filename || 'Project report'}</h3><span>{formatDate(project.createdAt)}{project.analysis?.technologies?.length ? ` · ${project.analysis.technologies.length} technologies identified` : ''}</span></div></div><Link to={`/viva/${project.id}/setup`} className="button button-primary">Set up practice <ArrowRight size={15} /></Link></Panel>)}</div> : !error && projects.length ? <EmptyState icon={MessageSquareText} title="No reviewed projects yet" description="Complete a project analysis before setting up a tailored viva." action={<Link to="/my-projects" className="text-link">View my projects <ArrowRight size={15} /></Link>} /> : !error && <EmptyState icon={MessageSquareText} title="Start with a project review" description="Upload your report first. Viva questions are based on your project context." action={<Link to="/upload"><Button>Upload a project <ArrowRight size={15} /></Button></Link>} />}</div>
}
