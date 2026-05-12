import type { SortingState, Table } from "@tanstack/react-table";

export type TableColumnMeta = { id: string; headerLabel: string };

type Props<TData extends Record<string, unknown>> = {
  open: boolean;
  onClose: () => void;

  columnsMeta: TableColumnMeta[];
  headerLabelById: Map<string, string>;
  sorting: SortingState;

  table: Table<TData>;

  markUserEdit: () => void;
};

export function TableSortingPanel<TData extends Record<string, unknown>>({
  open,
  onClose,
  columnsMeta,
  headerLabelById,
  sorting,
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
            <p className="text-xs font-semibold text-gray-900">Sorting</p>
            <p className="text-[11px] text-gray-500">Orden por columna</p>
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
            <p className="text-xs font-semibold text-gray-900">Sorting</p>
            {sorting.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  markUserEdit();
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

                markUserEdit();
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
                        markUserEdit();
                        table.setSorting((current) => current.map((x) => (x.id === s.id ? { ...x, desc } : x)));
                      }}
                    >
                      <option value="asc">asc</option>
                      <option value="desc">desc</option>
                    </select>
                    <button
                      type="button"
                      className="text-[11px] text-gray-500 hover:text-gray-900"
                      onClick={() => {
                        markUserEdit();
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
  );
}
