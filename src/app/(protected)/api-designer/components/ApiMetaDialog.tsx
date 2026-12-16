"use client";

import { useEffect } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  Radio,
  Stack,
  Typography,
} from "@mui/material";
import { Controller, FormProvider, useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import FormTextField from "@/components/molecules/FormTextField";
import FormSelect from "@/components/molecules/FormSelect";
import { API_TEMPLATES } from "../templates";
import type { ApiDefinitionRequest } from "../mediators/types";

export type ApiMetaValues = ApiDefinitionRequest & { templateId: string };

const schema = yup.object({
  name: yup.string().trim().required("Name is required").max(100),
  description: yup.string().max(300).default(""),
  context: yup
    .string()
    .trim()
    .required("Context is required")
    .matches(/^\/?[a-zA-Z0-9\-_]+(\/[a-zA-Z0-9\-_]+)*\/?$/, "Use letters, digits, - and _ separated by /, e.g. /orders"),
  version: yup
    .string()
    .trim()
    .required("Version is required")
    .matches(/^\d+(\.\d+){0,2}$/, "Use a version such as 1.0.0"),
  status: yup.mixed<ApiDefinitionRequest["status"]>().oneOf(["draft", "published"]).required(),
  templateId: yup.string().default("blank"),
});

const EMPTY: ApiMetaValues = {
  name: "",
  description: "",
  context: "/",
  version: "1.0.0",
  status: "draft",
  templateId: "blank",
};

interface ApiMetaDialogProps {
  open: boolean;
  mode: "add" | "edit";
  initial?: Partial<ApiMetaValues>;
  saving?: boolean;
  onClose: () => void;
  onSubmit: (values: ApiMetaValues) => void | Promise<void>;
}

/** Create an API (with a starter template) or edit its details. */
export default function ApiMetaDialog({ open, mode, initial, saving, onClose, onSubmit }: ApiMetaDialogProps) {
  const methods = useForm<ApiMetaValues>({
    resolver: yupResolver(schema) as never,
    defaultValues: { ...EMPTY, ...initial },
  });

  useEffect(() => {
    if (open) methods.reset({ ...EMPTY, ...initial });
  }, [open, initial, methods]);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <FormProvider {...methods}>
        <form onSubmit={methods.handleSubmit(onSubmit)}>
          <DialogTitle>{mode === "add" ? "New API" : "Edit API details"}</DialogTitle>
          <DialogContent>
            <Grid container spacing={3} sx={{ pt: 1 }}>
              <Grid size={{ xs: 12, md: mode === "add" ? 6 : 12 }}>
                <Stack spacing={2}>
                  <FormTextField name="name" label="Name" fullWidth autoFocus />
                  <FormTextField name="description" label="Description" fullWidth multiline rows={2} />
                  <Stack direction="row" spacing={2}>
                    <FormTextField name="context" label="Context" fullWidth placeholder="/orders" />
                    <FormTextField name="version" label="Version" sx={{ width: 140 }} />
                  </Stack>
                  <FormSelect
                    name="status"
                    label="Status"
                    options={[
                      { label: "Draft", value: "draft" },
                      { label: "Published", value: "published" },
                    ]}
                  />
                </Stack>
              </Grid>

              {mode === "add" && (
                <Grid size={{ xs: 12, md: 6 }}>
                  <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                    Start from a template
                  </Typography>
                  <Controller
                    name="templateId"
                    control={methods.control}
                    render={({ field }) => (
                      <Stack spacing={1}>
                        {API_TEMPLATES.map((t) => (
                          <Box
                            key={t.id}
                            onClick={() => field.onChange(t.id)}
                            sx={{
                              display: "flex",
                              gap: 1,
                              p: 1,
                              borderRadius: 1.5,
                              border: 1,
                              cursor: "pointer",
                              borderColor: field.value === t.id ? "primary.main" : "divider",
                              bgcolor: field.value === t.id ? "action.selected" : "transparent",
                            }}
                          >
                            <Radio size="small" checked={field.value === t.id} sx={{ p: 0.25 }} />
                            <Box>
                              <Typography variant="body2" fontWeight={600}>
                                {t.name}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {t.description}
                              </Typography>
                            </Box>
                          </Box>
                        ))}
                      </Stack>
                    )}
                  />
                </Grid>
              )}
            </Grid>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={onClose} color="inherit">
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {mode === "add" ? "Create & open designer" : "Save"}
            </Button>
          </DialogActions>
        </form>
      </FormProvider>
    </Dialog>
  );
}
