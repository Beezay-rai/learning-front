"use client";
import { CircularProgress } from "@mui/material";
import NotFound from "@/app/(protected)/not-found";

interface EntityLoaderProps<T> {
  isLoading: boolean;
  data: T | null | undefined;
  children: (data: T) => React.ReactNode;
}

/** Spinner while loading, NotFound when there is no data, otherwise renders children(data). */
export default function EntityLoader<T>({
  isLoading,
  data,
  children,
}: EntityLoaderProps<T>) {
  if (isLoading) return <CircularProgress size={24} />;
  if (data === null || data === undefined) return <NotFound />;
  return <>{children(data)}</>;
}
