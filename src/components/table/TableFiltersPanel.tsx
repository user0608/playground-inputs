import type { ColumnFiltersState, Table } from "@tanstack/react-table";
import {
  inferInitialFilterValue,
  isColumnFilterValue,
  NUMBER_FILTER_OPS,
  STRING_FILTER_OPS,
  type ColumnFilterValue,
  type NumberFilterOp,
  type StringFilterOp,
} from "./tableFilters";

export type TableColumnMeta = { id: string; headerLabel: string };

type Props<TData extends Record<string, unknown>> = {
  open: boolean;
  onClose: () => void;

  columnsMeta: TableColumnMeta[];
  headerLabelById: Map<string, string>;
  columnTypeById: Map<string, "number" | "boolean" | "string">;
  columnFilters: ColumnFiltersState;

  table: Table<TData>;

  markUserEdit: () => void;
};

export function TableFiltersPanel<TData extends Record<string, unknown>>({
  open,
  onClose,
  columnsMeta,
  headerLabelById,
  columnTypeById,
  columnFilters,
  table,
  markUserEdit,
}: Props<TData>) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <button type="button" aria-label="Cerrar panel" onClick={onClose} className="absolute inset-0 bg-black/20" />

      <aside className="absolute right-0 top-0 h-full w-[360px] max-w-[90vw] overflow-auto border-l border-gray-200 bg-white p-3 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-900">Filters</p>
            <p className="text-[11px] text-gray-500">Por columna, por tipo</p>
          </div>
          <button
            type="button"
            onClick={onClose}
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
                  markUserEdit();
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
                  const initial: ColumnFilterValue = inferInitialFilterValue(type);

                  markUserEdit();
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
                const inferredType = columnTypeById.get(colId) ?? "string";
                const value: ColumnFilterValue = isColumnFilterValue(f.value)
                  ? f.value
                  : inferInitialFilterValue(inferredType);

                const setValue = (next: ColumnFilterValue) => {
                  markUserEdit();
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
                        {value.type === "string" && (
                          <>
                            <select
                              className="rounded-md border border-gray-200 bg-white px-1 py-0.5 text-[11px]"
                              value={
                                STRING_FILTER_OPS.includes(value.op)
                                  ? value.op
                                  : ("contains" satisfies StringFilterOp)
                              }
                              onChange={(e) => {
                                const nextOp = e.target.value as StringFilterOp;
                                setValue({
                                  type: "string",
                                  op: nextOp,
                                  value: value.value ?? "",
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
                              value={value.value ?? ""}
                              onChange={(e) => {
                                setValue({
                                  type: "string",
                                  op: STRING_FILTER_OPS.includes(value.op)
                                    ? value.op
                                    : ("contains" satisfies StringFilterOp),
                                  value: e.target.value,
                                });
                              }}
                              placeholder="value"
                            />
                          </>
                        )}

                        {value.type === "number" && (
                          <>
                            <select
                              className="rounded-md border border-gray-200 bg-white px-1 py-0.5 text-[11px]"
                              value={
                                NUMBER_FILTER_OPS.includes(value.op) ? value.op : ("gt" satisfies NumberFilterOp)
                              }
                              onChange={(e) => {
                                const nextOp = e.target.value as NumberFilterOp;
                                setValue({
                                  type: "number",
                                  op: nextOp,
                                  value: value.value ?? null,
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
                              value={value.value ?? ""}
                              onChange={(e) => {
                                const nextRaw = e.target.value;
                                const nextNum = nextRaw.trim() === "" ? null : Number(nextRaw);
                                setValue({
                                  type: "number",
                                  op: NUMBER_FILTER_OPS.includes(value.op)
                                    ? value.op
                                    : ("gt" satisfies NumberFilterOp),
                                  value: Number.isFinite(nextNum as number) ? (nextNum as number) : null,
                                });
                              }}
                              inputMode="decimal"
                              placeholder="number"
                            />
                          </>
                        )}

                        {value.type === "boolean" && (
                          <select
                            className="rounded-md border border-gray-200 bg-white px-1 py-0.5 text-[11px]"
                            value={value.value == null ? "" : value.value ? "true" : "false"}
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
                        markUserEdit();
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
  );
}
