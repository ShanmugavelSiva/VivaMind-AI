import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  FileCheck2,
  FileText,
  FileUp,
  Presentation,
  X,
} from 'lucide-react'

import { ErrorState } from './ui'


function formatSize(size) {
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(0)} KB`
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}


function isSupportedFile(file) {
  if (!file) return false

  const name = file.name.toLowerCase()

  return (
    name.endsWith('.pdf') ||
    name.endsWith('.pptx')
  )
}


function getFileType(file) {
  if (!file) return 'Document'

  const name = file.name.toLowerCase()

  if (name.endsWith('.pptx')) {
    return 'PPTX presentation'
  }

  return 'PDF document'
}


function FileTypeIcon({ file }) {
  if (
    file?.name?.toLowerCase().endsWith('.pptx')
  ) {
    return <Presentation size={23} />
  }

  return <FileText size={23} />
}


export default function FileUploader({
  file,
  error,
  onFileSelected,
  onRemove,
}) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)


  const openPicker = () => {
    inputRef.current?.click()
  }


  const handleSelectedFile = (selectedFile) => {
    if (!selectedFile) return

    if (!isSupportedFile(selectedFile)) {
      onFileSelected(null)
      return
    }

    onFileSelected(selectedFile)
  }


  const dropFile = (event) => {
    event.preventDefault()
    setDragging(false)

    const droppedFile =
      event.dataTransfer.files?.[0]

    handleSelectedFile(droppedFile)
  }


  const handleDragOver = (event) => {
    event.preventDefault()
    setDragging(true)
  }


  const handleDragLeave = (event) => {
    event.preventDefault()
    setDragging(false)
  }


  const handleKeyDown = (event) => {
    if (
      !file &&
      (event.key === 'Enter' ||
        event.key === ' ')
    ) {
      event.preventDefault()
      openPicker()
    }
  }


  return (
    <>
      <div
        className={[
          'dropzone',
          dragging ? 'dropzone-active' : '',
          file ? 'dropzone-has-file' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        role="button"
        tabIndex={0}
        onClick={() => !file && openPicker()}
        onKeyDown={handleKeyDown}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={dropFile}
      >

        <input
          ref={inputRef}
          type="file"
          accept="
            application/pdf,
            .pdf,
            application/vnd.openxmlformats-officedocument.presentationml.presentation,
            .pptx
          "
          className="sr-only"
          onChange={(event) => {
            handleSelectedFile(
              event.target.files?.[0]
            )

            event.target.value = ''
          }}
          aria-label="Choose a PDF or PPTX project document"
        />


        <AnimatePresence mode="wait">

          {file ? (

            <motion.div
              className="selected-file"
              key="file"
              initial={{
                opacity: 0,
                y: 8,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              exit={{
                opacity: 0,
              }}
            >

              <span className="file-type-icon">
                <FileTypeIcon file={file} />
              </span>


              <span className="file-copy">

                <b>
                  {file.name}
                </b>

                <small>
                  {getFileType(file)}
                  {' · '}
                  {formatSize(file.size)}
                </small>

              </span>


              <span className="file-ready">
                <FileCheck2 size={18} />
              </span>


              <button
                type="button"
                className="remove-file"
                onClick={(event) => {
                  event.stopPropagation()
                  onRemove()
                }}
                aria-label="Remove selected file"
              >
                <X size={17} />
              </button>

            </motion.div>

          ) : (

            <motion.div
              className="dropzone-prompt"
              key="prompt"
              initial={{
                opacity: 0,
              }}
              animate={{
                opacity: 1,
              }}
            >

              <span className="upload-icon">
                <FileUp size={23} />
              </span>


              <b>
                Drop your project here
              </b>


              <span>
                or{' '}
                <span className="browse-button">
                  browse files
                </span>
              </span>


              <small>
                PDF or PPTX · Maximum file size 10 MB
              </small>

            </motion.div>

          )}

        </AnimatePresence>

      </div>


      {error && (
        <ErrorState message={error} />
      )}
    </>
  )
}