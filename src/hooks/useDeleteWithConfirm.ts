"use client";
import { useCallback } from "react";
import { toast } from "react-toastify";
import useConfirm from "./useConfirm";

interface DeleteOptions {
  /** Shown in messages, e.g. "Role" → "Role deleted successfully." */
  entityName: string;
  /** Runs after a successful delete, e.g. a list refetch. */
  onDeleted?: () => void;
  title?: string;
  description?: string;
}

/** Returns `remove(variables)`: asks for confirmation, deletes, toasts, then calls onDeleted. */
export function useDeleteWithConfirm<TVariables>(
  mutateAsync: (variables: TVariables) => Promise<unknown>,
  { entityName, onDeleted, title, description }: DeleteOptions,
) {
  const confirm = useConfirm();

  return useCallback(
    (variables: TVariables) =>
      confirm({
        title: title ?? `Delete ${entityName}?`,
        description: description ?? "This action cannot be undone.",
        icon: "warning",
        onConfirm: async () => {
          try {
            await mutateAsync(variables);
            toast.success(`${entityName} deleted successfully.`);
            onDeleted?.();
          } catch (error) {
            console.error(`Failed to delete ${entityName}`, error);
            toast.error(`Failed to delete ${entityName}.`);
          }
        },
      }),
    [confirm, mutateAsync, entityName, onDeleted, title, description],
  );
}
