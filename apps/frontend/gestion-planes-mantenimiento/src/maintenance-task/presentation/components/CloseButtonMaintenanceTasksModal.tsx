import { CrossIcon } from "lucide-react";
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
      <CrossIcon size={10} />
    </button>
  );
};
