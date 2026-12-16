/**
 * Diálogo de confirmación reutilizable para acciones destructivas o de baja, con estado de carga y error.
 */

import { Loader2, TriangleAlert } from "lucide-react";
import { Button } from "./Button";
import { Modal } from "./Modal";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  note?: string;
  confirmLabel?: string;
  confirmingLabel?: string;
  loading?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}

/** Diálogo de confirmación reutilizable para acciones destructivas. */
export function ConfirmDialog({
  open,
  title,
  description,
  note,
  confirmLabel = "Eliminar",
  confirmingLabel = "Eliminando…",
  loading = false,
  error = null,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={() => {
        if (!loading) onClose();
      }}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button
            variant="danger"
            onClick={onConfirm}
            disabled={loading}
            icon={
              loading ? (
                <Loader2 size={15} className="spin" aria-hidden="true" />
              ) : (
                <TriangleAlert size={15} aria-hidden="true" />
              )
            }
          >
            {loading ? confirmingLabel : confirmLabel}
          </Button>
        </>
      }
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {note ? <p className="hint">{note}</p> : null}
        {error ? (
          <p className="errorText" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
