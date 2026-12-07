import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Flag, SkipForward } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Button, ErrorState, LoadingState, PageTitle } from '../components/ui'
import { FeedbackCard, VivaProgress, VivaQuestionCard } from '../components/VivaParts'
import { finishVivaSession, getCurrentQuestion, skipVivaQuestion, submitAnswer } from '../services/vivaService'
import { getErrorMessage } from '../services/api'

export default function VivaSimulator() {
  const { sessionId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [questionData, setQuestionData] = useState(location.state?.initial || null)
  const [evaluation, setEvaluation] = useState(location.state?.initial?.feedback ? location.state.initial : null)
  const [answer, setAnswer] = useState('')
  const [questionNumber, setQuestionNumber] = useState(1)
  const [processing, setProcessing] = useState(false)
  const [loading, setLoading] = useState(!location.state?.initial)
  const [error, setError] = useState('')

  useEffect(() => {
    if (questionData) return
    let active = true
    getCurrentQuestion(sessionId).then((data) => { if (active) { setQuestionData(data); setEvaluation(data.feedback ? data : null) } }).catch((requestError) => { if (active) setError(getErrorMessage(requestError, 'Unable to load the next question.')) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [sessionId, questionData])

  const question = questionData?.question || questionData?.current_question || ''
  const feedback = evaluation?.feedback
  const total = location.state?.total || questionData?.total_questions || evaluation?.total_questions
  const topic = questionData?.topic || questionData?.category
  const difficulty = questionData?.difficulty

  const send = async (kind) => {
    if (processing) return
    setProcessing(true); setError('')
    try {
      const next = kind === 'skip' ? await skipVivaQuestion(sessionId) : await submitAnswer(sessionId, answer.trim())
      setQuestionNumber(Number(next.question_number || next.current_question_number) || questionNumber + 1)
      if (kind === 'skip' && !next.is_complete) {
        const skippedQuestion = next.next_question || next.question
        if (typeof skippedQuestion === 'string' && skippedQuestion) {
          setQuestionData({ ...questionData, question: skippedQuestion, topic: next.topic || questionData?.topic, difficulty: next.difficulty || questionData?.difficulty })
          setEvaluation(null)
        } else {
          const current = await getCurrentQuestion(sessionId)
          setQuestionData(current)
          setEvaluation(current.feedback ? current : null)
        }
      } else {
        setEvaluation(next)
        if (kind !== 'skip') setAnswer('')
      }
    } catch (requestError) { setError(getErrorMessage(requestError, 'Unable to submit your answer.')) } finally { setProcessing(false) }
  }

  const continueSession = async () => {
    if (evaluation?.is_complete) return navigate(`/viva/${sessionId}/result`)
    setProcessing(true); setError('')
    try {
      const nextQuestion = evaluation?.next_question || evaluation?.question
      if (typeof nextQuestion === 'string' && nextQuestion) {
        setQuestionData({ ...questionData, question: nextQuestion, topic: evaluation.topic || questionData?.topic, difficulty: evaluation.difficulty || questionData?.difficulty })
      } else {
        setQuestionData(await getCurrentQuestion(sessionId))
      }
      setEvaluation(null)
      setAnswer('')
    } catch (requestError) { setError(getErrorMessage(requestError, 'Unable to load the next question.')) } finally { setProcessing(false) }
  }

  const endSession = async () => {
    setProcessing(true); setError('')
    try { await finishVivaSession(sessionId); navigate(`/viva/${sessionId}/result`) } catch (requestError) { setError(getErrorMessage(requestError, 'Unable to end this session.')) } finally { setProcessing(false) }
  }

  if (loading) return <LoadingState label="Getting your viva question" />
  return <div className="page-stack viva-page"><div className="viva-topline"><Link to="/dashboard" className="back-link"><ArrowLeft size={15} /> Exit to dashboard</Link><span className="live-session"><i /> LIVE SESSION</span></div><PageTitle eyebrow={location.state?.project?.title || 'VIVAMIND AI · VIVA ROOM'} title="Viva practice" description="Take your time. Focus on explaining your reasoning." /><VivaProgress current={questionNumber} total={total} />{error && <ErrorState message={error} />}
    <VivaQuestionCard question={question} topic={topic} difficulty={difficulty} />
    {feedback ? <><FeedbackCard feedback={feedback} /><Button className="full-button" disabled={processing} onClick={continueSession} icon={ArrowRight}>{processing ? 'Loading next question...' : evaluation?.is_complete ? 'View session result' : 'Next question'}</Button></> : evaluation?.is_complete ? <Button className="full-button" onClick={() => navigate(`/viva/${sessionId}/result`)} icon={ArrowRight}>View session result</Button> : <section className="answer-panel"><label htmlFor="answer-input">Your answer</label><textarea id="answer-input" value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Type your answer here..." rows={7} disabled={processing} /><div className="answer-footer"><span>{answer.trim().length ? `${answer.trim().split(/\s+/).length} words` : 'Your response is sent to the viva service for feedback.'}</span><div><Button variant="secondary" disabled={processing} onClick={() => send('skip')} icon={SkipForward}>Skip</Button><Button disabled={!answer.trim() || processing} onClick={() => send('submit')}>{processing ? <><span className="spinner-small" /> Evaluating...</> : 'Submit answer'}</Button></div></div></section>}
    <button className="end-viva" onClick={endSession} disabled={processing}><Flag size={15} /> End viva session</button>
  </div>
}
