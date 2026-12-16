"use client";

import { useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { Download } from "lucide-react";

export type PreviewFormat = "json" | "xml";

interface DocumentPreviewDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  /** Rendered on demand for the chosen format */
  render: (format: PreviewFormat) => string;
  /** When set, a Download button saves the current format as `<fileName>.<ext>` */
  fileName?: string;
  /** Extra content under the code block, e.g. validation issues */
  footer?: React.ReactNode;
}

export function downloadText(text: string, fileName: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

/** JSON / XML document preview shared by the workflow builder and the API designer. */
export default function DocumentPreviewDialog({
  open,
  onClose,
  title,
  subtitle,
  render,
  fileName,
  footer,
}: DocumentPreviewDialogProps) {
  const [format, setFormat] = useState<PreviewFormat>("json");
  const text = open ? render(format) : "";

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2 }}>
        <Box>
          <Typography variant="h6" fontWeight={600}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="caption" color="text.secondary">
              {subtitle}
            </Typography>
          )}
        </Box>
        <ToggleButtonGroup
          size="small"
          exclusive
          value={format}
          onChange={(_, value: PreviewFormat | null) => value && setFormat(value)}
        >
          <ToggleButton value="json">JSON</ToggleButton>
          <ToggleButton value="xml">XML</ToggleButton>
        </ToggleButtonGroup>
      </DialogTitle>

      <Divider />

      <DialogContent>
        <Box
          component="pre"
          sx={{
            m: 0,
            p: 2,
            borderRadius: 1.5,
            bgcolor: "#0f172a",
            color: "#e2e8f0",
            fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
            fontSize: 12,
            lineHeight: 1.6,
            overflow: "auto",
            maxHeight: "60vh",
          }}
        >
          {text}
        </Box>
        {footer}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        {fileName && (
          <Button
            startIcon={<Download size={16} />}
            onClick={() =>
              downloadText(
                text,
                `${fileName}.${format}`,
                format === "json" ? "application/json" : "application/xml",
              )
            }
          >
            Download {format.toUpperCase()}
          </Button>
        )}
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
