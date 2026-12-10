
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Flag, Mic, SkipForward, Square } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Button, ErrorState, LoadingState, PageTitle } from '../components/ui'
import {
  FeedbackCard,
  VivaProgress,
  VivaQuestionCard,
} from '../components/VivaParts'
import {
  finishVivaSession,
  getCurrentQuestion,
  skipVivaQuestion,
  submitAnswer,
} from '../services/vivaService'
import { getErrorMessage } from '../services/api'

export default function VivaSimulator() {
  const { sessionId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()

  const [questionData, setQuestionData] = useState(null)
  const [evaluation, setEvaluation] = useState(null)
  const [answer, setAnswer] = useState('')
  const [questionNumber, setQuestionNumber] = useState(1)
  const [processing, setProcessing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isListening, setIsListening] = useState(false)
  const [speechError, setSpeechError] = useState('')
  const recognitionRef = useRef(null)

  const stopRecording = () => {
    recognitionRef.current?.stop()
  }

  const startRecording = () => {
    const SpeechRecognition =
      typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition)

    if (!SpeechRecognition) {
      setSpeechError('Voice input is not supported in this browser. You can type your answer instead.')
      return
    }

    setSpeechError('')
    try {
      const recognition = new SpeechRecognition()
      const startingAnswer = answer.trim()
        ? `${answer.trim()} `
        : ''
      recognition.lang = navigator.language || 'en-US'
      recognition.continuous = true
      recognition.interimResults = true
      recognition.onstart = () => setIsListening(true)
      recognition.onresult = (event) => {
        let finalTranscript = ''
        let interimTranscript = ''

        for (let index = 0; index < event.results.length; index += 1) {
          const result = event.results[index]
          if (result.isFinal) {
            finalTranscript += result[0].transcript
          } else {
            interimTranscript += result[0].transcript
          }
        }

        setAnswer(`${startingAnswer}${finalTranscript}${interimTranscript}`)
      }
      recognition.onerror = (event) => {
        const messages = {
          'not-allowed': 'Microphone access was denied. Allow microphone access in your browser settings and try again.',
          'service-not-allowed': 'Microphone access is blocked. Allow it in your browser settings and try again.',
          'audio-capture': 'No microphone was found. Connect a microphone or type your answer instead.',
          'no-speech': 'No speech was detected. Try again or type your answer.',
        }
        setSpeechError(messages[event.error] || 'Voice input stopped unexpectedly. You can try again or type your answer.')
        setIsListening(false)
      }
      recognition.onend = () => {
        setIsListening(false)
        if (recognitionRef.current === recognition) {
          recognitionRef.current = null
        }
      }

      recognitionRef.current = recognition
      recognition.start()
    } catch {
      recognitionRef.current = null
      setIsListening(false)
      setSpeechError('Unable to start voice input. Check your microphone permissions and try again.')
    }
  }

  useEffect(() => () => {
    const recognition = recognitionRef.current
    if (recognition) {
      recognition.onstart = null
      recognition.onresult = null
      recognition.onerror = null
      recognition.onend = null
      recognition.abort()
      recognitionRef.current = null
    }
  }, [])

  // Always fetch the latest question from the backend.
  useEffect(() => {
    let active = true

    setLoading(true)
    setError('')
    setQuestionData(null)
    setEvaluation(null)
    setAnswer('')
    setQuestionNumber(1)

    getCurrentQuestion(sessionId)
      .then((data) => {
        if (!active) return

        setQuestionData(data)

        if (data.is_complete) {
          setEvaluation(data)
        } else {
          setEvaluation(data.feedback ? data : null)
        }

        const number = Number(
          data.question_number || data.current_question_number
        )

        setQuestionNumber(number > 0 ? number : 1)
      })
      .catch((requestError) => {
        if (active) {
          setError(
            getErrorMessage(
              requestError,
              'Unable to load your viva question.'
            )
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [sessionId])

  const question =
    questionData?.question ||
    questionData?.current_question ||
    ''

  const feedback = evaluation?.feedback

  const total =
    questionData?.total_questions ||
    evaluation?.total_questions ||
    location.state?.total

  const topic = questionData?.topic || questionData?.category
  const difficulty = questionData?.difficulty

  const isComplete = Boolean(
    evaluation?.is_complete || questionData?.is_complete
  )

  // Finish the session and open the result page.
  const endSession = async () => {
    if (processing) return

    stopRecording()
    setProcessing(true)
    setError('')

    try {
      await finishVivaSession(sessionId)
      navigate(`/viva/${sessionId}/result`)
    } catch (requestError) {
      setError(
        getErrorMessage(
          requestError,
          'Unable to generate your viva result. Please try again.'
        )
      )
    } finally {
      setProcessing(false)
    }
  }

  // Submit an answer or skip the current question.
  const send = async (kind) => {
    if (processing) return

    if (kind === 'submit' && !answer.trim()) return

    stopRecording()
    setProcessing(true)
    setError('')

    try {
      const next =
        kind === 'skip'
          ? await skipVivaQuestion(sessionId)
          : await submitAnswer(sessionId, answer.trim())

      const returnedNumber = Number(
        next.question_number || next.current_question_number
      )

      if (returnedNumber > 0) {
        setQuestionNumber(returnedNumber)
      }

      if (kind === 'skip') {
        setAnswer('')

        if (next.is_complete) {
          setEvaluation(next)
          return
        }

        const nextQuestion =
          next.next_question || next.question

        if (
          typeof nextQuestion === 'string' &&
          nextQuestion.trim()
        ) {
          setQuestionData((previous) => ({
            ...previous,
            question: nextQuestion,
            current_question: nextQuestion,
            question_number: returnedNumber || questionNumber + 1,
            total_questions: next.total_questions || total,
            topic: next.topic || previous?.topic,
            difficulty: next.difficulty || previous?.difficulty,
            is_complete: false,
          }))

          setEvaluation(null)
        } else {
          const current = await getCurrentQuestion(sessionId)

          setQuestionData(current)
          setEvaluation(current.is_complete ? current : null)

          const currentNumber = Number(
            current.question_number ||
            current.current_question_number
          )

          if (currentNumber > 0) {
            setQuestionNumber(currentNumber)
          }
        }
      } else {
        // The backend has already evaluated and saved the answer.
        setEvaluation(next)
        setAnswer('')
      }
    } catch (requestError) {
      setError(
        getErrorMessage(
          requestError,
          'Unable to submit your answer.'
        )
      )
    } finally {
      setProcessing(false)
    }
  }

  // Display the next question returned by the backend.
  const continueSession = async () => {
    if (isComplete) {
      return endSession()
    }

    if (processing) return

    setProcessing(true)
    setError('')

    try {
      const nextQuestion = evaluation?.next_question

      if (
        typeof nextQuestion === 'string' &&
        nextQuestion.trim()
      ) {
        const nextNumber = Number(
          evaluation?.question_number ||
          evaluation?.current_question_number
        )

        setQuestionData((previous) => ({
          ...previous,
          question: nextQuestion,
          current_question: nextQuestion,
          question_number:
            nextNumber > 0 ? nextNumber : questionNumber + 1,
          total_questions:
            evaluation?.total_questions || total,
          topic: evaluation?.topic || previous?.topic,
          difficulty:
            evaluation?.difficulty || previous?.difficulty,
          is_complete: false,
        }))

        if (nextNumber > 0) {
          setQuestionNumber(nextNumber)
        } else {
          setQuestionNumber((previous) => previous + 1)
        }
      } else {
        // Fallback: fetch the current question directly.
        const current = await getCurrentQuestion(sessionId)

        setQuestionData(current)

        if (current.is_complete) {
          setEvaluation(current)
          return
        }

        setEvaluation(current.feedback ? current : null)

        const currentNumber = Number(
          current.question_number ||
          current.current_question_number
        )

        if (currentNumber > 0) {
          setQuestionNumber(currentNumber)
        }
      }

      setEvaluation(null)
      setAnswer('')
    } catch (requestError) {
      setError(
        getErrorMessage(
          requestError,
          'Unable to load the next question.'
        )
      )
    } finally {
      setProcessing(false)
    }
  }

  if (loading) {
    return <LoadingState label="Getting your viva question" />
  }

  return (
    <div className="page-stack viva-page">
      <div className="viva-topline">
        <Link to="/dashboard" className="back-link">
          <ArrowLeft size={15} />
          Exit to dashboard
        </Link>

        <span className="live-session">
          <i />
          LIVE SESSION
        </span>
      </div>

      <PageTitle
        eyebrow={
          location.state?.project?.title ||
          'VIVAMIND AI · VIVA ROOM'
        }
        title="Viva practice"
        description="Take your time. Focus on explaining your reasoning."
      />

      <VivaProgress
        current={questionNumber}
        total={total}
      />

      {error && <ErrorState message={error} />}

      {!isComplete && (
        <VivaQuestionCard
          question={question}
          topic={topic}
          difficulty={difficulty}
        />
      )}

      {feedback ? (
        <>
          <FeedbackCard feedback={feedback} />

          <Button
            className="full-button"
            disabled={processing}
            onClick={continueSession}
            icon={ArrowRight}
          >
            {processing
              ? 'Loading...'
              : isComplete
                ? 'View session result'
                : 'Next question'}
          </Button>
        </>
      ) : isComplete ? (
        <Button
          className="full-button"
          disabled={processing}
          onClick={endSession}
          icon={ArrowRight}
        >
          {processing
            ? 'Generating viva result...'
            : 'View session result'}
        </Button>
      ) : (
        <section className="answer-panel">
          <label htmlFor="answer-input">
            Your answer
          </label>

          <textarea
            id="answer-input"
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            placeholder="Type your answer here..."
            rows={7}
            disabled={processing}
          />

          <div className="answer-recording">
            <div className="recording-actions">
              <Button
                type="button"
                variant="secondary"
                disabled={processing || isListening}
                onClick={startRecording}
                icon={Mic}
              >
                Start recording
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={!isListening}
                onClick={stopRecording}
                icon={Square}
              >
                Stop recording
              </Button>
            </div>
            <span className={isListening ? 'recording-status is-listening' : 'recording-status'} role="status" aria-live="polite">
              {isListening ? <><i /> Listening… Speak your answer.</> : 'Your answer can be edited before submitting.'}
            </span>
            {speechError && <span className="recording-error" role="alert">{speechError}</span>}
          </div>

          <div className="answer-footer">
            <span>
              {answer.trim().length
                ? `${answer.trim().split(/\s+/).length} words`
                : 'Your response is sent to the viva service for feedback.'}
            </span>

            <div>
              <Button
                variant="secondary"
                disabled={processing}
                onClick={() => send('skip')}
                icon={SkipForward}
              >
                Skip
              </Button>

              <Button
                disabled={!answer.trim() || processing}
                onClick={() => send('submit')}
              >
                {processing ? (
                  <>
                    <span className="spinner-small" />
                    Evaluating...
                  </>
                ) : (
                  'Submit answer'
                )}
              </Button>
            </div>
          </div>
        </section>
      )}

      <button
        className="end-viva"
        onClick={endSession}
        disabled={processing}
      >
        <Flag size={15} />
        {processing
          ? 'Finishing session...'
          : 'End viva session'}
      </button>
    </div>
  )
}
