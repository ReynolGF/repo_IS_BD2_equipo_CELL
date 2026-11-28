import { X } from "lucide-react";
export const CloseButtonMaintenanceTasksModal = ({
  close,
}: {
  close: () => void;
}) => {
  return (
    <button
      className="modal-close"
      onClick={close}
      aria-label="Cerrar"
      type="button"
    >
      <X size={10} />
    </button>
  );
};
