import { Loader2, UserCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useAuthorization } from '#/features/auth'
import { useOperators } from '#/features/operators/presentation/hooks/useOperators'
import { Avatar } from '#/shared/components/Avatar'
import { Button } from '#/shared/components/Button'
import { Modal } from '#/shared/components/Modal'
import { useToastStore } from '#/app/ToastStore'
import { getErrorMessage } from '#/shared/utils/getErrorMessage'
import type { Plan } from '../../domain/entities/plan'
import { useAssignPlan } from '../hooks/useAssignPlan'
import styles from '../styles/planes.module.css'

interface AssignPlanModalProps {
  open: boolean
  plan: Plan | null
  onClose: () => void
}

export function AssignPlanModal({ open, plan, onClose }: AssignPlanModalProps) {
  const mutation = useAssignPlan()
  const operatorsQuery = useOperators()
  const { user } = useAuthorization()
  const pushToast = useToastStore((state) => state.push)
  const [selected, setSelected] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setSelected([])
    setError(null)
    mutation.reset()
  }, [open, plan?.id])

  const operators = operatorsQuery.data ?? []
  const compatible = operators.filter((operator) =>
    plan ? operator.lineIds.includes(plan.lineId) : false,
  )
  const incompatible = operators.filter(
    (operator) => plan && !operator.lineIds.includes(plan.lineId),
  )

  const toggle = (operatorId: string) => {
    setSelected((current) =>
      current.includes(operatorId)
        ? current.filter((id) => id !== operatorId)
        : [...current, operatorId],
    )
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!plan) return
    setError(null)
    try {
      const assignmentDate = new Date().toISOString().slice(0, 10)
      for (const operatorId of selected) {
        await mutation.mutateAsync({
          planId: plan.id,
          operatorId,
          assignmentDate,
        })
      }
      pushToast({
        tone: 'success',
        title: 'Plan asignado',
        description: `${plan.code} se distribuyó entre ${selected.length} operario(s).`,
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
      title="Asignar plan a operarios"
      description="Las tareas se distribuyen de forma equilibrada. La regla definitiva de asignación debe validarse con el dominio."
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
            form="assign-plan-form"
            disabled={mutation.isPending || selected.length === 0}
            icon={
              mutation.isPending ? (
                <Loader2 size={16} className="spin" aria-hidden="true" />
              ) : (
                <UserCheck size={16} aria-hidden="true" />
              )
            }
          >
            {mutation.isPending
              ? 'Asignando…'
              : `Asignar a ${selected.length || '—'}`}
          </Button>
        </>
      }
    >
      {plan ? (
        <form
          id="assign-plan-form"
          className={styles.modalForm}
          onSubmit={handleSubmit}
        >
          <div className={styles.reviewSummary}>
            <div>
              <span className={styles.reviewCode}>{plan.code}</span>
              <h3>{plan.lineName}</h3>
              <p>
                {plan.tasks.length} tareas · {plan.parameters.systemCoverage}%
                cobertura
              </p>
            </div>
            <span className={styles.assignmentBadge}>
              {user?.name ?? 'Administrador'} asigna
            </span>
          </div>

          <div className={styles.operatorPicker}>
            <p className="label">
              Operarios compatibles con la línea {plan.lineName}
            </p>
            {compatible.length === 0 ? (
              <p className="hint">No hay operarios asignados a esta línea.</p>
            ) : (
              compatible.map((operator) => (
                <label key={operator.id} className={styles.operatorOption}>
                  <input
                    type="checkbox"
                    checked={selected.includes(operator.id)}
                    onChange={() => toggle(operator.id)}
                  />
                  <Avatar name={operator.name} soft size={32} />
                  <span className={styles.operatorInfo}>
                    <strong>{operator.name}</strong>
                    <small>
                      {operator.shiftName} · cumplimiento {operator.compliance}%
                      · {operator.assignedPlans}{' '}
                      {operator.assignedPlans === 1
                        ? 'plan activo'
                        : 'planes activos'}
                    </small>
                  </span>
                </label>
              ))
            )}
          </div>

          {incompatible.length > 0 ? (
            <details className={styles.incompatibleGroup}>
              <summary>
                {incompatible.length} operarios de otras líneas no disponibles
              </summary>
              <ul>
                {incompatible.map((operator) => (
                  <li key={operator.id}>
                    {operator.name} · {operator.lineNames.join(', ')}
                  </li>
                ))}
              </ul>
            </details>
          ) : null}

          <p className="hint">
            La asignación doble del mismo plan al mismo operario se rechaza. Si
            el backend permite reasignaciones, su política debe confirmarse.
          </p>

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
