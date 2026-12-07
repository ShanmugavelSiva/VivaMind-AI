import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FileText,
  MessageSquareText,
  Upload,
} from 'lucide-react'
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom'

import {
  Badge,
  Button,
  ErrorState,
  LoadingState,
  PageTitle,
  Panel,
} from '../components/ui'

import {
  ImprovementCard,
  ObjectivesList,
  ProblemStatementCard,
  ProjectSummaryCard,
  StrengthsCard,
  TechStackCard,
  TechnicalGapsCard,
  WeaknessesCard,
} from '../components/ReviewSections'

import { getErrorMessage } from '../services/api'


export default function ProjectReview() {
  const { projectId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()

  const [project, setProject] = useState(
    location.state?.project || null
  )

  const [loading, setLoading] = useState(
    !location.state?.project
  )

  const [error, setError] = useState('')


  // ==================================================
  // Restore current project from session storage
  // ==================================================

  useEffect(() => {
    if (project) {
      setLoading(false)

      try {
        sessionStorage.setItem(
          `vivamind-project-${projectId}`,
          JSON.stringify(project)
        )
      } catch (storageError) {
        console.warn(
          'Unable to save project to session storage.',
          storageError
        )
      }

      return
    }

    try {
      const savedProject = sessionStorage.getItem(
        `vivamind-project-${projectId}`
      )

      if (savedProject) {
        setProject(JSON.parse(savedProject))
        setLoading(false)
        return
      }

      setError(
        'This project review is not available in the current session.'
      )
    } catch (storageError) {
      setError(
        getErrorMessage(
          storageError,
          'Unable to restore this project review.'
        )
      )
    } finally {
      setLoading(false)
    }
  }, [projectId, project])


  // ==================================================
  // Loading
  // ==================================================

  if (loading) {
    return (
      <LoadingState label="Loading project review..." />
    )
  }


  // ==================================================
  // Error
  // ==================================================

  if (error) {
    return (
      <div className="page-stack">

        <ErrorState
          message={error}
          onRetry={() => window.location.reload()}
        />

        <Link
          to="/dashboard"
          className="text-link"
        >
          <ArrowLeft size={15} />
          Back to dashboard
        </Link>

      </div>
    )
  }


  // ==================================================
  // Analysis data
  // ==================================================

  const analysis = project?.analysis || {}

  const isSoftwareProject =
    analysis.isSoftwareProject !== false

  const documentType =
    analysis.documentType || 'Unknown document'

  const documentReason =
    analysis.documentReason || ''


  // ==================================================
  // Viva button
  // ==================================================

  const startViva = isSoftwareProject ? (
    <Link
      to={`/viva/${projectId}/setup`}
      state={{ project }}
    >
      <Button icon={MessageSquareText}>
        Start viva
      </Button>
    </Link>
  ) : null


  // ==================================================
  // Count returned sections
  // ==================================================

  const returnedSections = [
    Boolean(analysis.summary),
    Boolean(analysis.problemStatement),
    Array.isArray(analysis.objectives) &&
      analysis.objectives.length > 0,
    Array.isArray(analysis.technologies) &&
      analysis.technologies.length > 0,
    Array.isArray(analysis.strengths) &&
      analysis.strengths.length > 0,
    Array.isArray(analysis.weaknesses) &&
      analysis.weaknesses.length > 0,
    Array.isArray(analysis.missingAreas) &&
      analysis.missingAreas.length > 0,
    Array.isArray(analysis.improvements) &&
      analysis.improvements.length > 0,
  ].filter(Boolean).length


  // ==================================================
  // NON-SOFTWARE DOCUMENT VIEW
  // ==================================================

  if (!isSoftwareProject) {
    return (
      <div className="page-stack">

        <PageTitle
          eyebrow="DOCUMENT REVIEW"
          title={project?.title || 'Document review'}
          description={
            project?.filename ||
            'Uploaded document analysis'
          }
          action={
            <Link to="/upload">
              <Button icon={Upload}>
                Upload another document
              </Button>
            </Link>
          }
        />

        {/* Status */}

        <div className="review-status-row">

          <Badge tone="warning">
            <AlertTriangle size={13} />
            Not identified as a software project
          </Badge>

          <span>
            <FileText size={14} />
            {project?.filename || 'Uploaded document'}
          </span>

        </div>


        {/* Main warning panel */}

        <Panel className="document-warning-panel">

          <div className="document-warning-icon">
            <AlertTriangle size={22} />
          </div>

          <div className="document-warning-content">

            <h2>
              Project review is not applicable
            </h2>

            <p>
              VivaMind AI identified this document as:
            </p>

            <div className="document-type-label">
              {documentType}
            </div>

            {documentReason && (
              <p className="document-reason">
                {documentReason}
              </p>
            )}

            <p className="document-warning-note">
              Upload a software, IT, AI/ML, computer science,
              or engineering project report to receive project
              review and viva preparation.
            </p>

          </div>

        </Panel>


        {/* Safe summary */}

        {analysis.summary && (
          <ProjectSummaryCard
            text={analysis.summary}
          />
        )}


        {/* Document insights */}

        <div className="review-layout">

          <div className="review-content">

            {/* Strengths only if the AI explicitly returned them */}

            {Array.isArray(analysis.strengths) &&
              analysis.strengths.length > 0 && (
                <StrengthsCard
                  items={analysis.strengths}
                />
              )}


            {Array.isArray(analysis.weaknesses) &&
              analysis.weaknesses.length > 0 && (
                <WeaknessesCard
                  items={analysis.weaknesses}
                />
              )}


            {Array.isArray(analysis.missingAreas) &&
              analysis.missingAreas.length > 0 && (
                <TechnicalGapsCard
                  items={analysis.missingAreas}
                />
              )}


            {Array.isArray(analysis.improvements) &&
              analysis.improvements.length > 0 && (
                <ImprovementCard
                  items={analysis.improvements}
                />
              )}

          </div>


          <aside className="insights-column">

            <Panel className="insights-panel">

              <div className="insights-title">

                <span>
                  <BarChart3 size={17} />
                </span>

                <div>
                  <b>Document insights</b>
                  <small>
                    Classification result
                  </small>
                </div>

              </div>


              <div className="insight-row">
                <span>Document type</span>
                <b>{documentType}</b>
              </div>


              <div className="insight-row">
                <span>Project eligible</span>
                <b>Not currently</b>
              </div>


              <div className="insight-row">
                <span>Technologies</span>
                <b>
                  {Array.isArray(analysis.technologies)
                    ? analysis.technologies.length
                    : 0}
                </b>
              </div>


              <div className="insight-row">
                <span>Project sections</span>
                <b>{returnedSections} / 8</b>
              </div>


              <div className="insights-divider" />


              <p>
                For the full project-review and viva workflow,
                upload a genuine software or engineering project report.
              </p>


              <Link
                to="/upload"
                className="text-link"
              >
                Upload project report
                <ArrowRight size={15} />
              </Link>

            </Panel>

          </aside>

        </div>

      </div>
    )
  }


  // ==================================================
  // SOFTWARE PROJECT VIEW
  // ==================================================

  return (
    <div className="page-stack">

      {/* ==================================================
          HEADER
      ================================================== */}

      <PageTitle
        eyebrow="PROJECT REVIEW"
        title={project?.title || 'Project review'}
        description={
          project?.filename ||
          'AI analysis results for your project.'
        }
        action={startViva}
      />


      {/* ==================================================
          STATUS
      ================================================== */}

      <div className="review-status-row">

        <Badge tone="success">
          <CheckCircle2 size={13} />
          Software project detected
        </Badge>

        <span>
          <FileText size={14} />
          {project?.filename || 'Project report'}
        </span>

      </div>


      {/* ==================================================
          REVIEW LAYOUT
      ================================================== */}

      <div className="review-layout">

        <div className="review-content">

          {/* Summary */}

          <ProjectSummaryCard
            text={
              analysis.summary ||
              'No project summary was returned.'
            }
          />


          {/* Problem Statement */}

          <ProblemStatementCard
            text={
              analysis.problemStatement ||
              'No problem statement was identified.'
            }
          />


          {/* Objectives */}

          <ObjectivesList
            items={
              Array.isArray(analysis.objectives)
                ? analysis.objectives
                : []
            }
          />


          {/* Technologies */}

          <TechStackCard
            items={
              Array.isArray(analysis.technologies)
                ? analysis.technologies
                : []
            }
          />


          {/* Architecture / Methodology */}

          {analysis.architectureMethodology && (
            <Panel className="architecture-panel">

              <div className="section-heading">
                <FileText size={17} />
                <h3>
                  System Architecture / Methodology
                </h3>
              </div>

              <div className="architecture-flow">

                <div className="architecture-node">
                  <span className="architecture-number">01</span>
                  <b>Sensors</b>
                  <small>
                    Temperature, strain & deflection
                  </small>
                </div>

                <div className="architecture-arrow">
                  ↓
                </div>

                <div className="architecture-node">
                  <span className="architecture-number">02</span>
                  <b>ESP32</b>
                  <small>
                    Collects sensor measurements
                  </small>
                </div>

                <div className="architecture-arrow">
                  ↓
                </div>

                <div className="architecture-node">
                  <span className="architecture-number">03</span>
                  <b>Wi-Fi</b>
                  <small>
                    Transmits data in real time
                  </small>
                </div>

                <div className="architecture-arrow">
                  ↓
                </div>

                <div className="architecture-node">
                  <span className="architecture-number">04</span>
                  <b>Firebase / Backend</b>
                  <small>
                    Stores and serves telemetry
                  </small>
                </div>

                <div className="architecture-arrow">
                  ↓
                </div>

                <div className="architecture-node">
                  <span className="architecture-number">05</span>
                  <b>React Dashboard</b>
                  <small>
                    Displays live structural data
                  </small>
                </div>

                <div className="architecture-arrow">
                  ↓
                </div>

                <div className="architecture-node architecture-final">
                  <span className="architecture-number">06</span>
                  <b>Charts + 3D Digital Twin</b>
                  <small>
                    Visualization using Chart.js,
                    Recharts & Three.js
                  </small>
                </div>

              </div>

              <div className="architecture-description">
                {analysis.architectureMethodology}
              </div>

            </Panel>
          )}


          {/* Strengths + Weaknesses */}

          <div className="review-two-col">

            <StrengthsCard
              items={
                Array.isArray(analysis.strengths)
                  ? analysis.strengths
                  : []
              }
            />

            <WeaknessesCard
              items={
                Array.isArray(analysis.weaknesses)
                  ? analysis.weaknesses
                  : []
              }
            />

          </div>


          {/* Technical Gaps */}

          <TechnicalGapsCard
            items={
              Array.isArray(analysis.missingAreas)
                ? analysis.missingAreas
                : []
            }
          />


          {/* Improvements */}

          <ImprovementCard
            items={
              Array.isArray(analysis.improvements)
                ? analysis.improvements
                : []
            }
          />

        </div>


        {/* ==================================================
            INSIGHTS SIDEBAR
        ================================================== */}

        <aside className="insights-column">

          <Panel className="insights-panel">

            <div className="insights-title">

              <span>
                <BarChart3 size={17} />
              </span>

              <div>
                <b>Project insights</b>
                <small>
                  From your AI analysis
                </small>
              </div>

            </div>


            <div className="insight-row">

              <span>
                Document pages
              </span>

              <b>
                {analysis.pageCount ?? '—'}
              </b>

            </div>


            <div className="insight-row">

              <span>
                Document type
              </span>

              <b>
                {documentType}
              </b>

            </div>


            <div className="insight-row">

              <span>
                Analysis status
              </span>

              <b className="insight-ready">
                Complete
              </b>

            </div>


            <div className="insight-row">

              <span>
                Technologies
              </span>

              <b>
                {Array.isArray(analysis.technologies)
                  ? analysis.technologies.length
                  : 0}
              </b>

            </div>


            <div className="insight-row">

              <span>
                Sections returned
              </span>

              <b>
                {returnedSections} / 8
              </b>

            </div>


            <div className="insights-divider" />


            <p>
              Build confidence by practicing the
              architecture, technologies, decisions,
              and trade-offs behind your project.
            </p>


            <Link
              to={`/viva/${projectId}/setup`}
              state={{ project }}
              className="text-link"
            >
              Prepare for viva
              <ArrowRight size={15} />
            </Link>

          </Panel>

        </aside>

      </div>

    </div>
  )
}