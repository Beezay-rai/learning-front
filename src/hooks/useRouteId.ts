"use client";
import { useParams } from "next/navigation";

/** Reads a numeric dynamic route segment (default `[id]`). Returns 0 when missing or invalid. */
export function useRouteId(param = "id"): number {
  const params = useParams();
  const value = Number(params?.[param]);
  return Number.isFinite(value) && value > 0 ? value : 0;
}
