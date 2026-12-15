import { Loader2, Sparkles, WandSparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useAuthorization } from '#/features/auth'
import { useLines } from '#/features/lines/presentation/hooks/useLines'
import { Button } from '#/shared/components/Button'
import { Modal } from '#/shared/components/Modal'
import { Note } from '#/shared/components/Note'
import { useToastStore } from '#/app/ToastStore'
import { getErrorMessage } from '#/shared/utils/getErrorMessage'
import type { Plan } from '../../domain/entities/plan'
import { useGeneratePlan } from '../hooks/useGeneratePlan'
import styles from '../styles/planes.module.css'

interface GeneratePlanModalProps {
  open: boolean
  onClose: () => void
  onCreated?: (plan: Plan) => void
}

const initialShares = { preventive: 50, corrective: 30, predictive: 20 }

export function GeneratePlanModal({
  open,
  onClose,
  onCreated,
}: GeneratePlanModalProps) {
  const { user } = useAuthorization()
  const linesQuery = useLines()
  const mutation = useGeneratePlan()
  const pushToast = useToastStore((state) => state.push)
  const [lineId, setLineId] = useState('')
  const [totalTasks, setTotalTasks] = useState(5)
  const [shares, setShares] = useState(initialShares)
  const [coverage, setCoverage] = useState(100)
  const [formError, setFormError] = useState<string | null>(null)

  const lines = (linesQuery.data ?? []).filter(
    (line) => !user || user.lineIds.includes(line.id),
  )
  const totalShare = shares.preventive + shares.corrective + shares.predictive

  useEffect(() => {
    if (!open) return
    setLineId(lines[0]?.id ?? '')
    setTotalTasks(5)
    setShares(initialShares)
    setCoverage(100)
    setFormError(null)
    mutation.reset()
    // La selección inicial sólo depende de la apertura y de las líneas disponibles.
  }, [open, linesQuery.isSuccess])

  const updateShare = (key: keyof typeof shares, value: number) => {
    setShares((current) => ({
      ...current,
      [key]: Math.max(0, Math.min(100, value)),
    }))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)
    if (!lineId) {
      setFormError('Selecciona una línea de producción autorizada.')
      return
    }
    if (totalShare !== 100) {
      setFormError(
        'Las proporciones deben sumar 100% antes de generar el plan.',
      )
      return
    }

    try {
      const plan = await mutation.mutateAsync({
        lineId,
        criticality: 'medium',
        preventivePercentage: shares.preventive,
        correctivePercentage: shares.corrective,
        predictivePercentage: shares.predictive,
        systemCoverage: coverage,
        totalTaskCount: totalTasks,
      })
      pushToast({
        tone: 'success',
        title: 'Plan generado',
        description: `${plan.code} quedó en revisión con ${plan.tasks.length} tareas propuestas.`,
      })
      onClose()
      onCreated?.(plan)
    } catch (error) {
      setFormError(getErrorMessage(error))
    }
  }

  const errorMessage =
    formError ?? (mutation.error ? getErrorMessage(mutation.error) : null)

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Generar plan automático"
      description="Define los criterios de generación. La propuesta definitiva la produce el servicio de negocio."
      wide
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
            form="generate-plan-form"
            disabled={mutation.isPending || linesQuery.isPending}
            icon={
              mutation.isPending ? (
                <Loader2 size={16} className="spin" aria-hidden="true" />
              ) : (
                <WandSparkles size={16} aria-hidden="true" />
              )
            }
          >
            {mutation.isPending ? 'Generando…' : 'Generar y enviar a revisión'}
          </Button>
        </>
      }
    >
      <form
        id="generate-plan-form"
        className={styles.modalForm}
        onSubmit={handleSubmit}
      >
        <div className="formGrid">
          <div className="field">
            <label className="label" htmlFor="generate-line">
              Línea autorizada <span className="required">*</span>
            </label>
            <select
              id="generate-line"
              className="select"
              value={lineId}
              onChange={(event) => setLineId(event.target.value)}
              required
            >
              <option value="">Selecciona una línea</option>
              {lines.map((line) => (
                <option key={line.id} value={line.id}>
                  {line.name} · {line.equipmentCount} equipos
                </option>
              ))}
            </select>
            <span className="hint">
              Sólo aparecen líneas autorizadas para tu perfil.
            </span>
          </div>

          <div className="field">
            <label className="label" htmlFor="generate-total">
              Cantidad de tareas <span className="required">*</span>
            </label>
            <input
              id="generate-total"
              className="input"
              type="number"
              min={3}
              max={12}
              step={1}
              value={totalTasks}
              onChange={(event) => setTotalTasks(Number(event.target.value))}
              required
            />
            <span className="hint">
              Entre 3 y 12 tareas. La disponibilidad puede limitar el total.
            </span>
          </div>

          <div className="field">
            <label className="label" htmlFor="generate-coverage">
              Cobertura de sistemas/equipos <span className="required">*</span>
            </label>
            <select
              id="generate-coverage"
              className="select"
              value={coverage}
              onChange={(event) => setCoverage(Number(event.target.value))}
            >
              <option value={50}>50% de la línea</option>
              <option value={67}>67% de la línea</option>
              <option value={100}>100% de la línea</option>
            </select>
          </div>

          <div className="field">
            <span className="label">Resumen de parámetros</span>
            <div className={styles.parameterPreview}>
              <span>{totalTasks} tareas</span>
              <span>{coverage}% cobertura</span>
              <span>{totalShare}% asignado</span>
            </div>
          </div>

          <fieldset className={styles.sharesField}>
            <legend className="label">Proporción por tipo de tarea</legend>
            <div className={styles.sharesGrid}>
              <div className="field">
                <label className="label" htmlFor="share-preventive">
                  Preventivo (%)
                </label>
                <input
                  id="share-preventive"
                  className="input"
                  type="number"
                  min={0}
                  max={100}
                  step={5}
                  value={shares.preventive}
                  onChange={(event) =>
                    updateShare('preventive', Number(event.target.value))
                  }
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="share-corrective">
                  Correctivo (%)
                </label>
                <input
                  id="share-corrective"
                  className="input"
                  type="number"
                  min={0}
                  max={100}
                  step={5}
                  value={shares.corrective}
                  onChange={(event) =>
                    updateShare('corrective', Number(event.target.value))
                  }
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="share-predictive">
                  Predictivo (%)
                </label>
                <input
                  id="share-predictive"
                  className="input"
                  type="number"
                  min={0}
                  max={100}
                  step={5}
                  value={shares.predictive}
                  onChange={(event) =>
                    updateShare('predictive', Number(event.target.value))
                  }
                />
              </div>
            </div>

            <div
              className={styles.shareBar}
              role="img"
              aria-label={`Distribución: ${shares.preventive}% preventivo, ${shares.corrective}% correctivo, ${shares.predictive}% predictivo`}
            >
              <span
                className={styles.sharePreventive}
                style={{ width: `${shares.preventive}%` }}
              />
              <span
                className={styles.shareCorrective}
                style={{ width: `${shares.corrective}%` }}
              />
              <span
                className={styles.sharePredictive}
                style={{ width: `${shares.predictive}%` }}
              />
            </div>
            <p
              className={totalShare === 100 ? 'hint' : 'errorText'}
              aria-live="polite"
            >
              {totalShare === 100
                ? 'La distribución suma 100%.'
                : `La distribución suma ${totalShare}%. Debe llegar a 100%.`}
            </p>
          </fieldset>
        </div>

        <Note>
          La selección concreta de tareas y la validación de equilibrio son
          responsabilidad del generador del backend. Esta pantalla sólo captura
          los parámetros y muestra el resultado que devuelve el servicio.
        </Note>

        {errorMessage ? (
          <p className="errorText" role="alert">
            <Sparkles size={14} aria-hidden="true" /> {errorMessage}
          </p>
        ) : null}
      </form>
    </Modal>
  )
}
