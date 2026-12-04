import type { UpdateTaskModalProps } from "../props/UpdateTasksModalProps";
import { CloseButtonTasksModal } from "./CloseButtonTasksModal";
import { UpdateTasksModalForm } from "./UpdateTasksModalForm";

export const UpdateTasksModal = ({ taskName, close }: UpdateTaskModalProps) => {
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
          <CloseButtonTasksModal close={close} />
        </div>
        <UpdateTasksModalForm close={close} />
      </section>
    </div>
  );
};
