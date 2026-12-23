"use client";

import { useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItemButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { methodColorMap } from "@/common/constants/HttpMethodColor";
import type { HttpMethod } from "@/common/types/httpmethod";
import type { ApiResource } from "../mediators/types";

const METHODS: HttpMethod[] = ["GET", "POST", "PUT", "PATCH", "DELETE"];

interface ResourceListProps {
  context: string;
  resources: ApiResource[];
  selectedId?: string;
  onSelect: (id: string) => void;
  onAdd: (method: HttpMethod, uriTemplate: string) => void;
  onUpdate: (id: string, patch: Pick<ApiResource, "method" | "uriTemplate">) => void;
  onDelete: (id: string) => void;
}

type Draft = { id?: string; method: HttpMethod; uriTemplate: string };

const validTemplate = (t: string) => /^\/([\w\-.~]*|\{\w+\}|\*)(\/([\w\-.~]+|\{\w+\}|\*))*$/.test(t);

export default function ResourceList({
  context,
  resources,
  selectedId,
  onSelect,
  onAdd,
  onUpdate,
  onDelete,
}: ResourceListProps) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const duplicate =
    !!draft &&
    resources.some(
      (r) => r.id !== draft.id && r.method === draft.method && r.uriTemplate === draft.uriTemplate,
    );
  const valid = !!draft && validTemplate(draft.uriTemplate) && !duplicate;

  const save = () => {
    if (!draft || !valid) return;
    if (draft.id) onUpdate(draft.id, { method: draft.method, uriTemplate: draft.uriTemplate });
    else onAdd(draft.method, draft.uriTemplate);
    setDraft(null);
  };

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", mb: 0.5 }}>
        <Typography variant="subtitle2" fontWeight={700} sx={{ flex: 1 }}>
          Resources
        </Typography>
        <Tooltip title="Add resource">
          <IconButton size="small" onClick={() => setDraft({ method: "GET", uriTemplate: "/" })}>
            <Plus size={16} />
          </IconButton>
        </Tooltip>
      </Box>
      <List dense disablePadding>
        {resources.map((r) => (
          <ListItemButton
            key={r.id}
            selected={r.id === selectedId}
            onClick={() => onSelect(r.id)}
            sx={{ borderRadius: 1, gap: 1, pr: 0.5 }}
          >
            <Typography
              variant="caption"
              fontWeight={800}
              sx={{ color: methodColorMap[r.method], minWidth: 44 }}
            >
              {r.method}
            </Typography>
            <Typography variant="body2" sx={{ flex: 1, fontFamily: "monospace", wordBreak: "break-all" }}>
              {r.uriTemplate}
            </Typography>
            <IconButton
              size="small"
              aria-label="Edit resource"
              onClick={(e) => {
                e.stopPropagation();
                setDraft({ id: r.id, method: r.method, uriTemplate: r.uriTemplate });
              }}
            >
              <Pencil size={13} />
            </IconButton>
            <IconButton
              size="small"
              aria-label="Delete resource"
              disabled={resources.length <= 1}
              onClick={(e) => {
                e.stopPropagation();
                onDelete(r.id);
              }}
            >
              <Trash2 size={13} />
            </IconButton>
          </ListItemButton>
        ))}
      </List>

      <Dialog open={!!draft} onClose={() => setDraft(null)} maxWidth="xs" fullWidth>
        <DialogTitle>{draft?.id ? "Edit resource" : "Add resource"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              select
              label="Method"
              value={draft?.method ?? "GET"}
              onChange={(e) => setDraft((d) => d && { ...d, method: e.target.value as HttpMethod })}
            >
              {METHODS.map((m) => (
                <MenuItem key={m} value={m}>
                  {m}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="URI template"
              value={draft?.uriTemplate ?? ""}
              onChange={(e) => setDraft((d) => d && { ...d, uriTemplate: e.target.value })}
              error={!!draft && !valid}
              helperText={
                duplicate
                  ? "This method and path already exist"
                  : `e.g. /{id} or /items/* — served at ${context}${draft?.uriTemplate ?? ""}`
              }
              onKeyDown={(e) => e.key === "Enter" && save()}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDraft(null)}>Cancel</Button>
          <Button variant="contained" disabled={!valid} onClick={save}>
            {draft?.id ? "Save" : "Add"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
