"use client";

import {
  Paper,
  Typography,
  Button,
  Box,
  IconButton,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  TablePagination,
  Chip,
  TextField,
  InputAdornment,
} from "@mui/material";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import SearchIcon from "@mui/icons-material/Search";
import HistoryIcon from "@mui/icons-material/History";
import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import WorkflowMetaDialog from "./components/WorkflowMetaDialog";
import { ColumnDef, Row } from "@tanstack/react-table";
import { useRouter } from "next/navigation";

import DataTable from "@/components/ui/table/DataTable";
import { useDeleteWithConfirm } from "@/hooks/useDeleteWithConfirm";
import { routes } from "@/app/routes.generated";
import useWorkflowService, {
  Workflow,
  WorkflowRequest,
  WorkflowStatus,
} from "@/services/apiServices/workflow/useWorkflowService";

/* ── Status chip ──────────────────────────────────────────────────────────── */
const STATUS_COLOR: Record<WorkflowStatus, "success" | "default" | "warning"> =
  {
    active: "success",
    inactive: "default",
    draft: "warning",
  };

function StatusChip({ status }: { status: WorkflowStatus }) {
  return (
    <Chip
      label={status.charAt(0).toUpperCase() + status.slice(1)}
      color={STATUS_COLOR[status]}
      size="small"
      variant="outlined"
    />
  );
}

/* ── Row action menu ──────────────────────────────────────────────────────── */
function WorkflowActionCell({
  row,
  onDelete,
  onEdit,
}: {
  row: Row<Workflow>;
  onDelete: (id: string) => void;
  onEdit: (workflow: Workflow) => void;
}) {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);
  const router = useRouter();

  return (
    <>
      <IconButton size="small" onClick={(e) => setAnchorEl(e.currentTarget)}>
        <MoreVertIcon />
      </IconButton>

      <Menu anchorEl={anchorEl} open={open} onClose={() => setAnchorEl(null)}>
        {/* Open Builder */}
        <MenuItem
          onClick={() => {
            setAnchorEl(null);
            router.push(
              `${routes["(protected)"].workflow.index}${row.original.id}/builder`,
            );
          }}
        >
          <ListItemIcon>
            <AccountTreeIcon fontSize="small" color="primary" />
          </ListItemIcon>
          <ListItemText>Open Builder</ListItemText>
        </MenuItem>

        {/* Executions */}
        <MenuItem
          onClick={() => {
            setAnchorEl(null);
            router.push(`/workflow/${row.original.id}/executions`);
          }}
        >
          <ListItemIcon>
            <HistoryIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Executions</ListItemText>
        </MenuItem>

        {/* Edit details */}
        <MenuItem
          onClick={() => {
            setAnchorEl(null);
            onEdit(row.original);
          }}
        >
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit details</ListItemText>
        </MenuItem>

        {/* Delete */}
        <MenuItem
          onClick={() => {
            setAnchorEl(null);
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

/* ── Page ─────────────────────────────────────────────────────────────────── */
export default function WorkflowListPage() {
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");

  const { useGetWorkflows, useDeleteWorkflow, useCreateWorkflow, useUpdateWorkflow } =
    useWorkflowService();
  const router = useRouter();
  const { mutateAsync: createWorkflow, isPending: isCreating } = useCreateWorkflow();
  const { mutateAsync: updateWorkflow, isPending: isUpdating } = useUpdateWorkflow();
  const [dialog, setDialog] = useState<
    { mode: "add" } | { mode: "edit"; workflow: Workflow } | null
  >(null);
  const dialogInitial = useMemo<Partial<WorkflowRequest> | undefined>(
    () =>
      dialog?.mode === "edit"
        ? {
            name: dialog.workflow.name,
            description: dialog.workflow.description,
            status: dialog.workflow.status,
            comment: dialog.workflow.comment ?? "",
          }
        : undefined,
    [dialog],
  );

  const handleDialogSubmit = async (values: WorkflowRequest) => {
    try {
      if (dialog?.mode === "edit") {
        await updateWorkflow({ id: dialog.workflow.id, payload: values });
        toast.success("Workflow updated");
        setDialog(null);
      } else {
        const created = await createWorkflow(values);
        setDialog(null);
        router.push(`/workflow/${created.id}/builder`);
      }
    } catch {
      toast.error("Could not save the workflow");
    }
  };

  const {
    data: workflowData,
    isLoading,
    isRefetching,
    refetch,
  } = useGetWorkflows({ page, pageSize: rowsPerPage, search });

  const { mutateAsync: deleteWorkflow } = useDeleteWorkflow();

  const handleDelete = useDeleteWithConfirm(deleteWorkflow, {
    entityName: "Workflow",
    onDeleted: refetch,
  });

  const handleSearch = () => {
    setSearch(searchInput);
    setPage(1);
  };

  const columns: ColumnDef<Workflow>[] = [
    {
      accessorKey: "name",
      header: "Name",
      cell: (info) => (
        <Box>
          <Typography variant="body2" fontWeight={600}>
            {info.getValue() as string}
          </Typography>
          {(info.row.original.comment ?? "").length > 0 && (
            <Typography variant="caption" color="text.secondary">
              {info.row.original.comment}
            </Typography>
          )}
        </Box>
      ),
    },
    { accessorKey: "description", header: "Description" },
    {
      accessorKey: "status",
      header: "Status",
      cell: (info) => <StatusChip status={info.getValue() as WorkflowStatus} />,
    },
    {
      accessorKey: "stateCount",
      header: "States",
      cell: (info) => (
        <Chip
          label={info.getValue() as number}
          size="small"
          sx={{ fontWeight: 700, minWidth: 36 }}
        />
      ),
    },
    {
      accessorKey: "createdAt",
      header: "Created",
      cell: (info) =>
        new Date(info.getValue() as string).toLocaleDateString("en-CA"),
    },
    {
      accessorKey: "updatedAt",
      header: "Updated",
      cell: (info) =>
        new Date(info.getValue() as string).toLocaleString("en-CA", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        }),
    },
    {
      header: "Actions",
      cell: ({ row }) => (
        <WorkflowActionCell
          row={row}
          onDelete={handleDelete}
          onEdit={(workflow) => setDialog({ mode: "edit", workflow })}
        />
      ),
    },
  ];

  return (
    <Paper sx={{ p: 2 }}>
      {/* Header */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 2,
        }}
      >
        <Box>
          <Typography variant="h6">State Machines</Typography>
          <Typography variant="caption" color="text.secondary">
            Visual workflow orchestration — powered by FlowX
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AccountTreeIcon />}
          onClick={() => setDialog({ mode: "add" })}
        >
          Create Workflow
        </Button>
      </Box>

      {/* Search bar */}
      <Box sx={{ mb: 2, display: "flex", gap: 1, maxWidth: 420 }}>
        <TextField
          size="small"
          fullWidth
          placeholder="Search workflows…"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
        <Button variant="outlined" onClick={handleSearch}>
          Search
        </Button>
      </Box>

      {/* Table */}
      <DataTable
        isLoading={isLoading || isRefetching}
        data={workflowData?.items ?? []}
        columns={columns}
        refetchData={refetch}
      />

      <TablePagination
        component="div"
        count={workflowData?.total ?? 0}
        page={page - 1}
        onPageChange={(_, p) => setPage(p + 1)}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={(e) => {
          setRowsPerPage(+e.target.value);
          setPage(1);
        }}
      />

      <WorkflowMetaDialog
        open={!!dialog}
        mode={dialog?.mode ?? "add"}
        initial={dialogInitial}
        saving={isCreating || isUpdating}
        onClose={() => setDialog(null)}
        onSubmit={handleDialogSubmit}
      />
    </Paper>
  );
}
