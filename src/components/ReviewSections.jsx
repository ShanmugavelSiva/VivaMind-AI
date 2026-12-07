import { Check, CircleAlert, Lightbulb, Target, Wrench } from 'lucide-react'
import { Panel } from './ui'

function ReviewBlock({ icon: Icon, title, items, empty, tone = '' }) {
  return <Panel className={`review-block ${tone}`}><div className="panel-heading"><span className="review-icon"><Icon size={17} /></span><h3>{title}</h3></div>{items?.length ? <ul className="review-list">{items.map((item, index) => <li key={`${title}-${index}`}>{typeof item === 'string' ? item : item.title || item.description || JSON.stringify(item)}</li>)}</ul> : <p className="muted-copy">{empty || 'No information was returned for this section.'}</p>}</Panel>
}

export function ProjectSummaryCard({ text }) {
  return <Panel className="summary-card"><div className="panel-heading"><span className="review-icon"><Wrench size={17} /></span><h3>Project summary</h3></div><p className="summary-copy">{text || 'A summary will appear here when the analysis service returns one.'}</p></Panel>
}

export function ProblemStatementCard({ text }) {
  return <Panel className="summary-card"><div className="panel-heading"><span className="review-icon"><Target size={17} /></span><h3>Problem statement</h3></div><p className="summary-copy">{text || 'No problem statement was returned.'}</p></Panel>
}

export function ObjectivesList({ items = [] }) {
  return <Panel className="review-block"><div className="panel-heading"><span className="review-icon"><Target size={17} /></span><h3>Objectives</h3></div>{items.length ? <ol className="objective-list">{items.map((item, index) => <li key={`objective-${index}`}>{typeof item === 'string' ? item : item.title || item.description || JSON.stringify(item)}</li>)}</ol> : <p className="muted-copy">No objectives were returned.</p>}</Panel>
}
export function TechStackCard({ items = [] }) {
  return <Panel className="review-block"><div className="panel-heading"><span className="review-icon"><Wrench size={17} /></span><h3>Technologies used</h3></div>{items.length ? <div className="tech-chips">{items.map((item, index) => <span className="tech-chip" key={`${item}-${index}`}>{typeof item === 'string' ? item : item.name || item.technology}</span>)}</div> : <p className="muted-copy">No technologies were returned.</p>}</Panel>
}
export function StrengthsCard({ items }) { return <ReviewBlock icon={Check} title="Strengths" items={items} tone="review-positive" /> }
export function WeaknessesCard({ items }) { return <ReviewBlock icon={CircleAlert} title="Weaknesses" items={items} tone="review-caution" /> }
export function TechnicalGapsCard({ items }) { return <ReviewBlock icon={Target} title="Missing technical areas" items={items} tone="review-caution" /> }
export function ImprovementCard({ items }) { return <ReviewBlock icon={Lightbulb} title="Improvement suggestions" items={items} /> }
