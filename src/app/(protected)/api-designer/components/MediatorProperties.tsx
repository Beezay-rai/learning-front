"use client";

import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Divider,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import { Trash2 } from "lucide-react";
import useCoreApiService from "@/services/apiServices/core/useCoreApiService";
import useWorkflowService from "@/services/apiServices/workflow/useWorkflowService";
import KeyValueRows from "../../workflow/components/KeyValueRows";
import { MEDIATORS, VALIDATE_TYPES, validateMediator } from "../mediators/catalog";
import type { MediatorConfigMap, MediatorNodeData } from "../mediators/types";

interface MediatorPropertiesProps {
  data: MediatorNodeData;
  onChange: (data: MediatorNodeData) => void;
  onDelete: () => void;
}

const mono = { fontFamily: "ui-monospace, Menlo, Consolas, monospace", fontSize: 12 };

/** Right-hand property form for the selected mediator. */
export default function MediatorProperties({ data, onChange, onDelete }: MediatorPropertiesProps) {
  const meta = MEDIATORS[data.kind];
  const issues = validateMediator(data.kind, data.config);
  const setConfig = (patch: Record<string, unknown>) =>
    onChange({ ...data, config: { ...data.config, ...patch } as MediatorNodeData["config"] });

  const { useGetRestApiBuilders } = useCoreApiService();
  const { data: restPage, isLoading: restLoading } = useGetRestApiBuilders(
    { page: 1, pageSize: 200 },
    { enabled: data.kind === "Call" },
  );
  const restApis = restPage?.data?.items ?? [];

  const { useGetWorkflows } = useWorkflowService();
  const { data: workflowPage } = useGetWorkflows({ page: 1, pageSize: 200 });
  const workflows = data.kind === "CallWorkflow" ? workflowPage?.items ?? [] : [];

  const field = (key: string, label: string, props: Record<string, unknown> = {}) => (
    <TextField
      size="small"
      fullWidth
      label={label}
      value={String((data.config as unknown as Record<string, unknown>)[key] ?? "")}
      onChange={(e) =>
        setConfig({ [key]: props.type === "number" ? Number(e.target.value) : e.target.value })
      }
      {...props}
    />
  );

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
      <Box>
        <Typography variant="subtitle2" fontWeight={700} sx={{ color: meta.colors.text }}>
          {meta.label}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {meta.tagline}
        </Typography>
      </Box>

      <TextField
        size="small"
        fullWidth
        label="Name"
        value={data.label}
        onChange={(e) => onChange({ ...data, label: e.target.value })}
      />
      <Divider />

      {data.kind === "Log" && (
        <>
          {field("level", "Level", {
            select: true,
            children: ["info", "warn", "error"].map((l) => (
              <MenuItem key={l} value={l}>
                {l}
              </MenuItem>
            )),
          })}
          {field("message", "Message", { multiline: true, minRows: 2, InputProps: { sx: mono } })}
        </>
      )}

      {(data.kind === "Property" || data.kind === "Header") && (
        <>
          {field("action", "Action", {
            select: true,
            children: ["set", "remove"].map((a) => (
              <MenuItem key={a} value={a}>
                {a}
              </MenuItem>
            )),
          })}
          {field("name", data.kind === "Property" ? "Variable ($.vars.<name>)" : "Header name")}
          {(data.config as MediatorConfigMap["Property"]).action === "set" &&
            field("value", "Value", {
              InputProps: { sx: mono },
              helperText: "Template, e.g. {{ $.body.id }} or {{ $.headers.x-user }}",
            })}
        </>
      )}

      {data.kind === "Validate" && (
        <>
          <KeyValueRows
            title="Rules"
            hint={`Path → type (${VALIDATE_TYPES.join(", ")}). Every listed path is required.`}
            keyPlaceholder="$.body.email"
            valuePlaceholder="string"
            rows={(data.config as MediatorConfigMap["Validate"]).rules}
            onChange={(rules) => setConfig({ rules })}
          />
        </>
      )}

      {data.kind === "PayloadFactory" && (
        <>
          {field("template", "Body template", {
            multiline: true,
            minRows: 6,
            InputProps: { sx: mono },
            helperText: "JSON with {{ $.path }} placeholders; a lone placeholder keeps its JSON value",
          })}
          {field("contentType", "Content type")}
        </>
      )}

      {data.kind === "Filter" &&
        field("condition", "Condition", {
          InputProps: { sx: mono },
          helperText: "eq ne gt gte lt lte exists notExists contains matches — green handle = then, red = else",
        })}

      {data.kind === "Call" && (
        <>
          <Autocomplete
            size="small"
            options={restApis}
            loading={restLoading}
            getOptionLabel={(api) => `${api.method} ${api.name}`}
            isOptionEqualToValue={(a, b) => a.id === b.id}
            value={restApis.find((api) => api.id === (data.config as MediatorConfigMap["Call"]).resourceId) ?? null}
            onChange={(_, api) => setConfig({ resourceId: api?.id ?? 0, resource: api?.name ?? "" })}
            renderInput={(params) => (
              <TextField {...params} label="RestBuilder API" helperText={(data.config as MediatorConfigMap["Call"]).resource ? undefined : "The saved API to call"} />
            )}
          />
          <KeyValueRows
            title="Parameters"
            hint='Query keys, "header.Name", "$body", "$url", "$method". Values may use {{ $.pathParams.id }} etc.'
            rows={(data.config as MediatorConfigMap["Call"]).parameters}
            onChange={(parameters) => setConfig({ parameters })}
          />
          {field("inputPath", "Input path", { helperText: "Sent as the request data, e.g. $.body or $.pathParams" })}
          {field("resultPath", "Result path", { helperText: "Where the response is stored, e.g. $.body or $.vars.backend" })}
        </>
      )}

      {data.kind === "CallWorkflow" && (
        <>
          <TextField
            select
            size="small"
            fullWidth
            label="Workflow"
            value={(data.config as MediatorConfigMap["CallWorkflow"]).workflowId}
            onChange={(e) =>
              setConfig({
                workflowId: e.target.value,
                workflow: workflows.find((w) => w.id === e.target.value)?.name ?? "",
              })
            }
          >
            {workflows.map((w) => (
              <MenuItem key={w.id} value={w.id}>
                {w.name}
              </MenuItem>
            ))}
          </TextField>
          {field("inputPath", "Input path")}
          {field("resultPath", "Result path")}
        </>
      )}

      {data.kind === "Respond" && (
        <>
          {field("status", "Status", { type: "number" })}
          <KeyValueRows
            title="Headers"
            rows={(data.config as MediatorConfigMap["Respond"]).headers}
            onChange={(headers) => setConfig({ headers })}
            keyPlaceholder="X-Header"
          />
          {field("body", "Body template (empty = current body)", {
            multiline: true,
            minRows: 4,
            InputProps: { sx: mono },
          })}
        </>
      )}

      {data.kind === "Fault" && (
        <>
          {field("status", "Status", { type: "number" })}
          {field("error", "Error code")}
          {field("message", "Message", { InputProps: { sx: mono } })}
        </>
      )}

      {issues.length > 0 && (
        <Alert severity="warning" sx={{ py: 0 }}>
          {issues.map((issue) => (
            <div key={issue}>{issue}</div>
          ))}
        </Alert>
      )}

      <Button color="error" variant="outlined" startIcon={<Trash2 size={16} />} onClick={onDelete}>
        Remove mediator
      </Button>
    </Box>
  );
}
