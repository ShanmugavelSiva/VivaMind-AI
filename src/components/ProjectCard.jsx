import { ArrowUpRight, FileText, MessageSquareText } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from './ui'
import { formatDate } from '../utils/formatters'

export default function ProjectCard({ project }) {
  const reviewed = project.status === 'reviewed'
  return <article className="project-row"><span className="project-file-icon"><FileText size={19} /></span><div className="project-row-info"><Link to={`/review/${project.id}`} className="project-title">{project.title || project.filename || 'Untitled project'}</Link><span>{formatDate(project.createdAt)} <i /> {project.analysis?.technologies?.length ? `${project.analysis.technologies.length} technologies identified` : 'Project report'}</span></div><Badge tone={reviewed ? 'success' : 'default'}>{reviewed ? 'Reviewed' : 'Pending'}</Badge><div className="project-actions">{reviewed ? <><Link to={`/review/${project.id}`} className="action-link">Review <ArrowUpRight size={14} /></Link><Link to={`/viva/${project.id}/setup`} className="action-link"><MessageSquareText size={14} /> Practice</Link></> : <span className="muted-copy">Analysis pending</span>}</div></article>
}
