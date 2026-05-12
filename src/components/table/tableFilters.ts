import type { Row } from "@tanstack/react-table";

export const STRING_FILTER_OPS = ["contains", "equals", "notContains", "startsWith", "endsWith"] as const;
export type StringFilterOp = (typeof STRING_FILTER_OPS)[number];

export const NUMBER_FILTER_OPS = ["eq", "gt", "gte", "lt", "lte"] as const;
export type NumberFilterOp = (typeof NUMBER_FILTER_OPS)[number];

export type ColumnFilterValue =
  | { type: "string"; op: StringFilterOp; value: string }
  | { type: "number"; op: NumberFilterOp; value: number | null }
  | { type: "boolean"; op: "is"; value: boolean | null };

export const isColumnFilterValue = (value: unknown): value is ColumnFilterValue => {
  if (value == null || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;

  if (v.type === "string") {
    return typeof v.value === "string" && typeof v.op === "string";
  }

  if (v.type === "number") {
    return (typeof v.value === "number" || v.value == null) && typeof v.op === "string";
  }

  if (v.type === "boolean") {
    return (typeof v.value === "boolean" || v.value == null) && v.op === "is";
  }

  return false;
};

export const inferInitialFilterValue = (inferredType: "number" | "boolean" | "string"): ColumnFilterValue => {
  if (inferredType === "number") return { type: "number", op: "gt", value: null };
  if (inferredType === "boolean") return { type: "boolean", op: "is", value: null };
  return { type: "string", op: "contains", value: "" };
};

export function columnFilterFn<TData extends Record<string, unknown>>(
  row: Row<TData>,
  columnId: string,
  filterValue: ColumnFilterValue,
) {
  const raw = row.getValue(columnId);

  if (filterValue.type === "string") {
    const hay = String(raw ?? "").toLowerCase();
    const needle = String(filterValue.value ?? "").toLowerCase();
    if (needle.length === 0) return true;

    if (filterValue.op === "contains") return hay.includes(needle);
    if (filterValue.op === "notContains") return !hay.includes(needle);
    if (filterValue.op === "equals") return hay === needle;
    if (filterValue.op === "startsWith") return hay.startsWith(needle);
    if (filterValue.op === "endsWith") return hay.endsWith(needle);
    return true;
  }

  if (filterValue.type === "number") {
    const num = Number(raw);
    if (!Number.isFinite(num)) return false;
    if (filterValue.value == null) return true;

    if (filterValue.op === "eq") return num === filterValue.value;
    if (filterValue.op === "gt") return num > filterValue.value;
    if (filterValue.op === "gte") return num >= filterValue.value;
    if (filterValue.op === "lt") return num < filterValue.value;
    if (filterValue.op === "lte") return num <= filterValue.value;
    return true;
  }

  const bool = Boolean(raw);
  if (filterValue.value == null) return true;
  return bool === filterValue.value;
}
