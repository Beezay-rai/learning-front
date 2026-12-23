"use client";
import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";

interface SubmitOptions {
  successMessage: string;
  errorMessage: string;
  /** Where to go after a successful save. */
  redirectTo: string;
}

/**
 * Wraps a mutation for create/edit forms: run it, toast the result, then redirect on success.
 * HTTP-level errors are also surfaced centrally by ApiClient.
 */
export function useSubmitAndRedirect<TVariables>(
  mutateAsync: (variables: TVariables) => Promise<unknown>,
  { successMessage, errorMessage, redirectTo }: SubmitOptions,
) {
  const router = useRouter();

  return useCallback(
    async (variables: TVariables) => {
      try {
        await mutateAsync(variables);
        toast.success(successMessage);
        router.push(redirectTo);
      } catch (error) {
        console.error(errorMessage, error);
        toast.error(errorMessage);
      }
    },
    [mutateAsync, successMessage, errorMessage, redirectTo, router],
  );
}
