import { useState } from 'react'
import {
  FileUp,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import {
  Button,
  PageTitle,
} from '../components/ui'

import FileUploader from '../components/FileUploader'

import {
  uploadProject,
} from '../services/projectService'

import {
  getErrorMessage,
} from '../services/api'


const MAX_FILE_SIZE = 10 * 1024 * 1024

const ALLOWED_EXTENSIONS = [
  '.pdf',
  '.pptx',
]


export default function UploadProject() {

  const navigate = useNavigate()

  const [file, setFile] = useState(null)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)


  const chooseFile = (selectedFile) => {

    setError('')

    if (!selectedFile) {
      return
    }


    const fileName =
      selectedFile.name.toLowerCase()

    const hasValidExtension =
      ALLOWED_EXTENSIONS.some(
        (extension) =>
          fileName.endsWith(extension)
      )


    if (!hasValidExtension) {

      setFile(null)

      setError(
        'Please choose a PDF or PPTX file.'
      )

      return
    }


    if (selectedFile.size > MAX_FILE_SIZE) {

      setFile(null)

      setError(
        'This file is larger than 10 MB. Please choose a smaller file.'
      )

      return
    }


    setFile(selectedFile)
  }


  const removeFile = () => {

    if (uploading) {
      return
    }

    setFile(null)
    setError('')
  }


  const handleSubmit = async () => {

    if (!file || uploading) {
      return
    }

    setUploading(true)
    setError('')


    try {

      const project =
        await uploadProject(file)


      if (!project?.id) {

        throw new Error(
          'The analysis response did not include a project reference.'
        )
      }


      navigate(
        `/review/${project.id}`,
        {
          state: {
            project,
          },
        }
      )

    } catch (requestError) {

      setError(
        getErrorMessage(
          requestError,
          'Unable to analyze the document. Please try again.'
        )
      )

    } finally {

      setUploading(false)
    }
  }


  return (
    <div className="page-stack narrow-page">

      <PageTitle
        eyebrow="PROJECT INTAKE"
        title="Upload your project"
        description="Upload your project report or presentation for AI-powered review and viva preparation."
      />


      <FileUploader
        file={file}
        error={error}
        onFileSelected={chooseFile}
        onRemove={removeFile}
      />


      <div className="upload-assurance">

        <ShieldCheck size={16} />

        <span>
          Supported formats: PDF and PPTX · Maximum size: 10 MB
        </span>

      </div>


      <div className="upload-actions">

        <Button
          variant="secondary"
          onClick={() =>
            navigate('/dashboard')
          }
          disabled={uploading}
          icon={RotateCcw}
        >
          Back to dashboard
        </Button>


        <Button
          onClick={handleSubmit}
          disabled={!file || uploading}
          icon={
            uploading
              ? undefined
              : FileUp
          }
        >

          {uploading ? (
            <>
              <span className="spinner-small" />
              Analyzing document...
            </>
          ) : (
            'Analyze document'
          )}

        </Button>

      </div>


      <div className="upload-note">

        <b>
          What happens next?
        </b>

        <p>
          VivaMind extracts the content from your
          PDF or presentation, sends the project
          context to the LLM, and generates a
          project review with viva preparation.
        </p>

      </div>

    </div>
  )
}