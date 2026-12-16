"use client";

import {
    Box,
    IconButton,
    Tooltip,
    Typography,
} from "@mui/material";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";


// ─── Sub-components ───────────────────────────────────────────────────

export function HeadersTable({
    headers,
    onCopy,
    label,
    emptyMessage,
}: {
    headers: Record<string, string>;
    onCopy: (text: string) => void;
    label: string;
    emptyMessage: string;
}) {
    const entries = Object.entries(headers);

    if (entries.length === 0) {
        return (
            <Box p={3} display="flex" alignItems="center" justifyContent="center" height="100%">
                <Typography variant="body2" color="text.secondary">{emptyMessage}</Typography>
            </Box>
        );
    }

    return (
        <Box p={0}>
            <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                px={2}
                py={1}
                bgcolor="action.hover"
                borderBottom="1px solid"
                borderColor="divider"
            >
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                    {label} ({entries.length})
                </Typography>
                <Tooltip title="Copy all as JSON">
                    <IconButton size="small" onClick={() => onCopy(JSON.stringify(headers, null, 2))}>
                        <ContentCopyIcon fontSize="small" />
                    </IconButton>
                </Tooltip>
            </Box>
            {entries.map(([key, value]) => (
                <Box
                    key={key}
                    sx={{
                        display: "grid",
                        gridTemplateColumns: "200px 1fr",
                        borderBottom: "1px solid",
                        borderColor: "divider",
                        "&:hover": { bgcolor: "action.hover" },
                        transition: "background-color 0.15s",
                    }}
                >
                    <Typography
                        variant="caption"
                        fontWeight={600}
                        sx={{
                            px: 2,
                            py: 0.75,
                            color: "primary.main",
                            fontFamily: "'Fira Code', monospace",
                            fontSize: "0.75rem",
                            borderRight: "1px solid",
                            borderColor: "divider",
                            wordBreak: "break-all",
                        }}
                    >
                        {key}
                    </Typography>
                    <Typography
                        variant="caption"
                        sx={{
                            px: 2,
                            py: 0.75,
                            fontFamily: "'Fira Code', monospace",
                            fontSize: "0.75rem",
                            wordBreak: "break-all",
                            color: "text.primary",
                        }}
                    >
                        {value}
                    </Typography>
                </Box>
            ))}
        </Box>
    );
}

export function CodeBlock({
    content,
    onCopy,
    emptyMessage,
    isError,
}: {
    content: string;
    onCopy: (text: string) => void;
    emptyMessage: string;
    isError?: boolean;
}) {
    if (!content) {
        return (
            <Box p={3} display="flex" alignItems="center" justifyContent="center" height="100%">
                <Typography variant="body2" color="text.secondary">{emptyMessage}</Typography>
            </Box>
        );
    }

    return (
        <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
            <Box
                display="flex"
                justifyContent="flex-end"
                px={2}
                py={0.5}
                bgcolor="#0f172a"
                borderBottom="1px solid #334155"
            >
                <Tooltip title="Copy">
                    <IconButton size="small" onClick={() => onCopy(content)} sx={{ color: "#94a3b8" }}>
                        <ContentCopyIcon fontSize="small" />
                    </IconButton>
                </Tooltip>
            </Box>
            <Box
                component="pre"
                sx={{
                    flex: 1,
                    m: 0,
                    p: 2,
                    bgcolor: "#1e293b",
                    color: isError ? "#fca5a5" : "#e2e8f0",
                    fontFamily: "'Fira Code', monospace",
                    fontSize: "0.8rem",
                    lineHeight: 1.7,
                    overflow: "auto",
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-all",
                }}
            >
                {content}
            </Box>
        </Box>
    );
}
