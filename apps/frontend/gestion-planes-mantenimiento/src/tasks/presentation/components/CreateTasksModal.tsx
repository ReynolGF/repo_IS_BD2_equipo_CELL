import { CreateTasksModalForm } from "./CreateTasksModalForm";
import type { CreateTaskModalProps } from "../props/CreateTasksModalProps";
import { CloseButtonTasksModal } from "./CloseButtonTasksModal";

export const CreateTasksModal = ({ close }: CreateTaskModalProps) => {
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
          <CloseButtonTasksModal close={close} />
        </div>
        <CreateTasksModalForm close={close} />
      </section>
    </div>
  );
};
