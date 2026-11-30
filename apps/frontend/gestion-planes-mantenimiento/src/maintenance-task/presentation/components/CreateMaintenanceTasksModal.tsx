import { CreateMaintenanceTasksModalForm } from "./CreateMaintenanceTasksModalForm";
import type { CreateMaintenanceTaskModalProps } from "../props/CreateMaintenanceTasksModalProps";
import { CloseButtonMaintenanceTasksModal } from "./CloseButtonMaintenanceTasksModal";

export const CreateMaintenanceTasksModal = ({
  close,
}: CreateMaintenanceTaskModalProps) => {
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
            <h2 id="dialog-title">Agregar tarea al banco </h2>
            <p>Clasifícala por línea, sistema, tipo y criticidad</p>
          </div>
          <CloseButtonMaintenanceTasksModal close={close} />
        </div>
        <CreateMaintenanceTasksModalForm close={close} />
      </section>
    </div>
  );
};
