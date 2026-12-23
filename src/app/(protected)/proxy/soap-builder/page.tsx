"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Box,
  Button,
  Chip,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Typography,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import { ColumnDef } from "@tanstack/react-table";
import { routes } from "@/app/routes.generated";
import DataTable from "@/components/ui/table/DataTable";
import { useDeleteWithConfirm } from "@/hooks/useDeleteWithConfirm";
import useCoreApiService from "@/services/apiServices/core/useCoreApiService";
import { SoapApiBuilderModel } from "@/services/apiServices/core/interface/soapApiBuilderModel";

/** The core API has returned audit fields in both snake_Case and camelCase; read whichever is present. */
const pick = (row: SoapApiBuilderModel, ...keys: string[]) => {
  const record = row as unknown as Record<string, unknown>;
  return keys.map((key) => record[key]).find((value) => value != null);
};

const formatDate = (value: unknown) =>
  !value || value === "0001-01-01T00:00:00"
    ? "-"
    : new Date(String(value)).toLocaleDateString("en-CA");

function SoapBuilderActionCell({
  id,
  onDelete,
}: {
  id: number;
  onDelete: (id: number) => void;
}) {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const close = () => setAnchorEl(null);

  return (
    <>
      <IconButton size="small" onClick={(e) => setAnchorEl(e.currentTarget)}>
        <MoreVertIcon />
      </IconButton>
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={close}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <MenuItem
          component={Link}
          href={routes["(protected)"].proxy["soap-builder"].edit.index + id}
          onClick={close}
        >
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            close();
            onDelete(id);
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

export default function SoapApiBuilderList() {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const { useGetSoapApiBuilders, useDeleteSoapApiBuilder } = useCoreApiService();

  const {
    data: soapApiList,
    isLoading,
    isFetching,
    refetch,
  } = useGetSoapApiBuilders({ page: page + 1, pageSize: rowsPerPage });

  const { mutateAsync } = useDeleteSoapApiBuilder();
  const handleDelete = useDeleteWithConfirm(mutateAsync, {
    entityName: "SOAP API",
    onDeleted: refetch,
  });

  const columns = useMemo<ColumnDef<SoapApiBuilderModel>[]>(
    () => [
      { header: "Name", accessorKey: "name" },
      {
        header: "Endpoint",
        accessorKey: "endpoint",
        cell: (info) => (
          <Typography variant="body2" sx={{ wordBreak: "break-all" }}>
            {(info.getValue() as string) || "-"}
          </Typography>
        ),
      },
      {
        header: "Operation",
        accessorKey: "operation",
        cell: (info) => (info.getValue() as string) || "-",
      },
      {
        header: "Version",
        accessorKey: "soapVersion",
        cell: (info) => (
          <Chip
            size="small"
            color={info.getValue() === "1.2" ? "secondary" : "primary"}
            label={`SOAP ${info.getValue() ?? "1.1"}`}
          />
        ),
      },
      {
        header: "Status",
        accessorFn: (row) => Boolean(pick(row, "deleted_Status", "isDeleted")),
        cell: (info) =>
          info.getValue() ? (
            <Chip variant="outlined" color="error" label="Deleted" />
          ) : (
            <Chip variant="outlined" color="success" label="Active" />
          ),
      },
      {
        header: "Created By",
        accessorFn: (row) => pick(row, "created_By", "createdBy") ?? "-",
      },
      {
        header: "Created Date",
        accessorFn: (row) => formatDate(pick(row, "created_date", "createdDate")),
      },
      {
        header: "Updated By",
        accessorFn: (row) => pick(row, "updated_By", "updatedBy") ?? "-",
      },
      {
        header: "Updated Date",
        accessorFn: (row) => formatDate(pick(row, "updated_Date", "updatedDate")),
      },
      {
        header: "Action",
        cell: ({ row }) => (
          <SoapBuilderActionCell id={row.original.id} onDelete={handleDelete} />
        ),
      },
    ],
    [handleDelete],
  );

  return (
    <Paper sx={{ width: "100%", overflow: "hidden", padding: 2 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 2 }}>
        <Typography variant="h6" gutterBottom>
          Soap Api Builder
        </Typography>
        <Link href={routes["(protected)"].proxy["soap-builder"].add.index}>
          <Button variant="contained" color="primary">
            Add Soap Api
          </Button>
        </Link>
      </Box>

      <DataTable
        isLoading={isLoading || isFetching}
        columns={columns}
        refetchData={refetch}
        data={soapApiList?.data.items || []}
        paginationConfig={{
          page,
          rowsPerPage,
          totalCount: soapApiList?.data.totalCount ?? 0,
          handlePageChange: (_, newPage) => setPage(newPage),
          handleRowsPerPageChange: (event) => {
            setRowsPerPage(parseInt(event.target.value, 10));
            setPage(0);
          },
        }}
      />
    </Paper>
  );
}
