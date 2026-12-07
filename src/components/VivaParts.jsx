import { Bot, Check, CircleAlert, Lightbulb, MessageSquareText } from 'lucide-react'
import { Panel, ProgressBar } from './ui'

export function VivaProgress({ current, total }) {
  const progress = total ? Math.min(100, current / total * 100) : 0
  return <Panel className="viva-progress-panel"><div className="viva-progress-meta"><span>SESSION PROGRESS</span><b>{total ? `Question ${current} of ${total}` : `Question ${current}`}</b></div><ProgressBar value={progress} label="Viva session progress" /></Panel>
}

export function VivaQuestionCard({ question, topic, difficulty }) {
  return <Panel className="question-panel"><div className="question-top"><span className="examiner-avatar"><Bot size={21} /></span><div><b>AI examiner</b><small>Project-specific question</small></div><span className="question-tag">{topic || 'Viva question'}</span></div><h2>{question || 'Waiting for the next question...'}</h2><div className="question-meta">{difficulty && <span>DIFFICULTY <b>{difficulty}</b></span>}<span>TAKE A MOMENT TO THINK</span></div></Panel>
}

export function FeedbackCard({ feedback }) {
  const groups = [
    { key: 'correct_points', title: 'What you covered', icon: Check },
    { key: 'missing_points', title: 'What to add', icon: CircleAlert },
    { key: 'suggestions', title: 'Suggestions', icon: Lightbulb },
  ]
  return <Panel className="feedback-panel"><div className="panel-heading"><span className="review-icon"><MessageSquareText size={17} /></span><h3>AI feedback</h3></div><div className="feedback-groups">{groups.map(({ key, title, icon: Icon }) => <section key={key}><h4><Icon size={15} />{title}</h4>{feedback[key]?.length ? <ul>{feedback[key].map((item, index) => <li key={`${key}-${index}`}>{item}</li>)}</ul> : <p>No points returned.</p>}</section>)}</div>{feedback.improved_answer && <div className="improved-answer"><b>Try framing it this way</b><p>{feedback.improved_answer}</p></div>}</Panel>
}
