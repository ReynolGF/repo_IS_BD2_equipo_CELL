import { MaintenanceTasksModalForm } from "./MaintenanceTasksModalForm";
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
        <MaintenanceTasksModalForm submitType="create" />

        <div className="modal-actions">
          <button type="button" className="button button-quiet" onClick={close}>
            Cancelar
          </button>
          <button className="button button-primary" type="submit">
            Guardar tarea
          </button>
        </div>
      </section>
    </div>
  );
};
