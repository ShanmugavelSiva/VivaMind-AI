import api from './api'


function cleanTitle(filename = '') {
  return (
    filename.replace(/\.[^/.]+$/, '') ||
    'Untitled Project'
  )
}


export function mapProjectAnalysis(payload = {}) {

  const rawAnalysis =
    payload.analysis || {}


  return {

    id:
      payload.project_id ||
      payload.id ||
      `local-${Date.now()}`,

    title:
      payload.title ||
      cleanTitle(payload.filename),

    filename:
      payload.filename || '',

    fileType:
      payload.file_type ||
      '',

    createdAt:
      payload.created_at ||
      payload.uploaded_at ||
      new Date().toISOString(),

    status:
      rawAnalysis.is_software_project === false
        ? 'not-a-project'
        : 'reviewed',


    analysis: {

      isSoftwareProject:
        rawAnalysis.is_software_project ?? true,

      documentType:
        rawAnalysis.document_type ||
        'Unknown',

      documentReason:
        rawAnalysis.document_reason ||
        '',

      summary:
        rawAnalysis.summary ||
        '',

      problemStatement:
        rawAnalysis.problem_statement ||
        '',

      objectives:
        Array.isArray(
          rawAnalysis.objectives
        )
          ? rawAnalysis.objectives
          : [],

      technologies:
        Array.isArray(
          rawAnalysis.technologies
        )
          ? rawAnalysis.technologies
          : [],

      architectureMethodology:
        rawAnalysis.architecture_methodology ||
        '',

      strengths:
        Array.isArray(
          rawAnalysis.strengths
        )
          ? rawAnalysis.strengths
          : [],

      weaknesses:
        Array.isArray(
          rawAnalysis.weaknesses
        )
          ? rawAnalysis.weaknesses
          : [],

      missingAreas:
        Array.isArray(
          rawAnalysis.missing_technical_areas
        )
          ? rawAnalysis.missing_technical_areas
          : [],

      improvements:
        Array.isArray(
          rawAnalysis.improvement_suggestions
        )
          ? rawAnalysis.improvement_suggestions
          : [],

      basicVivaQuestions:
        Array.isArray(
          rawAnalysis.basic_viva_questions
        )
          ? rawAnalysis.basic_viva_questions
          : [],

      technicalVivaQuestions:
        Array.isArray(
          rawAnalysis.technical_viva_questions
        )
          ? rawAnalysis.technical_viva_questions
          : [],

      advancedVivaQuestions:
        Array.isArray(
          rawAnalysis.advanced_viva_questions
        )
          ? rawAnalysis.advanced_viva_questions
          : [],
    },
  }
}


// ==================================================
// Upload Project / Presentation
// ==================================================

export async function uploadProject(file) {

  if (!file) {
    throw new Error(
      'Please select a PDF or PPTX file.'
    )
  }


  const fileName =
    file.name.toLowerCase()


  const isSupported =
    fileName.endsWith('.pdf') ||
    fileName.endsWith('.pptx')


  if (!isSupported) {
    throw new Error(
      'Only PDF and PPTX files are supported.'
    )
  }


  const formData =
    new FormData()

  formData.append(
    'file',
    file
  )


  const { data } =
    await api.post(
      '/analyze-project',
      formData,
      {
        timeout: 180000,
      }
    )


  return mapProjectAnalysis(data)
}


// ==================================================
// Get Project
// ==================================================

export async function getProject(
  projectId
) {

  const { data } =
    await api.get(
      `/projects/${projectId}`
    )

  return mapProjectAnalysis(data)
}


// ==================================================
// Get Project Review
// ==================================================

export async function getProjectReview(
  projectId
) {

  const { data } =
    await api.get(
      `/projects/${projectId}/review`
    )

  return mapProjectAnalysis(data)
}


// ==================================================
// Get All Projects
// ==================================================

export async function getProjects() {

  const { data } =
    await api.get(
      '/projects'
    )


  const projects =
    Array.isArray(data)
      ? data
      : data.projects ||
        data.items ||
        []


  if (!Array.isArray(projects)) {

    throw new Error(
      'The projects service returned an unexpected response.'
    )
  }


  return projects.map(
    mapProjectAnalysis
  )
}