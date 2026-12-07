import { useEffect, useState } from 'react'
import { FileUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import ProjectCard from '../components/ProjectCard'
import { Button, EmptyState, ErrorState, LoadingState, PageTitle, Panel } from '../components/ui'
import { getErrorMessage } from '../services/api'
import { getProjects } from '../services/projectService'

export default function MyProjects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const load = async () => {
    try { setProjects(await getProjects()); setError('') } catch (requestError) { setError(getErrorMessage(requestError, 'Unable to load your projects.')) } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])
  const retry = () => { setLoading(true); load() }

  return <div className="page-stack"><PageTitle eyebrow="YOUR PROJECT LIBRARY" title="My projects" description="Reports and reviews linked to your workspace." action={<Link to="/upload"><Button icon={FileUp}>Upload project</Button></Link>} />{error && <ErrorState message={error} onRetry={retry} />}{loading ? <LoadingState label="Loading your projects" /> : projects.length ? <Panel className="project-list">{projects.map((project) => <ProjectCard key={project.id || project.filename} project={project} />)}</Panel> : !error && <EmptyState icon={FileUp} title="No projects yet" description="Upload a project report to create your first review." action={<Link to="/upload"><Button icon={FileUp}>Upload your first project</Button></Link>} />}</div>
}
