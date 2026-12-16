"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Box,
  Button,
  Chip,
  IconButton,
  InputAdornment,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  TablePagination,
  TextField,
  Typography,
} from "@mui/material";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import HubIcon from "@mui/icons-material/Hub";
import SearchIcon from "@mui/icons-material/Search";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import { ColumnDef, Row } from "@tanstack/react-table";
import { toast } from "react-toastify";

import DataTable from "@/components/ui/table/DataTable";
import { useDeleteWithConfirm } from "@/hooks/useDeleteWithConfirm";
import useApiDesignerService from "@/services/apiServices/apiDesigner/useApiDesignerService";
import ApiMetaDialog, { type ApiMetaValues } from "./components/ApiMetaDialog";
import { API_TEMPLATES } from "./templates";
import type { ApiDefinition } from "./mediators/types";

function ActionCell({
  row,
  onEdit,
  onDelete,
}: {
  row: Row<ApiDefinition>;
  onEdit: (api: ApiDefinition) => void;
  onDelete: (id: string) => void;
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const router = useRouter();
  return (
    <>
      <IconButton size="small" onClick={(e) => setAnchor(e.currentTarget)} aria-label="API actions">
        <MoreVertIcon />
      </IconButton>
      <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
        <MenuItem
          onClick={() => {
            setAnchor(null);
            router.push(`/api-designer/${row.original.id}/designer`);
          }}
        >
          <ListItemIcon>
            <HubIcon fontSize="small" color="primary" />
          </ListItemIcon>
          <ListItemText>Open designer</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            setAnchor(null);
            onEdit(row.original);
          }}
        >
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit details</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            setAnchor(null);
            onDelete(row.original.id);
          }}
        >
          <ListItemIcon>
            <DeleteIcon fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText sx={{ color: "error.main" }}>Delete</ListItemText>
        </MenuItem>
      </Menu>
    </>
  );
}

/** Basic shape check for an imported `*.api.json` file. */
function parseImported(text: string): ApiDefinition {
  const data = JSON.parse(text) as ApiDefinition;
  const ok =
    data &&
    typeof data.name === "string" &&
    typeof data.context === "string" &&
    Array.isArray(data.resources) &&
    data.resources.every(
      (r) => typeof r.method === "string" && typeof r.uriTemplate === "string" && r.inSequence?.nodes && r.faultSequence?.nodes,
    );
  if (!ok) throw new Error("This file is not an API exported from the designer");
  return data;
}

export default function ApiDesignerListPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [dialog, setDialog] = useState<{ mode: "add" } | { mode: "edit"; api: ApiDefinition } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const {
    useGetApiDefinitions,
    useCreateApiDefinition,
    useUpdateApiDefinition,
    useDeleteApiDefinition,
  } = useApiDesignerService();
  const { data, isLoading, isRefetching, refetch } = useGetApiDefinitions({ page, pageSize: rowsPerPage, search });
  const { mutateAsync: createApi, isPending: isCreating } = useCreateApiDefinition();
  const { mutateAsync: updateApi, isPending: isUpdating } = useUpdateApiDefinition();
  const { mutateAsync: deleteApi } = useDeleteApiDefinition();
  const handleDelete = useDeleteWithConfirm(deleteApi, { entityName: "API", onDeleted: refetch });

  const dialogInitial = useMemo<Partial<ApiMetaValues> | undefined>(
    () =>
      dialog?.mode === "edit"
        ? {
            name: dialog.api.name,
            description: dialog.api.description,
            context: dialog.api.context,
            version: dialog.api.version,
            status: dialog.api.status,
          }
        : undefined,
    [dialog],
  );

  const handleSubmit = async ({ templateId, ...values }: ApiMetaValues) => {
    try {
      if (dialog?.mode === "edit") {
        await updateApi({ id: dialog.api.id, payload: values });
        toast.success("API updated");
        setDialog(null);
      } else {
        const template = API_TEMPLATES.find((t) => t.id === templateId) ?? API_TEMPLATES[0];
        const created = await createApi({ ...values, resources: template.build() });
        setDialog(null);
        router.push(`/api-designer/${created.id}/designer`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save the API");
    }
  };

  const handleImport = async (file: File) => {
    try {
      const imported = parseImported(await file.text());
      const created = await createApi({
        name: `${imported.name} (imported)`,
        description: imported.description ?? "",
        context: imported.context,
        version: imported.version ?? "1.0.0",
        status: "draft",
        resources: imported.resources,
      });
      toast.success("API imported");
      router.push(`/api-designer/${created.id}/designer`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Import failed");
    }
  };

  const columns: ColumnDef<ApiDefinition>[] = [
    {
      accessorKey: "name",
      header: "Name",
      cell: (info) => (
        <Box>
          <Typography variant="body2" fontWeight={600}>
            {info.row.original.name}
          </Typography>
          {info.row.original.description && (
            <Typography variant="caption" color="text.secondary">
              {info.row.original.description}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      accessorKey: "context",
      header: "Context",
      cell: (info) => <code>{info.getValue() as string}</code>,
    },
    { accessorKey: "version", header: "Version" },
    {
      id: "resources",
      header: "Resources",
      cell: ({ row }) => <Chip size="small" label={row.original.resources.length} sx={{ fontWeight: 700 }} />,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: (info) => (
        <Chip
          size="small"
          variant="outlined"
          label={info.getValue() as string}
          color={info.getValue() === "published" ? "success" : "warning"}
        />
      ),
    },
    {
      accessorKey: "updatedAt",
      header: "Updated",
      cell: (info) => new Date(info.getValue() as string).toLocaleString(),
    },
    {
      header: "Actions",
      cell: ({ row }) => (
        <ActionCell row={row} onDelete={handleDelete} onEdit={(api) => setDialog({ mode: "edit", api })} />
      ),
    },
  ];

  return (
    <Paper sx={{ p: 2 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2, gap: 1 }}>
        <Box>
          <Typography variant="h6">API Designer</Typography>
          <Typography variant="caption" color="text.secondary">
            Build APIs from resources and drag-and-drop mediation flows
          </Typography>
        </Box>
        <Box sx={{ display: "flex", gap: 1 }}>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleImport(file);
              e.target.value = "";
            }}
          />
          <Button variant="outlined" startIcon={<UploadFileIcon />} onClick={() => fileInput.current?.click()}>
            Import JSON
          </Button>
          <Button variant="contained" startIcon={<HubIcon />} onClick={() => setDialog({ mode: "add" })}>
            New API
          </Button>
        </Box>
      </Box>

      <Box sx={{ mb: 2, display: "flex", gap: 1, maxWidth: 420 }}>
        <TextField
          size="small"
          fullWidth
          placeholder="Search by name or context…"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              setSearch(searchInput);
              setPage(1);
            }
          }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
        <Button
          variant="outlined"
          onClick={() => {
            setSearch(searchInput);
            setPage(1);
          }}
        >
          Search
        </Button>
      </Box>

      <DataTable isLoading={isLoading || isRefetching} data={data?.items ?? []} columns={columns} refetchData={refetch} />

      <TablePagination
        component="div"
        count={data?.total ?? 0}
        page={page - 1}
        onPageChange={(_, p) => setPage(p + 1)}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={(e) => {
          setRowsPerPage(+e.target.value);
          setPage(1);
        }}
      />

      <ApiMetaDialog
        open={!!dialog}
        mode={dialog?.mode ?? "add"}
        initial={dialogInitial}
        saving={isCreating || isUpdating}
        onClose={() => setDialog(null)}
        onSubmit={handleSubmit}
      />
    </Paper>
  );
}
