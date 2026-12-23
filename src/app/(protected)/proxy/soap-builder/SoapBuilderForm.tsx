"use client";

import React, { useCallback, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  FormControl,
  FormHelperText,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Typography,
} from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import { Controller, FormProvider, useFieldArray, useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import Link from "next/link";
import { FileCode2 } from "lucide-react";
import CodeEditor from "@/components/ui/CodeEditor";
import FormTextField from "@/components/molecules/FormTextField";
import FormSelect from "@/components/molecules/FormSelect";
import { routes } from "@/app/routes.generated";
import { invokeViaProxy } from "@/lib/invoke/proxyInvoke";
import { formatXml } from "@/lib/utils/formatXml";
import { coreApiSchema } from "@/services/apiServices/core/schema/coreApiSchema";
import {
  SoapApiBuilderModel,
  SoapApiBuilderRequest,
  SoapVersion,
} from "@/services/apiServices/core/interface/soapApiBuilderModel";
import {
  buildEnvelope,
  parseWsdl,
  soapTransportHeaders,
  WsdlOperation,
} from "./wsdl";

interface ResponseData {
  status: number;
  statusText: string;
  timeMs: number;
  sizeKb: number;
  body: string;
}

interface SoapBuilderFormProps {
  onSubmit: (data: SoapApiBuilderRequest) => void;
  loading?: boolean;
  defaultValue?: SoapApiBuilderModel;
  isAdd?: boolean;
}

const DEFAULT_VALUES: SoapApiBuilderRequest = {
  name: "",
  description: "",
  wsdlUrl: "",
  endpoint: "",
  operation: "",
  soapAction: "",
  soapVersion: "1.1",
  envelope: buildEnvelope("1.1", "", "Operation"),
  headers: [],
};

export default function SoapBuilderForm({
  onSubmit,
  loading = false,
  defaultValue,
  isAdd = true,
}: SoapBuilderFormProps) {
  const formMethods = useForm<SoapApiBuilderRequest>({
    resolver: yupResolver(
      coreApiSchema.SoapBuilder.Add as yup.ObjectSchema<SoapApiBuilderRequest>,
    ),
    // Drop nulls from the saved record so they don't replace the defaults (yup rejects null).
    defaultValues: {
      ...DEFAULT_VALUES,
      ...Object.fromEntries(
        Object.entries(defaultValue ?? {}).filter(([, value]) => value != null),
      ),
    },
  });
  const { control, watch, setValue, getValues, formState } = formMethods;

  const {
    fields: headerFields,
    append: addHeader,
    remove: removeHeader,
  } = useFieldArray({ control, name: "headers" });

  const [activeTab, setActiveTab] = useState(0);
  const [operations, setOperations] = useState<WsdlOperation[]>([]);
  const [targetNamespace, setTargetNamespace] = useState("");
  const [loadingWsdl, setLoadingWsdl] = useState(false);
  const [wsdlError, setWsdlError] = useState("");
  const [response, setResponse] = useState<ResponseData | null>(null);
  const [apiLoading, setApiLoading] = useState(false);

  const endpoint = watch("endpoint");
  const operation = watch("operation");

  const applyOperation = useCallback(
    (op: WsdlOperation, version: SoapVersion, namespace: string) => {
      setValue("operation", op.name, { shouldDirty: true });
      setValue("soapAction", op.soapAction, { shouldDirty: true });
      setValue(
        "envelope",
        buildEnvelope(version, namespace, op.requestElement),
        { shouldDirty: true, shouldValidate: true },
      );
    },
    [setValue],
  );

  const loadWsdl = useCallback(async () => {
    const wsdlUrl = getValues("wsdlUrl")?.trim();
    if (!wsdlUrl) {
      setWsdlError("Enter a WSDL URL first");
      return;
    }
    setLoadingWsdl(true);
    setWsdlError("");

    try {
      const res = await invokeViaProxy({ url: wsdlUrl, method: "GET" });
      if (res.status < 200 || res.status >= 300) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      const wsdl = parseWsdl(res.body);
      if (wsdl.operations.length === 0) {
        throw new Error("No operations found in WSDL");
      }

      setOperations(wsdl.operations);
      setTargetNamespace(wsdl.targetNamespace);
      setValue("endpoint", wsdl.endpoint, { shouldDirty: true, shouldValidate: true });
      setValue("soapVersion", wsdl.soapVersion, { shouldDirty: true });

      // Keep a saved operation (and its envelope) when it still exists in the WSDL.
      const current = wsdl.operations.find((o) => o.name === getValues("operation"));
      if (current) {
        setValue("soapAction", current.soapAction, { shouldDirty: true });
      } else {
        applyOperation(wsdl.operations[0], wsdl.soapVersion, wsdl.targetNamespace);
      }
    } catch (err: unknown) {
      setOperations([]);
      setWsdlError(err instanceof Error ? err.message : "Failed to load WSDL");
    } finally {
      setLoadingWsdl(false);
    }
  }, [applyOperation, getValues, setValue]);

  const sendRequest = useCallback(async () => {
    const { endpoint, envelope, soapVersion, soapAction, headers } = getValues();
    if (!endpoint?.trim()) {
      formMethods.setError("endpoint", { message: "Endpoint is required" });
      return;
    }

    setApiLoading(true);
    setResponse(null);
    const start = performance.now();

    const customHeaders = (headers ?? []).reduce<Record<string, string>>(
      (acc, h) => {
        if (h.key?.trim()) acc[h.key.trim()] = h.value ?? "";
        return acc;
      },
      {},
    );

    try {
      const res = await invokeViaProxy({
        url: endpoint.trim(),
        method: "POST",
        headers: {
          ...soapTransportHeaders(soapVersion, soapAction ?? ""),
          ...customHeaders,
        },
        body: envelope,
      });
      setResponse({
        status: res.status,
        statusText: res.statusText,
        timeMs: res.durationMs,
        sizeKb: Number((res.sizeBytes / 1024).toFixed(2)),
        body: formatXml(res.body),
      });
    } catch (err: unknown) {
      setResponse({
        status: 0,
        statusText: err instanceof Error ? err.message : "Network error",
        timeMs: Math.round(performance.now() - start),
        sizeKb: 0,
        body: "",
      });
    } finally {
      setApiLoading(false);
    }
  }, [formMethods, getValues]);

  return (
    <Paper
      elevation={0}
      sx={{ border: 1, borderColor: "divider", borderRadius: 2, overflow: "hidden", height: "100%" }}
    >
      <Box sx={{ px: { xs: 2, sm: 3 }, py: 2.5, bgcolor: "action.hover", borderBottom: 1, borderColor: "divider" }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <FileCode2 size={22} />
          <Box>
            <Typography variant="h6">
              {isAdd ? "Add SOAP Request" : "Update SOAP Request"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Load a WSDL, build the envelope, and test the SOAP call.
            </Typography>
          </Box>
        </Stack>
      </Box>

      <FormProvider {...formMethods}>
        <form
          onSubmit={formMethods.handleSubmit((data) => {
            const payload = coreApiSchema.SoapBuilder.Add.cast(data, {
              stripUnknown: true,
            });
            onSubmit(payload as SoapApiBuilderRequest);
          })}
        >
          <Grid container spacing={2} sx={{ p: { xs: 2, md: 3 } }}>
            <Grid size={{ xs: 12, md: 4 }}>
              <FormTextField fullWidth size="small" label="Name" name="name" />
            </Grid>
            <Grid size={{ xs: 12, md: 8 }}>
              <FormTextField fullWidth size="small" label="Description" name="description" />
            </Grid>

            <Grid size={{ xs: 12, sm: 10 }}>
              <FormTextField
                fullWidth
                size="small"
                label="WSDL URL"
                name="wsdlUrl"
                placeholder="https://example.com/service?WSDL"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    loadWsdl();
                  }
                }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 2 }}>
              <Button
                variant="outlined"
                fullWidth
                onClick={loadWsdl}
                disabled={loadingWsdl}
                startIcon={loadingWsdl ? <CircularProgress size={16} /> : null}
                sx={{ height: 40 }}
              >
                Load WSDL
              </Button>
            </Grid>

            {wsdlError && (
              <Grid size={12}>
                <Alert severity="error">{wsdlError}</Alert>
              </Grid>
            )}

            <Grid size={{ xs: 12, md: 4 }}>
              {operations.length > 0 ? (
                <FormControl fullWidth size="small">
                  <InputLabel>Operation</InputLabel>
                  <Select
                    value={operation ?? ""}
                    label="Operation"
                    onChange={(e) => {
                      const op = operations.find((o) => o.name === e.target.value);
                      if (op) applyOperation(op, getValues("soapVersion"), targetNamespace);
                    }}
                  >
                    {operations.map((op) => (
                      <MenuItem key={op.name} value={op.name}>
                        {op.name}
                      </MenuItem>
                    ))}
                  </Select>
                  <FormHelperText>Changing the operation regenerates the envelope</FormHelperText>
                </FormControl>
              ) : (
                <FormTextField fullWidth size="small" label="Operation" name="operation" />
              )}
            </Grid>
            <Grid size={{ xs: 12, md: 2 }}>
              <FormSelect
                name="soapVersion"
                size="small"
                label="SOAP Version"
                options={[
                  { label: "SOAP 1.1", value: "1.1" },
                  { label: "SOAP 1.2", value: "1.2" },
                ]}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormTextField fullWidth size="small" label="SOAPAction" name="soapAction" />
            </Grid>

            <Grid size={{ xs: 12, sm: 10 }}>
              <FormTextField
                fullWidth
                size="small"
                label="Endpoint"
                name="endpoint"
                placeholder="https://example.com/service"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 2 }}>
              <Button
                variant="contained"
                startIcon={<SendIcon />}
                onClick={sendRequest}
                disabled={apiLoading || !endpoint}
                fullWidth
                sx={{ height: 40 }}
              >
                {apiLoading ? "Sending…" : "Send"}
              </Button>
            </Grid>
          </Grid>

          <Divider />

          <Tabs value={activeTab} onChange={(_, v) => setActiveTab(v)} sx={{ bgcolor: "#fafafa" }}>
            <Tab label="Envelope" />
            <Tab label={`Headers${headerFields.length ? ` (${headerFields.length})` : ""}`} />
          </Tabs>

          <Box sx={{ p: 2, minHeight: 220 }}>
            {activeTab === 0 && (
              <Stack spacing={1}>
                <Stack direction="row" justifyContent="flex-end">
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() =>
                      setValue("envelope", formatXml(getValues("envelope")), {
                        shouldDirty: true,
                      })
                    }
                  >
                    Beautify
                  </Button>
                </Stack>
                <Controller
                  control={control}
                  name="envelope"
                  render={({ field }) => (
                    <CodeEditor
                      value={field.value}
                      height="300px"
                      language="xml"
                      theme="oneDark"
                      onChange={field.onChange}
                    />
                  )}
                />
                {formState.errors.envelope && (
                  <FormHelperText error>{formState.errors.envelope.message}</FormHelperText>
                )}
              </Stack>
            )}

            {activeTab === 1 && (
              <TableContainer>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  Content-Type and SOAPAction are set from the SOAP version and SOAPAction
                  fields. Headers added here are sent too and override them.
                </Typography>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Key</TableCell>
                      <TableCell>Type</TableCell>
                      <TableCell>Value</TableCell>
                      <TableCell width={160}>
                        <Button
                          startIcon={<AddIcon />}
                          size="small"
                          onClick={() => addHeader({ key: "", type: "string", value: "" })}
                        >
                          Add Header
                        </Button>
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {headerFields.map((header, index) => (
                      <TableRow key={header.id}>
                        <TableCell>
                          <FormTextField name={`headers.${index}.key`} size="small" fullWidth />
                        </TableCell>
                        <TableCell>
                          <FormSelect
                            name={`headers.${index}.type`}
                            size="small"
                            fullWidth
                            options={[
                              { label: "string", value: "string" },
                              { label: "number", value: "number" },
                            ]}
                          />
                        </TableCell>
                        <TableCell>
                          <FormTextField name={`headers.${index}.value`} size="small" fullWidth />
                        </TableCell>
                        <TableCell>
                          <IconButton size="small" onClick={() => removeHeader(index)}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                    {headerFields.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4}>
                          <Typography color="text.secondary" sx={{ fontStyle: "italic" }}>
                            No custom headers
                          </Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Box>

          <Divider />

          {/* --- Response --- */}
          <Box sx={{ p: 2, bgcolor: "#fafafa" }}>
            <Typography variant="subtitle1" gutterBottom>
              Response
            </Typography>
            {response ? (
              <Stack spacing={1}>
                <Stack direction="row" spacing={1}>
                  <Chip
                    label={`${response.status} ${response.statusText}`}
                    color={response.status >= 200 && response.status < 300 ? "success" : "error"}
                    size="small"
                  />
                  <Chip label={`${response.timeMs} ms`} size="small" />
                  <Chip label={`${response.sizeKb} KB`} size="small" />
                </Stack>
                <Paper variant="outlined" sx={{ p: 1, bgcolor: "#fff" }}>
                  <CodeEditor
                    value={response.body}
                    height="250px"
                    language="xml"
                    theme="oneDark"
                    readOnly
                  />
                </Paper>
              </Stack>
            ) : (
              <Typography color="text.secondary" sx={{ fontStyle: "italic" }}>
                {apiLoading ? "Waiting for response…" : "Send a request to see the response"}
              </Typography>
            )}
          </Box>

          <Box sx={{ display: "flex", gap: 2, m: 3 }}>
            <Button
              type="submit"
              variant="contained"
              color={isAdd ? "primary" : "warning"}
              disabled={loading}
              sx={{ minWidth: 120 }}
            >
              {loading ? (isAdd ? "Adding..." : "Updating...") : isAdd ? "Add Api" : "Update"}
            </Button>
            <Link href={routes["(protected)"].proxy["soap-builder"].index}>
              <Button type="button" variant="outlined" color="error" disabled={loading} sx={{ minWidth: 120 }}>
                Cancel
              </Button>
            </Link>
          </Box>
        </form>
      </FormProvider>
    </Paper>
  );
}
