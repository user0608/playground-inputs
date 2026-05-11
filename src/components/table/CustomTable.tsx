import { type DragEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import type { IconType } from "react-icons";
import { MdDragIndicator, MdFilterList, MdMoreVert, MdRefresh, MdSort, MdTune } from "react-icons/md";
import {
  aggregationFns,
  type AggregationFn,
  type RowSelectionState,
  type ColumnFiltersState,
  type ColumnDef,
  type ColumnOrderState,
  type ExpandedState,
  type GroupingState,
  type PaginationState,
  type SortingState,
  type VisibilityState,
  flexRender,
  getCoreRowModel,
  getExpandedRowModel,
  getFilteredRowModel,
  getGroupedRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { createLocalStorageAsyncStateStore, type AsyncStateStore } from "./asyncStateStore";
import { PaginationRangeInput, type PaginationRangeData } from "./PaginationRangeInput";
import type { CustomTableController } from "./customTableController";

type BuiltInAggregation = "sum" | "min" | "max" | "mean" | "median" | "unique" | "uniqueCount" | "count";
type TableAggregation = BuiltInAggregation | AggregationFn<unknown>;

type CustomColumn<TData> = {
  id?: string;
  accessorKey?: Extract<keyof TData, string>;
  header: ReactNode;
  columns?: CustomColumn<TData>[];
  cell?: (value: unknown, row: TData) => ReactNode;
  aggregatedCell?: (value: unknown) => ReactNode;
  aggregationFn?: TableAggregation;
  enableGrouping?: boolean;
  enableSorting?: boolean;
  enableHiding?: boolean;
  size?: number;
};

const renderHeaderLabel = (header: ReactNode, fallback: string) => {
  if (typeof header === "string") return header;
  if (typeof header === "number") return String(header);
  return fallback;
};

type CustomTableProps<TData extends Record<string, unknown>> = {
  id?: string;
  stateStore?: AsyncStateStore;
  data: TData[];
  columns: CustomColumn<TData>[];
  grouping?: string[];
  defaultGrouping?: string[];
  enableGrouping?: boolean;
  enableSorting?: boolean;
  enableFiltering?: boolean;
  enablePagination?: boolean;
  pageSize?: number;
  fillParentHeight?: boolean;
  maxBodyHeightPx?: number;
  className?: string;
  emptyMessage?: string;
  title?: ReactNode;
  subtitle?: ReactNode;
  sidePanel?: boolean;
  onGroupingChange?: (grouping: string[]) => void;

  toolbarSlot?:
    | ReactNode
    | ((selectedRows: TData[], api: { clearSelection: () => void }) => ReactNode);

  belowToolbarSlot?:
    | ReactNode
    | ((selectedRows: TData[], api: { clearSelection: () => void }) => ReactNode);

  loading?: boolean;
  loadingMessage?: string;
  isFetching?: boolean;
  error?: ReactNode;
  onRetry?: () => void;
  onRefresh?: () => void;

  enableRowSelection?: boolean;

  getRowActions?: (row: TData) => Array<{
    icon?: IconType;
    label: string;
    onSelect: (row: TData) => void;
    disabled?: boolean;
  }>;
  getBulkActions?: (selectedRows: TData[], api: { clearSelection: () => void }) => Array<{
    icon?: ReactNode;
    label: string;
    onSelect: (selectedRows: TData[], api: { clearSelection: () => void }) => void;
    disabled?: boolean;
  }>;
  bulkActionsSlot?: (selectedRows: TData[], api: { clearSelection: () => void }) => ReactNode;
  onSelectionChange?: (selectedRows: TData[]) => void;

  controller?: CustomTableController<TData>;
};

type PersistedTableState = {
  grouping?: string[];
  expanded?: ExpandedState;
  sorting?: SortingState;
  globalFilter?: string;
  columnFilters?: ColumnFiltersState;
  columnVisibility?: VisibilityState;
  columnOrder?: ColumnOrderState;
  columnAggregations?: Record<string, BuiltInAggregation>;
  pagination?: PaginationState;
};

const buildStorageKey = (id: string) => `CustomTableState:${id}`;

const PANEL_AGGREGATION_OPTIONS: BuiltInAggregation[] = [
  "sum",
  "min",
  "max",
  "mean",
  "median",
  "count",
];

type ColumnFilterValue =
  | { type: "string"; op: "contains" | "equals" | "notContains" | "startsWith" | "endsWith"; value: string }
  | { type: "number"; op: "eq" | "gt" | "gte" | "lt" | "lte"; value: number | null }
  | { type: "boolean"; op: "is"; value: boolean | null };

function columnFilterFn<TData extends Record<string, unknown>>(
  row: import("@tanstack/react-table").Row<TData>,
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

function createColumnDefs<TData extends Record<string, unknown>>(
  columns: CustomColumn<TData>[],
  columnAggregations?: Record<string, BuiltInAggregation>,
): ColumnDef<TData>[] {
  return columns.map((column) => {
    const id = column.id ?? column.accessorKey;

    if (!id) {
      throw new Error("CustomTable column requires either id or accessorKey");
    }

    if (column.columns && column.columns.length > 0) {
      return {
        id,
        header: () => column.header,
        columns: createColumnDefs(column.columns, columnAggregations),
        enableHiding: false,
      } satisfies ColumnDef<TData>;
    }

    return {
      id,
      ...(column.accessorKey
        ? { accessorKey: column.accessorKey }
        : {
            accessorFn: (row: TData) => (row as Record<string, unknown>)[id],
          }),
      header: () => column.header,
      cell: (context) => {
        const original = context.row.original;
        const value = context.getValue();

        if (column.cell) {
          return column.cell(value, original);
        }

        return String(value ?? "");
      },
      ...(column.aggregatedCell
        ? {
            aggregatedCell: (context) => {
              const value = context.getValue();
              return column.aggregatedCell!(value);
            },
          }
        : null),
      aggregationFn: ((...args: Parameters<AggregationFn<TData>>) => {
        const selected = columnAggregations?.[id] ?? column.aggregationFn;
        if (!selected) return undefined;

        if (typeof selected === "function") {
          return selected(...args);
        }

        const [columnId, leafRows, childRows] = args;
        return (aggregationFns as Record<string, (colId: string, leaf: unknown[], child: unknown[]) => unknown>)[
          selected
        ]?.(columnId, leafRows as unknown[], childRows as unknown[]) as unknown;
      }) as ColumnDef<TData>["aggregationFn"],
      filterFn: "columnFilter" as unknown as ColumnDef<TData>["filterFn"],
      enableGrouping: column.enableGrouping ?? true,
      enableSorting: column.enableSorting ?? true,
      enableHiding: column.enableHiding ?? true,
      size: column.size,
    } satisfies ColumnDef<TData>;
  });
}

function flattenLeafColumns<TData extends Record<string, unknown>>(columns: CustomColumn<TData>[]) {
  const out: Array<{ id: string; header: ReactNode }> = [];

  const visit = (col: CustomColumn<TData>) => {
    if (col.columns && col.columns.length > 0) {
      for (const child of col.columns) visit(child);
      return;
    }

    const id = col.id ?? col.accessorKey;
    if (!id) return;
    out.push({ id, header: col.header });
  };

  for (const col of columns) visit(col);
  return out;
}

const parseDraggedColumnId = (event: DragEvent) => {
  const raw = event.dataTransfer.getData("text/plain");
  if (!raw) return undefined;

  try {
    const parsed = JSON.parse(raw) as { type?: string; id?: string };
    if (parsed?.type === "column" && parsed.id) return parsed.id;
  } catch {
    //
  }

  return undefined;
};

const moveItem = <T,>(items: T[], fromIndex: number, toIndex: number) => {
  if (fromIndex === toIndex) return items;
  if (fromIndex < 0 || fromIndex >= items.length) return items;
  if (toIndex < 0 || toIndex >= items.length) return items;

  const next = items.slice();
  const [item] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, item);
  return next;
};

const shallowArrayEqual = (a: readonly string[], b: readonly string[]) => {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
};

export function CustomTable<TData extends Record<string, unknown>>({
  id,
  stateStore,
  data,
  columns,
  grouping,
  defaultGrouping = [],
  enableGrouping = true,
  enableSorting = true,
  enableFiltering = true,
  enablePagination = false,
  pageSize = 20,
  fillParentHeight = false,
  maxBodyHeightPx,
  className = "",
  emptyMessage = "No hay datos",
  title = "Tabla",
  subtitle,
  sidePanel = false,
  onGroupingChange,
  toolbarSlot,
  belowToolbarSlot,
  loading = false,
  loadingMessage = "Cargando...",
  isFetching = false,
  error,
  onRetry,
  onRefresh,
  enableRowSelection = true,
  getRowActions,
  getBulkActions,
  bulkActionsSlot,
  onSelectionChange,
  controller,
}: CustomTableProps<TData>) {
  const [internalGrouping, setInternalGrouping] = useState<GroupingState>(defaultGrouping);
  const [expanded, setExpanded] = useState<ExpandedState>(() => (defaultGrouping.length > 0 ? {} : true));
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [columnOrder, setColumnOrder] = useState<ColumnOrderState>(() => {
    return flattenLeafColumns(columns).map((c) => c.id);
  });
  const [columnAggregations, setColumnAggregations] = useState<Record<string, BuiltInAggregation>>({});
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize });
  const [panelOpen, setPanelOpen] = useState(false);
  const [filtersPanelOpen, setFiltersPanelOpen] = useState(false);
  const [sortingPanelOpen, setSortingPanelOpen] = useState(false);
  const [openRowActionsId, setOpenRowActionsId] = useState<string | null>(null);
  const [bulkActionsOpen, setBulkActionsOpen] = useState(false);

  const internalColumnIds = useMemo(() => {
    const ids: string[] = [];
    if (enableRowSelection) ids.push("__select");
    if (getRowActions) ids.push("__actions");
    return ids;
  }, [enableRowSelection, getRowActions]);

  const resolvedStore = useMemo(() => {
    if (!id) return undefined;
    return stateStore ?? createLocalStorageAsyncStateStore();
  }, [id, stateStore]);

  const isHydratedRef = useRef(false);
  const hasUserEditsRef = useRef(false);
  const saveTimeoutRef = useRef<number | undefined>(undefined);
  const tableRef = useRef<import("@tanstack/react-table").Table<TData> | null>(null);
  const selectedRowRef = useRef<TData | undefined>(undefined);

  const resolvedGrouping = grouping ?? internalGrouping;

  const columnsMeta = useMemo(() => {
    return flattenLeafColumns(columns)
      .map((column) => ({
        id: column.id,
        headerLabel: renderHeaderLabel(column.header, column.id),
      }))
      .filter((value): value is { id: string; headerLabel: string } => Boolean(value));
  }, [columns]);

  const headerLabelById = useMemo(() => {
    const map = new Map<string, string>();
    for (const meta of columnsMeta) map.set(meta.id, meta.headerLabel);
    return map;
  }, [columnsMeta]);

  const columnTypeById = useMemo(() => {
    const map = new Map<string, "number" | "boolean" | "string">();
    const leafCols = flattenLeafColumns(columns);
    for (const col of leafCols) {
      const id = col.id;
      let type: "number" | "boolean" | "string" = "string";
      for (const row of data) {
        const raw = (row as Record<string, unknown>)[id];
        if (raw == null) continue;
        if (typeof raw === "number") type = "number";
        else if (typeof raw === "boolean") type = "boolean";
        else type = "string";
        break;
      }
      map.set(id, type);
    }
    return map;
  }, [columns, data]);

  const baseColumnDefs = useMemo(
    () => createColumnDefs(columns, columnAggregations),
    [columnAggregations, columns],
  );

  const effectiveColumnOrder = useMemo(() => {
    const next: string[] = [];
    if (enableRowSelection) next.push("__select");
    next.push(...columnOrder);
    if (getRowActions) next.push("__actions");
    return next;
  }, [columnOrder, enableRowSelection, getRowActions]);

  const columnDefs = useMemo(() => {
    const selectionCol: ColumnDef<TData> = {
      id: "__select",
      size: 44,
      enableSorting: false,
      enableGrouping: false,
      enableHiding: false,
      header: ({ table }) => (
        <input
          type="checkbox"
          aria-label="Seleccionar pagina"
          checked={table.getIsAllPageRowsSelected()}
          ref={(el) => {
            if (!el) return;
            el.indeterminate = table.getIsSomePageRowsSelected();
          }}
          onChange={(e) => table.toggleAllPageRowsSelected(e.target.checked)}
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          aria-label="Seleccionar fila"
          checked={row.getIsSelected()}
          disabled={!row.getCanSelect()}
          ref={(el) => {
            if (!el) return;
            el.indeterminate = row.getIsSomeSelected();
          }}
          onChange={row.getToggleSelectedHandler()}
        />
      ),
    };

    const actionsCol: ColumnDef<TData> | null =
      getRowActions == null
        ? null
        : {
            id: "__actions",
            size: 36,
            enableSorting: false,
            enableGrouping: false,
            enableHiding: false,
            header: () => null,
            cell: ({ row }) => {
              const actions = getRowActions(row.original);
              if (!actions || actions.length === 0) return null;

              const rowId = row.id;
              const isOpen = openRowActionsId === rowId;

              return (
                <div className="relative">
                  <button
                    type="button"
                    aria-label="Acciones"
                    className="rounded-md p-1.5 text-gray-400 hover:bg-gray-50 hover:text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-300"
                    onClick={() => setOpenRowActionsId((cur) => (cur === rowId ? null : rowId))}
                  >
                    <MdMoreVert className="h-4 w-4" aria-hidden="true" />
                  </button>
                  {isOpen && (
                    <div className="absolute right-0 top-full z-10 mt-1 min-w-[160px] rounded-lg border border-gray-200 bg-white p-1 shadow-lg">
                      {actions.map((a) => (
                        <button
                          key={a.label}
                          type="button"
                          disabled={a.disabled}
                          className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                          onClick={() => {
                            setOpenRowActionsId(null);
                            a.onSelect(row.original);
                          }}
                        >
                          {a.icon ? <a.icon className="h-4 w-4 text-gray-500" aria-hidden="true" /> : null}
                          <span className="min-w-0 flex-1 truncate">{a.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            },
          };

    return [
      ...(enableRowSelection ? [selectionCol] : []),
      ...baseColumnDefs,
      ...(actionsCol ? [actionsCol] : []),
    ];
  }, [baseColumnDefs, enableRowSelection, getRowActions, openRowActionsId]);

  const tableColumnsKey = useMemo(() => {
    const entries = Object.entries(columnAggregations).sort(([a], [b]) => a.localeCompare(b));
    return JSON.stringify(entries);
  }, [columnAggregations]);

  const groupedRowModel = useMemo(() => {
    if (!enableGrouping) return undefined;
    return getGroupedRowModel();
  }, [enableGrouping, tableColumnsKey]);

  useEffect(() => {
    if (!id || !resolvedStore) return;

    let cancelled = false;

    (async () => {
      const raw = await resolvedStore.getItem(buildStorageKey(id));
      if (cancelled || !raw) {
        isHydratedRef.current = true;
        return;
      }

       try {
         const parsed = JSON.parse(raw) as PersistedTableState;

         if (hasUserEditsRef.current) return;

        if (grouping == null && Array.isArray(parsed.grouping)) {
          setInternalGrouping(parsed.grouping);
        }

        if (parsed.expanded != null) {
          // If grouping is active and expanded was persisted as "true" (expand all), default to collapsed.
          if (parsed.expanded === true && Array.isArray(parsed.grouping) && parsed.grouping.length > 0) {
            setExpanded({});
          } else {
            setExpanded(parsed.expanded);
          }
        }
        if (parsed.sorting) setSorting(parsed.sorting);
        if (typeof parsed.globalFilter === "string") setGlobalFilter(parsed.globalFilter);
        if (parsed.columnFilters) setColumnFilters(parsed.columnFilters);
        if (parsed.columnVisibility) setColumnVisibility(parsed.columnVisibility);
        if (parsed.columnOrder) setColumnOrder(parsed.columnOrder);
        if (parsed.columnAggregations) setColumnAggregations(parsed.columnAggregations);
        if (parsed.pagination) setPagination(parsed.pagination);
       } catch {
       } finally {
         isHydratedRef.current = true;
       }
     })();

    return () => {
      cancelled = true;
    };
  }, [grouping, id, resolvedStore]);

  useEffect(() => {
    const leafIds = flattenLeafColumns(columns).map((c) => c.id);

    setColumnOrder((current) => {
      const next = current.filter((id) => leafIds.includes(id));
      for (const id of leafIds) {
        if (!next.includes(id)) next.push(id);
      }
      return next;
    });
  }, [columns]);

  useEffect(() => {
    if (!id || !resolvedStore) return;
    if (!isHydratedRef.current) return;

    const payload: PersistedTableState = {
      grouping: grouping == null ? resolvedGrouping : undefined,
      expanded,
      sorting,
      globalFilter,
      columnFilters,
      columnVisibility,
      columnOrder,
      columnAggregations,
      pagination,
    };

    window.clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = window.setTimeout(() => {
      resolvedStore.setItem(buildStorageKey(id), JSON.stringify(payload)).catch(() => {});
    }, 250);

    return () => {
      window.clearTimeout(saveTimeoutRef.current);
    };
  }, [
    columnFilters,
    columnAggregations,
    columnOrder,
    columnVisibility,
    expanded,
    globalFilter,
    grouping,
    id,
    pagination,
    resolvedGrouping,
    resolvedStore,
    sorting,
  ]);

  const table = useReactTable({
    data,
    columns: columnDefs,
    debugTable: false,
    state: {
      grouping: resolvedGrouping,
      expanded,
      sorting,
      globalFilter,
      columnFilters,
      columnVisibility,
      columnOrder: effectiveColumnOrder,
      pagination,
      rowSelection,
    },
    onGroupingChange: (updater) => {
      hasUserEditsRef.current = true;
      const nextGrouping = typeof updater === "function" ? updater(resolvedGrouping) : updater;

      setInternalGrouping((cur) => (shallowArrayEqual(cur, nextGrouping) ? cur : nextGrouping));
      if (!shallowArrayEqual(resolvedGrouping, nextGrouping)) onGroupingChange?.(nextGrouping);
    },
    onExpandedChange: (updater) => {
      hasUserEditsRef.current = true;
      setExpanded(updater);
    },
    onSortingChange: (updater) => {
      hasUserEditsRef.current = true;
      setSorting(updater);
    },
    onGlobalFilterChange: (updater) => {
      hasUserEditsRef.current = true;
      setGlobalFilter(updater);
    },
    onColumnFiltersChange: (updater) => {
      hasUserEditsRef.current = true;
      setColumnFilters(updater);
    },
    onColumnVisibilityChange: (updater) => {
      hasUserEditsRef.current = true;
      setColumnVisibility(updater);
    },
    onRowSelectionChange: (updater) => {
      hasUserEditsRef.current = true;
      setRowSelection(updater);
    },
    onColumnOrderChange: (updater) => {
      hasUserEditsRef.current = true;
      const next = typeof updater === "function" ? updater(effectiveColumnOrder) : updater;
      const stripped = next.filter((id) => !internalColumnIds.includes(id));
      setColumnOrder(stripped);
    },
    onPaginationChange: (updater) => {
      hasUserEditsRef.current = true;
      setPagination(updater);
    },
    autoResetExpanded: false,
    autoResetPageIndex: false,
    enableGrouping,
    enableSorting,
    paginateExpandedRows: resolvedGrouping.length === 0,
    groupedColumnMode: "reorder",
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: enableFiltering ? getFilteredRowModel() : undefined,
    getGroupedRowModel: groupedRowModel,
    getSortedRowModel: enableSorting ? getSortedRowModel() : undefined,
    getExpandedRowModel: getExpandedRowModel(),
    // Required for row grouping to produce grouped row model.
    getSubRows: (row) => (row as any).subRows,
    getPaginationRowModel: enablePagination ? getPaginationRowModel() : undefined,
    filterFns: {
      columnFilter: columnFilterFn,
    },
    enableRowSelection,
  });

  tableRef.current = table;

  const selectedRows = table.getSelectedRowModel().flatRows.map((r) => r.original);

  useEffect(() => {
    if (selectedRows.length === 0) setBulkActionsOpen(false);
  }, [selectedRows.length]);

  useEffect(() => {
    table.setOptions((prev) => ({
      ...prev,
      columns: columnDefs,
    }));
  }, [columnDefs, table, tableColumnsKey]);

  useEffect(() => {
    onSelectionChange?.(table.getSelectedRowModel().flatRows.map((r) => r.original));
  }, [onSelectionChange, rowSelection, table]);

  useEffect(() => {
    if (!controller) return;

    controller.register({
      selection: {
        selectRowFn: (rows) => {
          const list = Array.isArray(rows) ? rows : [rows];
          for (const target of list) {
            const match = table.getPrePaginationRowModel().flatRows.find((r) => r.original === target);
            if (match) match.toggleSelected(true);
          }
        },
        cleanSelectionFn: () => {
          table.resetRowSelection();
        },
        getSelectedRowsFn: () => table.getSelectedRowModel().flatRows.map((r) => r.original),
      },
      row: {
        selectRowFn: (row) => {
          selectedRowRef.current = row;
          table.resetRowSelection();
          const match = table.getPrePaginationRowModel().flatRows.find((r) => r.original === row);
          if (match) match.toggleSelected(true);
        },
        cleanSelectionFn: () => {
          selectedRowRef.current = undefined;
          table.resetRowSelection();
        },
        getSelectedRowFn: () => selectedRowRef.current,
      },
    });
  }, [controller, rowSelection, table]);

  useEffect(() => {
    if (!enableGrouping) return;
    if (resolvedGrouping.length === 0) return;
    // When columns/aggregations change while grouped, re-apply grouping once.
    // Guarded by shallow equality in onGroupingChange to avoid loops.
    table.setGrouping(resolvedGrouping);
  }, [enableGrouping, resolvedGrouping, table, tableColumnsKey]);

  return (
    <div
      className={fillParentHeight ? "flex h-full w-full min-h-0 flex-col" : "flex w-full min-h-0 flex-col"}
      style={fillParentHeight ? undefined : ({ maxHeight: "100dvh" } as const)}
    >
      {sidePanel && panelOpen && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Cerrar panel"
            onClick={() => setPanelOpen(false)}
            className="absolute inset-0 bg-black/20"
          />

          <aside className="absolute right-0 top-0 h-full w-[360px] max-w-[90vw] overflow-auto border-l border-gray-200 bg-white p-3 shadow-xl">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-900">Panel</p>
              <p className="text-[11px] text-gray-500">Columns, Group By, Aggregations</p>
            </div>
            <button
              type="button"
              onClick={() => setPanelOpen(false)}
              className="rounded-md border border-gray-200 px-2 py-1 text-xs text-gray-700 hover:bg-gray-50"
            >
              Ocultar
            </button>
          </div>

          <div className="grid gap-3">
            <section className="rounded-xl border border-gray-200 p-2">
              <p className="mb-2 text-xs font-semibold text-gray-900">Columns</p>
              <div className="grid gap-1">
                {columnOrder
                  .map((id) => table.getColumn(id))
                  .filter(Boolean)
                  .map((col, index) => {
                    const columnId = col!.id;
                    const canHide = col!.getCanHide?.() ?? true;
                    const visible = col!.getIsVisible();

                    const headerLabel = headerLabelById.get(columnId) ?? columnId;

                    return (
                      <div
                        key={columnId}
                        draggable
                        onDragStart={(event) => {
                          event.dataTransfer.setData("text/plain", JSON.stringify({ type: "column", id: columnId }));
                          event.dataTransfer.effectAllowed = "move";
                        }}
                        onDragOver={(event) => {
                          event.preventDefault();
                          event.dataTransfer.dropEffect = "move";
                        }}
                        onDrop={(event) => {
                          event.preventDefault();
                          const dragged = parseDraggedColumnId(event);
                          if (!dragged || dragged === columnId) return;

                          const from = columnOrder.indexOf(dragged);
                          const to = index;
                          if (from === -1) return;
                          table.setColumnOrder(moveItem(columnOrder, from, to));
                        }}
                        className="flex items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-700"
                      >
                        <span className="flex min-w-0 flex-1 items-center gap-1.5">
                          <MdDragIndicator className="shrink-0 text-gray-400" aria-hidden="true" />
                          <span className="min-w-0 truncate">{headerLabel}</span>
                        </span>
                        <label className="flex items-center gap-2">
                          <span className="text-[10px] text-gray-400">{visible ? "on" : "off"}</span>
                          <input
                            type="checkbox"
                            disabled={!canHide}
                            checked={visible}
                            onChange={() => col!.toggleVisibility()}
                          />
                        </label>
                      </div>
                    );
                  })}
              </div>
            </section>

            <section
              className="rounded-xl border border-gray-200 p-2"
              onDragOver={(event) => {
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
              }}
              onDrop={(event) => {
                event.preventDefault();
                const dragged = parseDraggedColumnId(event);
                if (!dragged) return;

                const col = table.getColumn(dragged);
                if (!col || !col.getCanGroup()) return;

                if (!col.getIsVisible()) col.toggleVisibility(true);

                const next = resolvedGrouping.includes(dragged) ? resolvedGrouping : [...resolvedGrouping, dragged];
                table.setGrouping(next);
              }}
            >
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold text-gray-900">Group By</p>
                {resolvedGrouping.length > 0 && (
                  <button
                    type="button"
                    onClick={() => table.resetGrouping()}
                    className="rounded-md border border-gray-200 px-2 py-1 text-[11px] text-gray-700 hover:bg-gray-50"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="grid gap-1">
                {resolvedGrouping.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-gray-200 px-2 py-2 text-xs text-gray-400">
                    Arrastra columnas aquí
                  </div>
                ) : (
                  resolvedGrouping.map((groupId) => {
                    const col = table.getColumn(groupId);
                    if (!col) return null;
                    const headerLabel = headerLabelById.get(groupId) ?? groupId;
                    return (
                      <div
                        key={groupId}
                        className="flex items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-700"
                      >
                        <span className="min-w-0 flex-1 truncate">{headerLabel}</span>
                        <button
                          type="button"
                          onClick={() => table.setGrouping(resolvedGrouping.filter((x) => x !== groupId))}
                          className="text-[11px] text-gray-500 hover:text-gray-900"
                        >
                          Quitar
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            <section
              className="rounded-xl border border-gray-200 p-2"
              onDragOver={(event) => {
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
              }}
              onDrop={(event) => {
                event.preventDefault();
                const dragged = parseDraggedColumnId(event);
                if (!dragged) return;
                const col = table.getColumn(dragged);
                if (!col) return;

                setColumnAggregations((current) => {
                  hasUserEditsRef.current = true;
                  if (current[dragged]) return current;
                  return {
                    ...current,
                    [dragged]: "sum",
                  };
                });
              }}
            >
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold text-gray-900">Aggregations</p>
                {Object.keys(columnAggregations).length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      hasUserEditsRef.current = true;
                      setColumnAggregations({});
                    }}
                    className="rounded-md border border-gray-200 px-2 py-1 text-[11px] text-gray-700 hover:bg-gray-50"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="grid gap-1">
                <p className="mb-1 text-[11px] text-gray-500">
                  Nota: solo se ve el resultado cuando la tabla está agrupada.
                </p>
                {Object.keys(columnAggregations).length === 0 ? (
                  <div className="rounded-lg border border-dashed border-gray-200 px-2 py-2 text-xs text-gray-400">
                    Arrastra columnas aquí
                  </div>
                ) : (
                  Object.entries(columnAggregations).map(([colId, agg]) => (
                    <div
                      key={colId}
                      className="flex items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-700"
                    >
                      <span className="min-w-0 flex-1 truncate">
                        {headerLabelById.get(colId) ?? colId}
                      </span>
                      <select
                        value={agg}
                        onChange={(e) => {
                          const value = e.target.value as BuiltInAggregation;
                          hasUserEditsRef.current = true;
                          setColumnAggregations((current) => ({
                            ...current,
                            [colId]: value,
                          }));
                        }}
                        className="rounded-md border border-gray-200 bg-white px-1 py-0.5 text-[11px]"
                      >
                        {PANEL_AGGREGATION_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          setColumnAggregations((current) => {
                            hasUserEditsRef.current = true;
                            const next = { ...current };
                            delete next[colId];
                            return next;
                          })
                        }
                        className="text-[11px] text-gray-500 hover:text-gray-900"
                      >
                        Quitar
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
          </aside>
        </div>
      )}

      {sidePanel && filtersPanelOpen && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Cerrar panel"
            onClick={() => setFiltersPanelOpen(false)}
            className="absolute inset-0 bg-black/20"
          />

          <aside className="absolute right-0 top-0 h-full w-[360px] max-w-[90vw] overflow-auto border-l border-gray-200 bg-white p-3 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-gray-900">Filters</p>
                <p className="text-[11px] text-gray-500">Por columna, por tipo</p>
              </div>
              <button
                type="button"
                onClick={() => setFiltersPanelOpen(false)}
                className="rounded-md border border-gray-200 px-2 py-1 text-xs text-gray-700 hover:bg-gray-50"
              >
                Ocultar
              </button>
            </div>

            <section className="rounded-xl border border-gray-200 p-2">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold text-gray-900">Filters</p>
                {columnFilters.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      hasUserEditsRef.current = true;
                      table.resetColumnFilters();
                    }}
                    className="rounded-md border border-gray-200 px-2 py-1 text-[11px] text-gray-700 hover:bg-gray-50"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="grid gap-2">
                <div className="flex items-center gap-2">
                  <select
                    className="min-w-0 flex-1 rounded-md border border-gray-200 bg-white px-2 py-1 text-[11px]"
                    defaultValue=""
                    onChange={(e) => {
                      const id = e.target.value;
                      if (!id) return;
                      e.currentTarget.value = "";

                      const type = columnTypeById.get(id) ?? "string";
                      const initial: ColumnFilterValue =
                        type === "number"
                          ? { type: "number", op: "gt", value: null }
                          : type === "boolean"
                            ? { type: "boolean", op: "is", value: null }
                            : { type: "string", op: "contains", value: "" };

                      hasUserEditsRef.current = true;
                      table.setColumnFilters((current) => {
                        if (current.some((x) => x.id === id)) return current;
                        return [...current, { id, value: initial }];
                      });
                    }}
                  >
                    <option value="" disabled>
                      + Add filter
                    </option>
                    {columnsMeta.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.headerLabel}
                      </option>
                    ))}
                  </select>
                </div>

                {columnFilters.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-gray-200 px-2 py-2 text-xs text-gray-400">
                    No hay filtros
                  </div>
                ) : (
                  columnFilters.map((f) => {
                    const colId = f.id;
                    const label = headerLabelById.get(colId) ?? colId;
                    const value = f.value as ColumnFilterValue;
                    const type = value?.type ?? (columnTypeById.get(colId) ?? "string");

                    const setValue = (next: ColumnFilterValue) => {
                      hasUserEditsRef.current = true;
                      table.setColumnFilters((current) =>
                        current.map((x) => (x.id === colId ? { ...x, value: next } : x)),
                      );
                    };

                    return (
                      <div
                        key={colId}
                        className="grid grid-cols-[1fr_auto] items-start gap-2 rounded-lg border border-gray-200 bg-white px-2 py-2"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-[11px] font-semibold text-gray-800">{label}</div>

                          <div className="mt-1 flex items-center gap-2">
                            {type === "string" && (
                              <>
                                <select
                                  className="rounded-md border border-gray-200 bg-white px-1 py-0.5 text-[11px]"
                                  value={(value as any).op ?? "contains"}
                                  onChange={(e) => {
                                    setValue({
                                      type: "string",
                                      op: e.target.value as any,
                                      value: (value as any).value ?? "",
                                    });
                                  }}
                                >
                                  <option value="contains">contains</option>
                                  <option value="equals">equals</option>
                                  <option value="notContains">not contains</option>
                                  <option value="startsWith">starts with</option>
                                  <option value="endsWith">ends with</option>
                                </select>
                                <input
                                  className="min-w-0 flex-1 rounded-md border border-gray-200 px-2 py-1 text-[11px]"
                                  value={(value as any).value ?? ""}
                                  onChange={(e) => {
                                    setValue({
                                      type: "string",
                                      op: (value as any).op ?? "contains",
                                      value: e.target.value,
                                    });
                                  }}
                                  placeholder="value"
                                />
                              </>
                            )}

                            {type === "number" && (
                              <>
                                <select
                                  className="rounded-md border border-gray-200 bg-white px-1 py-0.5 text-[11px]"
                                  value={(value as any).op ?? "gt"}
                                  onChange={(e) => {
                                    setValue({
                                      type: "number",
                                      op: e.target.value as any,
                                      value: (value as any).value ?? null,
                                    });
                                  }}
                                >
                                  <option value="eq">=</option>
                                  <option value="gt">&gt;</option>
                                  <option value="gte">&gt;=</option>
                                  <option value="lt">&lt;</option>
                                  <option value="lte">&lt;=</option>
                                </select>
                                <input
                                  className="min-w-0 flex-1 rounded-md border border-gray-200 px-2 py-1 text-[11px]"
                                  value={(value as any).value ?? ""}
                                  onChange={(e) => {
                                    const nextRaw = e.target.value;
                                    const nextNum = nextRaw.trim() === "" ? null : Number(nextRaw);
                                    setValue({
                                      type: "number",
                                      op: (value as any).op ?? "gt",
                                      value: Number.isFinite(nextNum as number) ? (nextNum as number) : null,
                                    });
                                  }}
                                  inputMode="decimal"
                                  placeholder="number"
                                />
                              </>
                            )}

                            {type === "boolean" && (
                              <select
                                className="rounded-md border border-gray-200 bg-white px-1 py-0.5 text-[11px]"
                                value={(value as any).value == null ? "" : (value as any).value ? "true" : "false"}
                                onChange={(e) => {
                                  const v = e.target.value;
                                  setValue({ type: "boolean", op: "is", value: v === "" ? null : v === "true" });
                                }}
                              >
                                <option value="">any</option>
                                <option value="true">true</option>
                                <option value="false">false</option>
                              </select>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          className="rounded-md border border-gray-200 px-2 py-1 text-[11px] text-gray-700 hover:bg-gray-50"
                          onClick={() => {
                            hasUserEditsRef.current = true;
                            table.setColumnFilters((current) => current.filter((x) => x.id !== colId));
                          }}
                        >
                          X
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          </aside>
        </div>
      )}

      {sidePanel && sortingPanelOpen && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Cerrar panel"
            onClick={() => setSortingPanelOpen(false)}
            className="absolute inset-0 bg-black/20"
          />

          <aside className="absolute right-0 top-0 h-full w-[360px] max-w-[90vw] overflow-auto border-l border-gray-200 bg-white p-3 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-gray-900">Sorting</p>
                <p className="text-[11px] text-gray-500">Orden por columna</p>
              </div>
              <button
                type="button"
                onClick={() => setSortingPanelOpen(false)}
                className="rounded-md border border-gray-200 px-2 py-1 text-xs text-gray-700 hover:bg-gray-50"
              >
                Ocultar
              </button>
            </div>

            <section className="rounded-xl border border-gray-200 p-2">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold text-gray-900">Sorting</p>
                {sorting.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      hasUserEditsRef.current = true;
                      table.resetSorting();
                    }}
                    className="rounded-md border border-gray-200 px-2 py-1 text-[11px] text-gray-700 hover:bg-gray-50"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="grid gap-2">
                <select
                  className="min-w-0 flex-1 rounded-md border border-gray-200 bg-white px-2 py-1 text-[11px]"
                  defaultValue=""
                  onChange={(e) => {
                    const id = e.target.value;
                    if (!id) return;
                    e.currentTarget.value = "";

                    const col = table.getColumn(id);
                    if (!col?.getCanSort()) return;

                    hasUserEditsRef.current = true;
                    table.setSorting((current) => {
                      if (current.some((x) => x.id === id)) return current;
                      return [...current, { id, desc: false }];
                    });
                  }}
                >
                  <option value="" disabled>
                    + Add sort
                  </option>
                  {columnsMeta
                    .filter((c) => table.getColumn(c.id)?.getCanSort())
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.headerLabel}
                      </option>
                    ))}
                </select>

                {sorting.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-gray-200 px-2 py-2 text-xs text-gray-400">
                    No hay ordenamiento
                  </div>
                ) : (
                  sorting.map((s) => {
                    const label = headerLabelById.get(s.id) ?? s.id;
                    return (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-700"
                      >
                        <span className="min-w-0 flex-1 truncate">{label}</span>
                        <select
                          className="rounded-md border border-gray-200 bg-white px-1 py-0.5 text-[11px]"
                          value={s.desc ? "desc" : "asc"}
                          onChange={(e) => {
                            const desc = e.target.value === "desc";
                            hasUserEditsRef.current = true;
                            table.setSorting((current) =>
                              current.map((x) => (x.id === s.id ? { ...x, desc } : x)),
                            );
                          }}
                        >
                          <option value="asc">asc</option>
                          <option value="desc">desc</option>
                        </select>
                        <button
                          type="button"
                          className="text-[11px] text-gray-500 hover:text-gray-900"
                          onClick={() => {
                            hasUserEditsRef.current = true;
                            table.setSorting((current) => current.filter((x) => x.id !== s.id));
                          }}
                        >
                          Quitar
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          </aside>
        </div>
      )}

       <div className={`w-full rounded-2xl border border-gray-200 bg-white p-4 shadow-sm ${className}`}> 
         <div className="mb-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          <p className="text-sm text-gray-500">
            {subtitle ?? (resolvedGrouping.length > 0 ? `Agrupado por: ${resolvedGrouping.join(" → ")}` : "Sin agrupación")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(isFetching || onRefresh) && (
            <div className="flex items-center gap-2">
              {isFetching && (
                <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                  <span className="h-3 w-3 animate-spin rounded-full border border-gray-300 border-t-gray-600" />
                  Actualizando
                </span>
              )}
              {onRefresh && (
                <button
                  type="button"
                  aria-label="Refrescar"
                  className="rounded-xl border border-gray-300 p-2 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                  disabled={isFetching}
                  onClick={onRefresh}
                >
                  <MdRefresh className="h-5 w-5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          {sidePanel && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setFiltersPanelOpen(false);
                  setSortingPanelOpen(false);
                  setPanelOpen(true);
                }}
                aria-label="Abrir panel de tabla"
                className="rounded-xl border border-gray-300 p-2 text-gray-700 hover:bg-gray-50"
              >
                <MdTune className="h-5 w-5" aria-hidden="true" />
              </button>
              {enableFiltering && (
                <button
                  type="button"
                  onClick={() => {
                    setPanelOpen(false);
                    setSortingPanelOpen(false);
                    setFiltersPanelOpen(true);
                  }}
                  aria-label="Abrir panel de filtros"
                  className="rounded-xl border border-gray-300 p-2 text-gray-700 hover:bg-gray-50"
                >
                  <MdFilterList className="h-5 w-5" aria-hidden="true" />
                </button>
              )}
              {enableSorting && (
                <button
                  type="button"
                  onClick={() => {
                    setPanelOpen(false);
                    setFiltersPanelOpen(false);
                    setSortingPanelOpen(true);
                  }}
                  aria-label="Abrir panel de ordenamiento"
                  className="rounded-xl border border-gray-300 p-2 text-gray-700 hover:bg-gray-50"
                >
                  <MdSort className="h-5 w-5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
          {enableFiltering && (
            <input
              value={globalFilter}
              onChange={(event) => {
                hasUserEditsRef.current = true;
                setGlobalFilter(event.target.value);
              }}
              placeholder="Buscar..."
              className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500"
            />
          )}

          {enableGrouping && resolvedGrouping.length > 0 && <div className="text-xs text-gray-500">Agrupado</div>}
          {typeof toolbarSlot === "function"
            ? toolbarSlot(selectedRows, { clearSelection: () => table.resetRowSelection() })
            : toolbarSlot}

          {enableRowSelection && selectedRows.length > 0 && (
            <div className="flex items-center gap-2">
              {(() => {
                const items = getBulkActions?.(selectedRows, { clearSelection: () => table.resetRowSelection() }) ?? [];
                if (items.length === 0) return null;

                return (
                  <div className="relative">
                    <button
                      type="button"
                      aria-label="Acciones"
                      className="rounded-md p-1.5 text-gray-400 hover:bg-gray-50 hover:text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-300"
                      onClick={() => setBulkActionsOpen((v) => !v)}
                    >
                      <MdMoreVert className="h-4 w-4" aria-hidden="true" />
                    </button>

                    {bulkActionsOpen && (
                      <div className="absolute right-0 top-full z-10 mt-1 min-w-[200px] rounded-lg border border-gray-200 bg-white p-1 shadow-lg">
                        {items.map((a) => (
                          <button
                            key={a.label}
                            type="button"
                            disabled={a.disabled}
                            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                            onClick={() => {
                              setBulkActionsOpen(false);
                              a.onSelect(selectedRows, { clearSelection: () => table.resetRowSelection() });
                            }}
                          >
                            {a.icon ? <span className="text-gray-500">{a.icon}</span> : null}
                            <span className="min-w-0 flex-1 truncate">{a.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {bulkActionsSlot?.(selectedRows, { clearSelection: () => table.resetRowSelection() })}
            </div>
          )}
        </div>
      </div>

      {error != null && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2">
          <div className="text-xs text-rose-900">{error}</div>
          {onRetry && (
            <button
              type="button"
              className="rounded-md border border-rose-200 bg-white px-2 py-1 text-xs text-rose-900 hover:bg-rose-50"
              onClick={onRetry}
            >
              Reintentar
            </button>
          )}
        </div>
      )}

      {belowToolbarSlot != null && (
        <div className="mb-3">
          {typeof belowToolbarSlot === "function"
            ? belowToolbarSlot(selectedRows, { clearSelection: () => table.resetRowSelection() })
            : belowToolbarSlot}
        </div>
      )}

       <div
         className={"min-h-0 flex-1"}
        style={
          maxBodyHeightPx != null
            ? { maxHeight: maxBodyHeightPx }
            : fillParentHeight
              ? undefined
              : ({ maxHeight: "100dvh" } as const)
        }
      >
        <div className="h-full overflow-auto rounded-xl border border-gray-200">
        <table className="min-w-max w-full border-collapse text-sm">
          <thead className="bg-gray-50">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    colSpan={header.colSpan}
                    style={header.colSpan > 1 ? undefined : { width: header.getSize() }}
                    className={`sticky top-0 z-[1] whitespace-nowrap border-b border-gray-200 bg-gray-50 px-3 py-2 text-left font-semibold text-gray-700 ${
                      header.column.id === "__actions" ? "right-0 z-[2]" : ""
                    }`}
                  >
                    {header.isPlaceholder ? null : (
                      <div className="flex items-center gap-2">
                        {header.column.getCanSort() ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className="font-semibold"
                          >
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            {header.column.getIsSorted() === "asc" && " ▲"}
                            {header.column.getIsSorted() === "desc" && " ▼"}
                          </button>
                        ) : (
                          <div className="font-semibold">
                            {flexRender(header.column.columnDef.header, header.getContext())}
                          </div>
                        )}

                      </div>
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={table.getAllLeafColumns().length} className="px-3 py-10 text-center text-gray-500">
                  <div className="inline-flex items-center gap-2 text-sm">
                    <span className="h-4 w-4 animate-spin rounded-full border border-gray-300 border-t-gray-700" />
                    <span>{loadingMessage}</span>
                  </div>
                </td>
              </tr>
            ) : table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={table.getAllLeafColumns().length} className="px-3 py-8 text-center text-gray-500">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              <>
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className={row.getIsGrouped() ? "bg-gray-50" : "bg-white"}>
                  {row.getVisibleCells().map((cell) => {
                    const isGrouped = cell.getIsGrouped();
                    const isAggregated = cell.getIsAggregated();
                    const isPlaceholder = cell.getIsPlaceholder();

                    return (
                      <td
                        key={cell.id}
                        className={`whitespace-nowrap border-b border-gray-100 px-3 py-2 text-gray-800 ${
                          cell.column.id === "__actions" ? "sticky right-0 bg-white" : ""
                        }`}
                      >
                        {isGrouped ? (
                          <button
                            type="button"
                            onClick={row.getToggleExpandedHandler()}
                            className="flex items-center gap-2 font-semibold text-gray-900"
                          >
                            <span>{row.getIsExpanded() ? "▾" : "▸"}</span>
                            <span>{flexRender(cell.column.columnDef.cell, cell.getContext())}</span>
                            <span className="text-xs font-normal text-gray-500">({row.subRows.length})</span>
                          </button>
                        ) : isAggregated ? (
                          (() => {
                            const colId = cell.column.id;
                            const hasExplicitAgg = columnAggregations[colId] != null;
                            if (!hasExplicitAgg) return null;
                            return flexRender(
                              cell.column.columnDef.aggregatedCell ?? cell.column.columnDef.cell,
                              cell.getContext(),
                            );
                          })()
                        ) : isPlaceholder ? null : (
                          flexRender(cell.column.columnDef.cell, cell.getContext())
                        )}
                      </td>
                    );
                  })}
                  </tr>
                ))}
              </>
            )}
          </tbody>
        </table>
        </div>
      </div>

      {enablePagination && (
        <div className="mt-4 flex items-center justify-between gap-3 text-sm text-gray-700">
          <div className="text-xs text-gray-500">
            {table.getState().pagination.pageIndex + 1} / {Math.max(1, table.getPageCount())}
          </div>

          {(() => {
            const totalItems = table.getPrePaginationRowModel().rows.length;
            const limitItems = table.getState().pagination.pageSize;
            const offsetItems = table.getState().pagination.pageIndex * limitItems;

            const pageData: PaginationRangeData = {
              totalItems,
              limitItems,
              offsetItems,
            };

            return (
              <PaginationRangeInput
                pageData={pageData}
                maxItemsRange={Math.max(1, totalItems)}
                onChange={(nextLimit, nextOffset) => {
                  const safeLimit = Math.max(1, nextLimit);
                  const nextIndex = Math.floor(Math.max(0, nextOffset) / safeLimit);
                  table.setPageSize(safeLimit);
                  table.setPageIndex(nextIndex);
                }}
              />
            );
          })()}
        </div>
      )}
      </div>
    </div>
  );
}

export type { CustomColumn, CustomTableProps, TableAggregation };
