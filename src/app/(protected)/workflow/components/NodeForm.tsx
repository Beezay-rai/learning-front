"use client";

import { useEffect, useMemo } from "react";
import {
  Autocomplete,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Grid,
  Box,
  Typography,
  Divider,
  IconButton,
  FormControl,
  FormHelperText,
  InputLabel,
  MenuItem,
  Select,
  TextField,
} from "@mui/material";
import { FormProvider, useForm, Resolver } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { Plus, Trash2, X } from "lucide-react";
import FormTextField from "@/components/molecules/FormTextField";
import FormSelect from "@/components/molecules/FormSelect";
import NodeTypeSelector from "./NodeTypeSelector";
import NodePreview from "./NodePreview";
import useCoreApiService from "@/services/apiServices/core/useCoreApiService";
import KeyValueRows from "./KeyValueRows";
import {
  type ConditionBranch,
  type KeyValueRow,
  type NodeFormData,
  type StateType,
  buildNodeJson,
  getNodeSchema,
  nodeDefaults,
} from "../schemas/nodeSchema";

interface NodeFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: NodeFormData) => void;
  initialData?: Partial<NodeFormData>;
  mode?: "add" | "edit";
  /** Nodes already on the canvas that a branch can point at */
  availableNodes?: Array<{ id: string; label: string; type?: string }>;
}

export default function NodeForm({
  open,
  onClose,
  onSubmit,
  initialData,
  mode = "add",
  availableNodes = [],
}: NodeFormProps) {
  const defaultType: StateType = (initialData?.type as StateType) || "Task";
  const defaultValues = useMemo(
    () => ({
      ...(nodeDefaults[defaultType] || nodeDefaults.Task),
      ...initialData,
    }),
    [defaultType, initialData]
  );

  const formMethods = useForm<NodeFormData>({
    resolver: yupResolver(
      getNodeSchema(defaultType)
    ) as unknown as Resolver<NodeFormData>,
    defaultValues,
    mode: "onChange",
  });

  const { handleSubmit, watch, reset, formState } = formMethods;
  const fieldErrors = formState.errors as Record<string, { message?: string } | undefined>;
  const selectedType = watch("type") as StateType;
  const label = watch("label") || "";
  const description = watch("description") || "";
  const allValues = watch();

  const values = allValues as unknown as Record<string, unknown>;
  const conditions: ConditionBranch[] = Array.isArray(values.conditions)
    ? (values.conditions as ConditionBranch[])
    : [];
  const parallelTargets: string[] = Array.isArray(values.targetNodeIds)
    ? (values.targetNodeIds as string[])
    : [];
  const taskParameters: KeyValueRow[] = Array.isArray(values.parameters)
    ? (values.parameters as KeyValueRow[])
    : [];

  const { useGetRestApiBuilders } = useCoreApiService();
  const { data: restApiPage, isLoading: restApisLoading } = useGetRestApiBuilders(
    { page: 1, pageSize: 200 },
    { enabled: open && selectedType === "Task" },
  );
  const restApis = restApiPage?.data?.items ?? [];

  const setField = formMethods.setValue as unknown as (
    name: string,
    value: unknown,
    options?: { shouldValidate?: boolean; shouldDirty?: boolean }
  ) => void;

  const setConditions = (next: ConditionBranch[]) =>
    setField("conditions", next, { shouldValidate: true, shouldDirty: true });

  const updateCondition = (index: number, patch: Partial<ConditionBranch>) =>
    setConditions(
      conditions.map((row, i) => (i === index ? { ...row, ...patch } : row))
    );

  // Update schema when type changes
  useEffect(() => {
    if (selectedType && selectedType !== defaultType) {
      const newDefaults = nodeDefaults[selectedType];
      reset(
        { ...newDefaults, label: label || newDefaults.label } as NodeFormData,
        { keepErrors: false }
      );
    }
  }, [selectedType, defaultType, label, reset]);

  const handleFormSubmit = (data: NodeFormData) => {
    onSubmit(data);
    handleClose();
  };

  const handleClose = () => {
    reset(defaultValues as NodeFormData);
    onClose();
  };

  const getConfigForPreview = (): Record<string, unknown> =>
    buildNodeJson({ ...allValues, type: selectedType }).config;

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 2,
          minHeight: 500,
        },
      }}
    >
      <DialogTitle
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          pb: 1,
        }}
      >
        <Box>
          <Typography variant="h6" fontWeight={600}>
            {mode === "add" ? "Add Node" : "Edit Node"}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Configure node properties and behavior
          </Typography>
        </Box>
        <IconButton onClick={handleClose} size="small">
          <X size={20} />
        </IconButton>
      </DialogTitle>

      <Divider />

      <FormProvider {...formMethods}>
        <form onSubmit={handleSubmit(handleFormSubmit)}>
          <DialogContent sx={{ pt: 3 }}>
            <Grid container spacing={3}>
              {/* Left side - Form fields */}
              <Grid size={{ xs: 12, md: 7 }}>
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
                  {/* Node Type Selector */}
                  <NodeTypeSelector
                    name="type"
                    label="Node Type"
                    disabled={mode === "edit"}
                  />

                  {/* Label / name */}
                  <FormTextField
                    fullWidth
                    name="label"
                    label="Name"
                    placeholder="Enter container name"
                    helperText="A descriptive name for this container"
                  />

                  {/* Description */}
                  <FormTextField
                    fullWidth
                    name="description"
                    label="Description"
                    placeholder="What does this container do?"
                    helperText="Shown on the canvas and in the container JSON"
                    multiline
                    rows={2}
                  />

                  {/* Type-specific fields */}
                  {selectedType === "Task" && (
                    <>
                      <Autocomplete
                        options={restApis}
                        loading={restApisLoading}
                        getOptionLabel={(api) => `${api.method} ${api.name}`}
                        isOptionEqualToValue={(a, b) => a.id === b.id}
                        value={
                          restApis.find((api) => api.id === Number(values.resourceId)) ??
                          null
                        }
                        onChange={(_, api) => {
                          setField("resourceId", api?.id ?? 0, {
                            shouldValidate: true,
                            shouldDirty: true,
                          });
                          setField("resource", api?.name ?? "", { shouldDirty: true });
                        }}
                        renderOption={(props, api) => (
                          <li {...props} key={api.id}>
                            <Box>
                              <Typography variant="body2" fontWeight={600}>
                                {api.method} · {api.name}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {api.url}
                              </Typography>
                            </Box>
                          </li>
                        )}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label="RestBuilder API"
                            error={!!fieldErrors.resourceId}
                            helperText={
                              (fieldErrors.resourceId?.message as string) ??
                              (values.resource && !Number(values.resourceId)
                                ? `Legacy resource "${values.resource}" — pick a saved API`
                                : "The saved API this state calls")
                            }
                          />
                        )}
                      />

                      <KeyValueRows
                        title="Parameters"
                        hint='Query keys, "header.Name", or "$body" / "$url" / "$method". Values may use {{ $.path }} from the state input.'
                        rows={taskParameters}
                        onChange={(rows) =>
                          setField("parameters", rows, { shouldDirty: true })
                        }
                      />

                      <Grid container spacing={2}>
                        <Grid size={4}>
                          <FormTextField fullWidth name="inputPath" label="InputPath" placeholder="$" />
                        </Grid>
                        <Grid size={4}>
                          <FormTextField
                            fullWidth
                            name="resultPath"
                            label="ResultPath"
                            placeholder="$.taskResult"
                          />
                        </Grid>
                        <Grid size={4}>
                          <FormTextField fullWidth name="outputPath" label="OutputPath" placeholder="$" />
                        </Grid>
                      </Grid>

                      <Grid container spacing={2}>
                        <Grid size={4}>
                          <FormTextField
                            fullWidth
                            name="timeout"
                            label="Timeout (s)"
                            type="number"
                            placeholder="30"
                          />
                        </Grid>
                        <Grid size={4}>
                          <FormTextField
                            fullWidth
                            name="retryCount"
                            label="Retries"
                            type="number"
                            placeholder="0"
                          />
                        </Grid>
                        <Grid size={4}>
                          <FormTextField
                            fullWidth
                            name="retryBackoffMs"
                            label="Backoff (ms)"
                            type="number"
                            placeholder="1000"
                          />
                        </Grid>
                      </Grid>

                      <TextField
                        select
                        fullWidth
                        label="On error (Catch) go to"
                        value={(values.catchNext as string) ?? ""}
                        onChange={(e) =>
                          setField("catchNext", e.target.value, { shouldDirty: true })
                        }
                        helperText="When every retry fails, continue at this state instead of failing the run"
                      >
                        <MenuItem value="">
                          <em>Fail the execution</em>
                        </MenuItem>
                        {availableNodes.map((node) => (
                          <MenuItem key={node.id} value={node.id}>
                            {node.label}
                          </MenuItem>
                        ))}
                      </TextField>
                    </>
                  )}

                  {selectedType === "Choice" && (
                    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
                      <Box>
                        <Typography variant="subtitle2" fontWeight={600}>
                          Conditions
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Add unlimited conditions — each condition points at its own node and the
                          label is written on the arrow.
                        </Typography>
                      </Box>

                      {conditions.length === 0 && (
                        <Typography variant="caption" color="text.secondary">
                          No conditions yet. Add one to branch the workflow.
                        </Typography>
                      )}

                      {conditions.map((row, index) => (
                        <Box
                          key={index}
                          sx={{ display: "flex", gap: 1, alignItems: "flex-start" }}
                        >
                          <TextField
                            size="small"
                            fullWidth
                            label={`Condition ${index + 1}`}
                            placeholder='$.status eq "active"'
                            helperText="eq ne gt gte lt lte exists contains matches · or 'default'"
                            value={row.condition ?? ""}
                            onChange={(e) =>
                              updateCondition(index, { condition: e.target.value })
                            }
                          />
                          <TextField
                            select
                            size="small"
                            fullWidth
                            label="Target node"
                            value={row.targetNodeId ?? ""}
                            onChange={(e) =>
                              updateCondition(index, { targetNodeId: e.target.value })
                            }
                          >
                            {availableNodes.map((node) => (
                              <MenuItem key={node.id} value={node.id}>
                                {node.label}
                              </MenuItem>
                            ))}
                          </TextField>
                          <IconButton
                            size="small"
                            aria-label="Remove condition"
                            onClick={() =>
                              setConditions(
                                conditions.filter((_, i) => i !== index)
                              )
                            }
                            sx={{ mt: 0.5 }}
                          >
                            <Trash2 size={16} />
                          </IconButton>
                        </Box>
                      ))}

                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<Plus size={16} />}
                        sx={{ alignSelf: "flex-start" }}
                        onClick={() =>
                          setConditions([
                            ...conditions,
                            { condition: "", targetNodeId: "" },
                          ])
                        }
                      >
                        Add condition ({conditions.length})
                      </Button>

                      {availableNodes.length === 0 && (
                        <Typography variant="caption" color="text.secondary">
                          Drop another container first so a condition has somewhere to point.
                        </Typography>
                      )}
                    </Box>
                  )}

                  {selectedType === "Parallel" && (
                    <>
                      <FormTextField
                        fullWidth
                        name="branches"
                        label="Number of Branches"
                        type="number"
                        placeholder="2"
                        helperText="Number of parallel execution branches (2-10)"
                      />
                      <FormControl fullWidth>
                        <InputLabel id="parallel-targets-label">
                          Nodes to run
                        </InputLabel>
                        <Select
                          multiple
                          labelId="parallel-targets-label"
                          label="Nodes to run"
                          value={parallelTargets}
                          onChange={(e) =>
                            setField("targetNodeIds", e.target.value, {
                              shouldValidate: true,
                              shouldDirty: true,
                            })
                          }
                          renderValue={(selected) =>
                            (selected as string[])
                              .map(
                                (id) =>
                                  availableNodes.find((n) => n.id === id)?.label ??
                                  id
                              )
                              .join(", ")
                          }
                        >
                          {availableNodes
                            .filter((node) => node.type !== "Parallel")
                            .map((node) => (
                              <MenuItem key={node.id} value={node.id}>
                                {node.label}
                              </MenuItem>
                            ))}
                        </Select>
                        <FormHelperText>
                          {availableNodes.length === 0
                            ? "Drop other containers first — arrows are drawn automatically."
                            : "Selected nodes run in parallel — arrows are drawn automatically."}
                        </FormHelperText>
                      </FormControl>
                    </>
                  )}

                  {selectedType === "Map" && (
                    <>
                      <FormTextField
                        fullWidth
                        name="inputPath"
                        label="Input Path"
                        placeholder="$.items"
                        helperText="JSONPath to array that will be iterated"
                      />
                      <FormTextField
                        fullWidth
                        name="itemVariable"
                        label="Item Variable Name"
                        placeholder="item"
                        helperText="Variable name for each iteration item"
                      />
                      <FormTextField
                        fullWidth
                        name="resultPath"
                        label="Result Path"
                        placeholder="$"
                        helperText="Where the array of item results is written (default replaces the input)"
                      />
                      <TextField
                        select
                        fullWidth
                        label="Item processor starts at"
                        value={(values.iteratorStart as string) ?? ""}
                        onChange={(e) =>
                          setField("iteratorStart", e.target.value, {
                            shouldValidate: true,
                            shouldDirty: true,
                          })
                        }
                        error={!!fieldErrors.iteratorStart}
                        helperText={
                          (fieldErrors.iteratorStart?.message as string) ??
                          "Each item runs from this state until a state with no next; the Map's own arrow continues afterwards"
                        }
                      >
                        {availableNodes.map((node) => (
                          <MenuItem key={node.id} value={node.id}>
                            {node.label}
                          </MenuItem>
                        ))}
                      </TextField>
                    </>
                  )}

                  {selectedType === "Wait" && (
                    <>
                      <FormSelect
                        name="waitType"
                        label="Wait Type"
                        options={[
                          {
                            label: "Duration",
                            value: "duration",
                          },
                          {
                            label: "Timestamp",
                            value: "timestamp",
                          },
                          {
                            label: "Event",
                            value: "event",
                          },
                        ]}
                      />
                      {values.waitType === "duration" && (
                        <FormTextField
                          fullWidth
                          name="duration"
                          label="Duration"
                          placeholder="PT30S"
                          helperText="ISO 8601 duration (e.g., PT30S for 30 seconds)"
                        />
                      )}
                      {values.waitType === "timestamp" && (
                        <FormTextField
                          fullWidth
                          name="timestamp"
                          label="Timestamp"
                          type="datetime-local"
                          helperText="Specific date and time to wait until"
                        />
                      )}
                      {values.waitType === "event" && (
                        <FormTextField
                          fullWidth
                          name="eventName"
                          label="Event Name"
                          placeholder="OrderConfirmed"
                          helperText="Name of the event to wait for"
                        />
                      )}
                    </>
                  )}

                  {selectedType === "Fail" && (
                    <>
                      <FormTextField
                        fullWidth
                        name="error"
                        label="Error Code"
                        placeholder="ValidationError"
                        helperText="Error code or identifier"
                      />
                      <FormTextField
                        fullWidth
                        name="cause"
                        label="Cause (Optional)"
                        placeholder="Missing required field: email"
                        helperText="Detailed error message or cause"
                        multiline
                        rows={2}
                      />
                    </>
                  )}

                  {selectedType === "Pass" && (
                    <>
                      <TextField
                        fullWidth
                        multiline
                        minRows={3}
                        label="Result (optional)"
                        placeholder='{ "greeting": "Hello {{ $.name }}" }'
                        value={
                          typeof values.result === "string"
                            ? values.result
                            : values.result && Object.keys(values.result as object).length
                              ? JSON.stringify(values.result, null, 2)
                              : ""
                        }
                        onChange={(e) =>
                          setField("result", e.target.value, { shouldDirty: true })
                        }
                        helperText="JSON template; leave empty to pass the input through"
                      />
                      <FormTextField
                        fullWidth
                        name="resultPath"
                        label="Result Path"
                        placeholder="$"
                      />
                    </>
                  )}

                  {(selectedType === "Pass" ||
                    selectedType === "Succeed") && (
                    <Box
                      sx={{
                        p: 2,
                        borderRadius: 1,
                        bgcolor: "action.hover",
                        border: 1,
                        borderColor: "divider",
                      }}
                    >
                      <Typography variant="caption" color="text.secondary">
                        {selectedType === "Pass" &&
                          "Pass nodes forward input to output with optional transformation."}
                        {selectedType === "Succeed" &&
                          "Succeed nodes terminate the workflow successfully."}
                      </Typography>
                    </Box>
                  )}
                </Box>
              </Grid>

              {/* Right side - Preview */}
              <Grid size={{ xs: 12, md: 5 }}>
                <Box
                  sx={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 1,
                    position: "sticky",
                    top: 0,
                  }}
                >
                  <Typography
                    variant="caption"
                    fontWeight={600}
                    textTransform="uppercase"
                    color="text.secondary"
                  >
                    Preview
                  </Typography>
                  <NodePreview
                    type={selectedType}
                    label={label}
                    description={description}
                    config={getConfigForPreview()}
                  />

                  <Typography
                    variant="caption"
                    fontWeight={600}
                    textTransform="uppercase"
                    color="text.secondary"
                    sx={{ mt: 1 }}
                  >
                    JSON Schema
                  </Typography>
                  <Box
                    component="pre"
                    sx={{
                      m: 0,
                      p: 1.5,
                      borderRadius: 1.5,
                      bgcolor: "#0f172a",
                      color: "#e2e8f0",
                      fontFamily:
                        "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
                      fontSize: 11,
                      lineHeight: 1.6,
                      overflow: "auto",
                      maxHeight: 220,
                    }}
                  >
                    {JSON.stringify(buildNodeJson(allValues), null, 2)}
                  </Box>
                </Box>
              </Grid>
            </Grid>
          </DialogContent>

          <Divider />

          <DialogActions sx={{ p: 2.5, gap: 1 }}>
            <Button
              onClick={handleClose}
              color="inherit"
              disabled={formState.isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={formState.isSubmitting || !formState.isValid}
            >
              {formState.isSubmitting
                ? "Saving..."
                : mode === "add"
                ? "Add Node"
                : "Update Node"}
            </Button>
          </DialogActions>
        </form>
      </FormProvider>
    </Dialog>
  );
}
