"use client";

import { useEffect } from "react";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack } from "@mui/material";
import { FormProvider, useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import FormTextField from "@/components/molecules/FormTextField";
import FormSelect from "@/components/molecules/FormSelect";
import type { WorkflowRequest } from "@/services/apiServices/workflow/useWorkflowService";

const schema = yup.object({
  name: yup.string().trim().required("Name is required").max(100),
  description: yup.string().max(300).default(""),
  status: yup.mixed<WorkflowRequest["status"]>().oneOf(["active", "inactive", "draft"]).required(),
  comment: yup.string().max(300).default(""),
});

const EMPTY: WorkflowRequest = { name: "", description: "", status: "draft", comment: "" };

interface WorkflowMetaDialogProps {
  open: boolean;
  mode: "add" | "edit";
  initial?: Partial<WorkflowRequest>;
  saving?: boolean;
  onClose: () => void;
  onSubmit: (values: WorkflowRequest) => void | Promise<void>;
}

/** Name / description / status form used to create a workflow or edit its details. */
export default function WorkflowMetaDialog({
  open,
  mode,
  initial,
  saving,
  onClose,
  onSubmit,
}: WorkflowMetaDialogProps) {
  const methods = useForm<WorkflowRequest>({
    resolver: yupResolver(schema) as never,
    defaultValues: { ...EMPTY, ...initial },
  });

  useEffect(() => {
    if (open) methods.reset({ ...EMPTY, ...initial });
  }, [open, initial, methods]);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <FormProvider {...methods}>
        <form onSubmit={methods.handleSubmit(onSubmit)}>
          <DialogTitle>{mode === "add" ? "New workflow" : "Edit workflow"}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <FormTextField name="name" label="Name" fullWidth autoFocus />
              <FormTextField name="description" label="Description" fullWidth multiline rows={2} />
              <FormSelect
                name="status"
                label="Status"
                options={[
                  { label: "Draft", value: "draft" },
                  { label: "Active", value: "active" },
                  { label: "Inactive", value: "inactive" },
                ]}
              />
              <FormTextField name="comment" label="Comment" fullWidth />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={onClose} color="inherit">
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {mode === "add" ? "Create & open builder" : "Save"}
            </Button>
          </DialogActions>
        </form>
      </FormProvider>
    </Dialog>
  );
}
