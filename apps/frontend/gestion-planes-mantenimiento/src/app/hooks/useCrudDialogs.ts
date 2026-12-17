/**
 * Hook reutilizable que centraliza el estado de los diálogos de alta/edición, detalle y confirmación de borrado de un catálogo CRUD, incluida la notificación de éxito y el error de borrado.
 */

import { useState } from "react";
import { useToastStore } from "../state/toastStore";
import { getErrorMessage } from "#/shared/utils/getErrorMessage";

interface CrudDialogOptions<T extends { id: string }> {
  remove: (id: string) => Promise<unknown>;
  successToast: (item: T) => { title: string; description: string };
}

/**
 * Estado y acciones de los diálogos de un catálogo CRUD: alta/edición, detalle y
 * confirmación de borrado con su error y notificación de éxito.
 */
export function useCrudDialogs<T extends { id: string }>({
  remove,
  successToast,
}: CrudDialogOptions<T>) {
  const pushToast = useToastStore((state) => state.push);
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<T | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deletingItem, setDeletingItem] = useState<T | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const openCreate = () => {
    setEditingItem(null);
    setFormOpen(true);
  };

  const openEdit = (item: T) => {
    setEditingItem(item);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingItem(null);
  };

  const requestDelete = (item: T) => {
    setDeleteError(null);
    setDeletingItem(item);
  };

  const closeDelete = () => {
    if (isDeleting) return;
    setDeletingItem(null);
    setDeleteError(null);
  };

  const confirmDelete = async () => {
    if (!deletingItem) return;
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await remove(deletingItem.id);
      pushToast({ tone: "success", ...successToast(deletingItem) });
      setDeletingItem(null);
    } catch (error) {
      setDeleteError(getErrorMessage(error));
    } finally {
      setIsDeleting(false);
    }
  };

  return {
    formOpen,
    editingItem,
    detailId,
    deletingItem,
    deleteError,
    isDeleting,
    openCreate,
    openEdit,
    closeForm,
    openDetail: setDetailId,
    closeDetail: () => setDetailId(null),
    requestDelete,
    closeDelete,
    confirmDelete,
  };
}
