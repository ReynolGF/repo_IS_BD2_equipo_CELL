import { CheckCircle2, Loader2, RotateCcw, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '#/shared/components/Button'
import { Modal } from '#/shared/components/Modal'
import { useToastStore } from '#/shared/components/Toast'
import { getErrorMessage } from '#/shared/errors/app-error'
import type { Plan } from '../../domain/entities/plan'
import { useReviewPlan } from '../hooks/use-review-plan'
import { PlanStatusBadge } from './PlanStatusBadge'
import styles from '../../styles/planes.module.css'

interface ReviewPlanModalProps {
  open: boolean
  plan: Plan | null
  onClose: () => void
}

export function ReviewPlanModal({ open, plan, onClose }: ReviewPlanModalProps) {
  const mutation = useReviewPlan()
  const pushToast = useToastStore((state) => state.push)
  const [decision, setDecision] = useState<'aprobar' | 'rechazar'>('aprobar')
  const [observations, setObservations] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setDecision('aprobar')
    setObservations('')
    setError(null)
    mutation.reset()
  }, [open, plan?.id])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!plan) return
    setError(null)
    try {
      await mutation.mutateAsync({ planId: plan.id, decision, observations })
      pushToast({
        tone: 'success',
        title: decision === 'aprobar' ? 'Plan aprobado' : 'Ajustes solicitados',
        description:
          decision === 'aprobar'
            ? `${plan.code} quedó listo para asignación.`
            : `${plan.code} volvió al técnico con tus observaciones.`,
      })
      onClose()
    } catch (caught) {
      setError(getErrorMessage(caught))
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Revisar plan"
      description="Decide si el plan puede continuar o si requiere una nueva propuesta."
      footer={
        <>
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={mutation.isPending}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="review-plan-form"
            variant={decision === 'aprobar' ? 'success' : 'danger'}
            disabled={mutation.isPending}
            icon={
              mutation.isPending ? (
                <Loader2 size={16} className="spin" aria-hidden="true" />
              ) : decision === 'aprobar' ? (
                <CheckCircle2 size={16} aria-hidden="true" />
              ) : (
                <RotateCcw size={16} aria-hidden="true" />
              )
            }
          >
            {mutation.isPending
              ? 'Guardando…'
              : decision === 'aprobar'
                ? 'Aprobar plan'
                : 'Pedir nuevo plan'}
          </Button>
        </>
      }
    >
      {plan ? (
        <form
          id="review-plan-form"
          className={styles.modalForm}
          onSubmit={handleSubmit}
        >
          <div className={styles.reviewSummary}>
            <div>
              <span className={styles.reviewCode}>{plan.code}</span>
              <h3>{plan.lineName}</h3>
              <p>
                {plan.tasks.length} tareas · {plan.parameters.systemCoverage}%
                cobertura · {plan.createdByName}
              </p>
            </div>
            <PlanStatusBadge status={plan.status} />
          </div>

          <fieldset className={styles.decisionGroup}>
            <legend className="label">Decisión</legend>
            <div className={styles.decisionOptions}>
              <button
                type="button"
                className={[
                  styles.decisionOption,
                  decision === 'aprobar' ? styles.decisionApprove : undefined,
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => setDecision('aprobar')}
                aria-pressed={decision === 'aprobar'}
              >
                <CheckCircle2 size={17} aria-hidden="true" />
                <span>
                  <strong>Aprobar</strong>
                  <small>El plan puede asignarse y ejecutarse.</small>
                </span>
              </button>
              <button
                type="button"
                className={[
                  styles.decisionOption,
                  decision === 'rechazar' ? styles.decisionReject : undefined,
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => setDecision('rechazar')}
                aria-pressed={decision === 'rechazar'}
              >
                <XCircle size={17} aria-hidden="true" />
                <span>
                  <strong>Pedir ajustes</strong>
                  <small>El técnico recibirá tus observaciones.</small>
                </span>
              </button>
            </div>
          </fieldset>

          <div className="field">
            <label className="label" htmlFor="review-observations">
              Observaciones{' '}
              {decision === 'rechazar' ? (
                <span className="required">*</span>
              ) : null}
            </label>
            <textarea
              id="review-observations"
              className="textarea"
              value={observations}
              onChange={(event) => setObservations(event.target.value)}
              placeholder={
                decision === 'aprobar'
                  ? 'Observaciones opcionales para el expediente del plan…'
                  : 'Explica qué cobertura, proporción o criterio debe ajustarse…'
              }
            />
            <span className="hint">
              Se guardan con fecha y revisor. La regla exacta de aprobación
              múltiple está pendiente.
            </span>
          </div>

          {error ? (
            <p className="errorText" role="alert">
              {error}
            </p>
          ) : null}
        </form>
      ) : null}
    </Modal>
  )
}
