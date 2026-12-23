"use client";

import { Box, Stack, Tooltip, Typography } from "@mui/material";
import { MEDIATORS, MEDIATOR_ORDER, type MediatorMeta } from "../mediators/catalog";
import type { MediatorKind } from "../mediators/types";

/** drag-and-drop payload type for mediators */
export const MEDIATOR_DND_TYPE = "application/x-api-mediator";

const GROUPS: MediatorMeta["group"][] = ["Core", "Transform", "Flow", "Integrate"];

export default function MediatorPalette() {
  const onDragStart = (event: React.DragEvent, kind: MediatorKind) => {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData(MEDIATOR_DND_TYPE, kind);
  };

  return (
    <Box>
      <Typography variant="subtitle2" fontWeight={700}>
        Mediators
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>
        Drag onto the canvas, then connect the arrows
      </Typography>
      {GROUPS.map((group) => (
        <Box key={group} sx={{ mb: 1.5 }}>
          <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 2 }}>
            {group}
          </Typography>
          <Stack spacing={0.75}>
            {MEDIATOR_ORDER.filter((kind) => MEDIATORS[kind].group === group).map((kind) => {
              const meta = MEDIATORS[kind];
              const Icon = meta.icon;
              return (
                <Tooltip key={kind} title={meta.tagline} placement="right">
                  <Box
                    draggable
                    onDragStart={(e) => onDragStart(e, kind)}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1,
                      px: 1,
                      py: 0.75,
                      borderRadius: 1.5,
                      border: 1,
                      borderColor: meta.colors.border,
                      bgcolor: meta.colors.bg,
                      cursor: "grab",
                      "&:hover": { borderColor: meta.colors.accent },
                    }}
                  >
                    <Box
                      sx={{
                        width: 22,
                        height: 22,
                        borderRadius: 1,
                        bgcolor: meta.colors.accent,
                        color: "#fff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={13} />
                    </Box>
                    <Typography variant="body2" fontWeight={600} sx={{ color: meta.colors.text }}>
                      {meta.label}
                    </Typography>
                  </Box>
                </Tooltip>
              );
            })}
          </Stack>
        </Box>
      ))}
    </Box>
  );
}
