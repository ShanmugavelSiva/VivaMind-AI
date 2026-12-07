import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Bot, MessageSquareText } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Button, ErrorState, LoadingState, PageTitle, Panel } from '../components/ui'
import { getProject } from '../services/projectService'
import { createVivaSession } from '../services/vivaService'
import { getErrorMessage } from '../services/api'

const difficulties = ['Basic', 'Intermediate', 'Advanced', 'Mixed']
const styles = ['Academic', 'Technical', 'Industry']
const counts = [5, 10, 15]

export default function VivaSetup() {
  const { projectId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [project, setProject] = useState(location.state?.project || null)
  const [difficulty, setDifficulty] = useState('Mixed')
  const [questionCount, setQuestionCount] = useState(10)
  const [style, setStyle] = useState('Academic')
  const [loading, setLoading] = useState(!location.state?.project)
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (project) return
    let active = true
    getProject(projectId).then((data) => { if (active) setProject(data) }).catch((requestError) => { if (active) setError(getErrorMessage(requestError, 'Unable to load this project.')) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [projectId, project])

  const start = async () => {
    setStarting(true); setError('')
    try {
      const session = await createVivaSession(projectId, { difficulty: difficulty.toLowerCase(), question_count: questionCount, interview_style: style.toLowerCase() })
      const sessionId = session.session_id || session.id
      if (!sessionId) throw new Error('The session response did not include a session ID.')
      navigate(`/viva/${sessionId}`, { state: { initial: session, total: questionCount, project } })
    } catch (requestError) { setError(getErrorMessage(requestError, 'Unable to start a viva session.')) } finally { setStarting(false) }
  }

  if (loading) return <LoadingState label="Loading project details" />
  return <div className="page-stack narrow-page"><Link to={`/review/${projectId}`} state={{ project }} className="back-link"><ArrowLeft size={15} /> Project review</Link><PageTitle eyebrow="SESSION SETUP" title="Prepare for your viva" description="Shape a practice session around the way you want to prepare." />{error && <ErrorState message={error} />}
    <Panel className="setup-project"><span className="setup-project-icon"><MessageSquareText size={18} /></span><div><span className="eyebrow">PROJECT</span><b>{project?.title || project?.filename || 'Selected project'}</b></div><span className="setup-ai-mark"><Bot size={17} /></span></Panel>
    <Panel className="setup-options"><fieldset><legend>Difficulty</legend><div className="choice-grid choice-grid-four">{difficulties.map((item) => <button type="button" className={`choice-button ${difficulty === item ? 'selected' : ''}`} key={item} onClick={() => setDifficulty(item)} aria-pressed={difficulty === item}>{item}</button>)}</div></fieldset><fieldset><legend>Question count</legend><div className="choice-grid choice-grid-three">{counts.map((count) => <button type="button" className={`choice-button ${questionCount === count ? 'selected' : ''}`} key={count} onClick={() => setQuestionCount(count)} aria-pressed={questionCount === count}>{count}<small>questions</small></button>)}</div></fieldset><fieldset><legend>Interview style</legend><div className="choice-grid choice-grid-three">{styles.map((item) => <button type="button" className={`choice-button ${style === item ? 'selected' : ''}`} key={item} onClick={() => setStyle(item)} aria-pressed={style === item}>{item}</button>)}</div></fieldset></Panel>
    <div className="setup-note"><Bot size={17} /><p>The AI will ask questions based on your project and evaluate your answers. Feedback depends on your connected viva service.</p></div><Button className="full-button" disabled={starting || !project} onClick={start} icon={starting ? undefined : ArrowRight}>{starting ? <><span className="spinner-small" /> Preparing session...</> : 'Start viva'}</Button>
  </div>
}
