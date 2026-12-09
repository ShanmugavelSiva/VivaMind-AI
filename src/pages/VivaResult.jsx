
import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  RotateCcw,
  Sparkles,
  Download,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import {
  Button,
  ErrorState,
  LoadingState,
  PageTitle,
  Panel,
} from '../components/ui'
import { getVivaResult } from '../services/vivaService'
import { getErrorMessage } from '../services/api'

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character])
}

function displayValue(value) {
  if (value === null || value === undefined || value === '') return '—'

  if (typeof value === 'object') {
    return value.label ?? value.score ?? JSON.stringify(value)
  }

  return String(value)
}

function getItemText(item) {
  if (typeof item === 'string') return item

  if (item && typeof item === 'object') {
    return item.title || item.description || item.name || item.topic || JSON.stringify(item)
  }

  return String(item ?? '')
}

function createReportList(title, items) {
  if (!Array.isArray(items) || items.length === 0) return ''

  return `
    <section class="report-card">
      <h2>${escapeHtml(title)}</h2>
      <ul>
        ${items.map((item) => `<li>${escapeHtml(getItemText(item))}</li>`).join('')}
      </ul>
    </section>
  `
}

function ResultList({ title, items, icon: Icon }) {
  return (
    <Panel className="result-list-panel">
      <div className="panel-heading">
        <span className="review-icon"><Icon size={17} /></span>
        <h3>{title}</h3>
      </div>

      {items?.length ? (
        <ul className="review-list">
          {items.map((item, index) => (
            <li key={`${title}-${index}`}>
              {getItemText(item)}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted-copy">No items were returned for this section.</p>
      )}
    </Panel>
  )
}

export default function VivaResult() {
  const { sessionId } = useParams()

  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    getVivaResult(sessionId)
      .then((data) => {
        if (active) setResult(data)
      })
      .catch((requestError) => {
        if (active) {
          setError(getErrorMessage(requestError, 'Unable to load your viva result.'))
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [sessionId])

  if (loading) {
    return <LoadingState label="Loading session results" />
  }

  if (error) {
    return (
      <div className="page-stack">
        <ErrorState message={error} />
        <Link to="/dashboard" className="text-link">
          <ArrowLeft size={15} /> Back to dashboard
        </Link>
      </div>
    )
  }

  const categories =
    result?.performance_categories ||
    result?.categories ||
    result?.performance ||
    {}

  const categoryRows = Array.isArray(categories)
    ? categories.map((item) => [
        item.name || item.category,
        item.value ?? item.rating ?? item.label,
      ])
    : Object.entries(categories)

  const attempted =
    result?.questions_attempted ??
    result?.questions_completed ??
    result?.attempted

  const completed =
    result?.questions_completed ??
    result?.completed

  const topics = result?.topics_covered || result?.topics || []
  const projectId = result?.project_id || result?.project?.id

  const handleExportPDF = () => {
    const reportWindow = window.open('', '_blank', 'width=900,height=700')

    if (!reportWindow) {
      window.alert('Please allow pop-ups to export your viva report.')
      return
    }

    reportWindow.opener = null

    const studentName =
      result?.student_name ||
      result?.user?.name ||
      ''

    const projectName =
      result?.project?.name ||
      result?.project?.title ||
      result?.project_name ||
      ''

    const score =
      result?.overall_score ??
      result?.score ??
      result?.percentage

    const performanceHTML = categoryRows.length
      ? `
        <section class="report-card">
          <h2>Performance Overview</h2>
          <table>
            <thead>
              <tr><th>Category</th><th>Performance</th></tr>
            </thead>
            <tbody>
              ${categoryRows.map(([name, value]) => `
                <tr>
                  <td>${escapeHtml(String(name).replaceAll('_', ' '))}</td>
                  <td>${escapeHtml(displayValue(value))}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </section>
      `
      : ''

    const topicsHTML = topics.length
      ? `
        <section class="report-card">
          <h2>Topics Covered</h2>
          <ul>
            ${topics.map((topic) => `
              <li>${escapeHtml(
                typeof topic === 'string'
                  ? topic
                  : topic.name || topic.topic || ''
              )}</li>
            `).join('')}
          </ul>
        </section>
      `
      : ''

    const generatedAt = new Date().toLocaleString()

    const reportHTML = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>VivaMind AI - Viva Report</title>

        <style>
          * {
            box-sizing: border-box;
          }

          body {
            font-family: Arial, sans-serif;
            color: #202938;
            background: #f4f6fa;
            margin: 0;
            padding: 35px;
            line-height: 1.6;
          }

          .report {
            max-width: 850px;
            margin: auto;
          }

          header {
            background: #172554;
            color: white;
            padding: 30px;
            border-radius: 12px;
            margin-bottom: 25px;
          }

          header h1 {
            margin: 0;
            font-size: 28px;
          }

          header p {
            color: #dbeafe;
            margin-bottom: 0;
          }

          .report-card {
            background: white;
            padding: 22px;
            border: 1px solid #e2e8f0;
            border-radius: 10px;
            margin-bottom: 18px;
            break-inside: avoid;
          }

          h2 {
            color: #172554;
            font-size: 19px;
            margin-top: 0;
            border-bottom: 1px solid #e2e8f0;
            padding-bottom: 10px;
          }

          .summary-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 12px;
          }

          .summary-item {
            background: #eff6ff;
            border-radius: 8px;
            padding: 16px;
          }

          .summary-item span {
            display: block;
            font-size: 11px;
            color: #475569;
            font-weight: bold;
          }

          .summary-item strong {
            display: block;
            font-size: 25px;
            margin-top: 5px;
            color: #1e40af;
          }

          table {
            border-collapse: collapse;
            width: 100%;
          }

          th, td {
            padding: 11px;
            border: 1px solid #e2e8f0;
            text-align: left;
          }

          th {
            background: #eff6ff;
          }

          li {
            margin-bottom: 8px;
          }

          .meta p {
            margin: 6px 0;
          }

          .footer {
            text-align: center;
            color: #64748b;
            font-size: 12px;
            margin-top: 25px;
          }

          .print-button {
            display: block;
            margin: 0 auto 20px;
            padding: 12px 22px;
            background: #2563eb;
            color: white;
            border: none;
            border-radius: 7px;
            cursor: pointer;
            font-size: 14px;
          }

          @media print {
            body {
              background: white;
              padding: 0;
            }

            .print-button {
              display: none;
            }

            .report-card {
              box-shadow: none;
            }
          }

          @media (max-width: 600px) {
            .summary-grid {
              grid-template-columns: 1fr;
            }

            body {
              padding: 15px;
            }
          }
        </style>
      </head>

      <body>
        <main class="report">
          <button class="print-button" onclick="window.print()">
            Print / Save as PDF
          </button>

          <header>
            <h1>VivaMind AI</h1>
            <p>Project Viva Performance Report</p>
            <p>Generated: ${escapeHtml(generatedAt)}</p>
          </header>

          <section class="report-card meta">
            <h2>Session Details</h2>
            ${studentName ? `<p><strong>Student:</strong> ${escapeHtml(studentName)}</p>` : ''}
            ${projectName ? `<p><strong>Project:</strong> ${escapeHtml(projectName)}</p>` : ''}
            ${projectId ? `<p><strong>Project ID:</strong> ${escapeHtml(projectId)}</p>` : ''}
            <p><strong>Session ID:</strong> ${escapeHtml(sessionId)}</p>
            ${score !== undefined && score !== null
              ? `<p><strong>Overall Score:</strong> ${escapeHtml(displayValue(score))}</p>`
              : ''}
          </section>

          <section class="report-card">
            <h2>Session Summary</h2>
            <div class="summary-grid">
              <div class="summary-item">
                <span>QUESTIONS ATTEMPTED</span>
                <strong>${escapeHtml(displayValue(attempted))}</strong>
              </div>

              <div class="summary-item">
                <span>QUESTIONS COMPLETED</span>
                <strong>${escapeHtml(displayValue(completed))}</strong>
              </div>

              <div class="summary-item">
                <span>TOPICS COVERED</span>
                <strong>${escapeHtml(topics.length)}</strong>
              </div>
            </div>
          </section>

          ${performanceHTML}

          ${createReportList(
            'What You Did Well',
            result?.what_you_did_well || result?.strengths
          )}

          ${createReportList(
            'Topics to Improve',
            result?.topics_to_improve || result?.improvement_areas
          )}

          ${createReportList(
            'Recommended Preparation',
            result?.recommended_preparation || result?.recommendations
          )}

          ${topicsHTML}

          <div class="footer">
            Generated by VivaMind AI · AI-powered Project Review & Viva Practice
          </div>
        </main>
      </body>
      </html>
    `

    reportWindow.document.open()
    reportWindow.document.write(reportHTML)
    reportWindow.document.close()
    reportWindow.focus()

    window.setTimeout(() => {
      if (!reportWindow.closed) {
        reportWindow.print()
      }
    }, 500)
  }

  return (
    <div className="page-stack">
      <PageTitle
        eyebrow="SESSION REVIEW"
        title="Viva completed"
        description="Here’s a summary from the answers you shared."
        action={
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="button button-primary"
              onClick={handleExportPDF}
            >
              <Download size={15} />
              Export PDF
            </button>

            <Link to="/dashboard">
              <Button variant="secondary" icon={ArrowLeft}>
                Dashboard
              </Button>
            </Link>
          </div>
        }
      />

      <div className="result-stats">
        <Panel>
          <span>QUESTIONS ATTEMPTED</span>
          <b>{attempted ?? '—'}</b>
        </Panel>

        <Panel>
          <span>QUESTIONS COMPLETED</span>
          <b>{completed ?? '—'}</b>
        </Panel>

        <Panel>
          <span>TOPICS COVERED</span>
          <b>{topics.length || '—'}</b>
        </Panel>
      </div>

      <div className="result-layout">
        <div className="result-main">
          <Panel className="performance-panel">
            <div className="panel-heading">
              <span className="review-icon">
                <Sparkles size={17} />
              </span>
              <h3>Performance overview</h3>
            </div>

            {categoryRows.length ? (
              <div className="category-list">
                {categoryRows.map(([name, value]) => (
                  <div className="category-row" key={name}>
                    <span>{String(name).replaceAll('_', ' ')}</span>
                    <b>{displayValue(value)}</b>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted-copy">
                Performance categories will appear when returned by your viva service.
              </p>
            )}
          </Panel>

          <div className="result-two-col">
            <ResultList
              title="What you did well"
              items={result?.what_you_did_well || result?.strengths}
              icon={Check}
            />

            <ResultList
              title="Topics to improve"
              items={result?.topics_to_improve || result?.improvement_areas}
              icon={CircleAlert}
            />
          </div>

          <ResultList
            title="Recommended preparation"
            items={result?.recommended_preparation || result?.recommendations}
            icon={Sparkles}
          />

          {topics.length > 0 && (
            <Panel>
              <div className="panel-heading">
                <span className="review-icon">
                  <ArrowRight size={17} />
                </span>
                <h3>Topics covered</h3>
              </div>

              <div className="tech-chips">
                {topics.map((topic, index) => (
                  <span
                    key={`${typeof topic === 'string' ? topic : topic.name || topic.topic}-${index}`}
                    className="tech-chip"
                  >
                    {typeof topic === 'string' ? topic : topic.name || topic.topic}
                  </span>
                ))}
              </div>
            </Panel>
          )}
        </div>

        <aside className="result-aside">
          <Panel className="result-cta">
            <span className="result-cta-mark">
              <RotateCcw size={20} />
            </span>

            <h3>Keep building your confidence.</h3>

            <p>
              Practice again with a new session configuration, or revisit your project review.
            </p>

            {projectId ? (
              <>
                <Link
                  to={`/viva/${projectId}/setup`}
                  className="button button-primary full-button"
                >
                  Practice again <ArrowRight size={15} />
                </Link>

                <Link to={`/review/${projectId}`} className="text-link">
                  Back to project review <ArrowLeft size={15} />
                </Link>
              </>
            ) : (
              <p className="muted-copy">
                Your viva result was saved. Open the project from activity to practice again.
              </p>
            )}
          </Panel>
        </aside>
      </div>
    </div>
  )
}
