import type { UpdateMaintenanceTaskModalProps } from "../props/UpdateMaintenanceTasksModalProps";
import { CloseButtonMaintenanceTasksModal } from "./CloseButtonMaintenanceTasksModal";
import { UpdateMaintenanceTasksModalForm } from "./UpdateMaintenanceTasksModalForm";

export const UpdateMaintenanceTasksModal = ({
  taskName,
  close,
}: UpdateMaintenanceTaskModalProps) => {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <section
        className={"create-modal"}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
      >
        <div className="modal-heading">
          <div>
            <span className="modal-kicker">GESTIÓN DE MANTENIMIENTO</span>
            <h2 id="dialog-title">{`Editar ${taskName}`}</h2>
            <p>Clasifícala por línea, sistema, tipo y criticidad</p>
          </div>
          <CloseButtonMaintenanceTasksModal close={close} />
        </div>
        <UpdateMaintenanceTasksModalForm close={close} />
      </section>
    </div>
  );
};
