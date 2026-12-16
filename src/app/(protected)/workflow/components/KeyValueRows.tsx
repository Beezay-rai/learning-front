"use client";

import { Box, Button, IconButton, TextField, Typography } from "@mui/material";
import { Plus, Trash2 } from "lucide-react";
import type { KeyValueRow } from "../schemas/nodeSchema";

interface KeyValueRowsProps {
  title: string;
  hint?: string;
  rows: KeyValueRow[];
  onChange: (rows: KeyValueRow[]) => void;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
}

/** Small editable key/value list used by Task parameters and mediator forms. */
export default function KeyValueRows({
  title,
  hint,
  rows,
  onChange,
  keyPlaceholder = "key",
  valuePlaceholder = "{{ $.value }}",
}: KeyValueRowsProps) {
  const update = (index: number, patch: Partial<KeyValueRow>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      <Box>
        <Typography variant="subtitle2" fontWeight={600}>
          {title}
        </Typography>
        {hint && (
          <Typography variant="caption" color="text.secondary">
            {hint}
          </Typography>
        )}
      </Box>

      {rows.map((row, index) => (
        <Box key={index} sx={{ display: "flex", gap: 1, alignItems: "center" }}>
          <TextField
            size="small"
            sx={{ flex: 2 }}
            placeholder={keyPlaceholder}
            value={row.key}
            onChange={(e) => update(index, { key: e.target.value })}
          />
          <TextField
            size="small"
            sx={{ flex: 3 }}
            placeholder={valuePlaceholder}
            value={row.value}
            onChange={(e) => update(index, { value: e.target.value })}
          />
          <IconButton
            size="small"
            aria-label={`Remove ${title} row`}
            onClick={() => onChange(rows.filter((_, i) => i !== index))}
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
        onClick={() => onChange([...rows, { key: "", value: "" }])}
      >
        Add row
      </Button>
    </Box>
  );
}
