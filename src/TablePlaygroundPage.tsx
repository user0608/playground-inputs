import { useMemo, useState } from "react";
import { MdContentCopy, MdDeleteOutline, MdDoneAll, MdVisibility } from "react-icons/md";
import type { CustomColumn } from "./components/table/CustomTable";
import { AsyncCustomTable } from "./components/table/AsyncCustomTable";
import { useCustomTableController } from "./components/table/customTableController";

type InvoiceRow = {
  id: string;
  customer: string;
  segment: "Enterprise" | "SMB" | "Consumer";
  city: string;
  region: string;
  country: string;
  status: "Activo" | "Inactivo" | "Suspendido";
  qty: number;
  amount: number;
  tax: number;
  total: number;
  paid: boolean;
  createdAt: string;
};

const CITIES = ["Lima", "Arequipa", "Cusco", "Trujillo", "Piura", "Iquitos", "Chiclayo", "Huancayo"];
const REGIONS = ["Costa", "Sierra", "Selva"];
const COUNTRIES = ["Peru", "Chile", "Colombia", "Ecuador", "Bolivia"];
const SEGMENTS: InvoiceRow["segment"][] = ["Enterprise", "SMB", "Consumer"];
const CUSTOMERS = [
  "Acme SAC",
  "Globex Perú",
  "Inka Foods",
  "Andes Logistics",
  "Pacific Retail",
  "Amazonía Export",
  "Soluciones Norte",
  "Textiles Sur",
  "Mercado Central",
  "DataBridge",
  "Nova Consulting",
  "Altura Mining",
];
const STATUSES: InvoiceRow["status"][] = ["Activo", "Inactivo", "Suspendido"];

const formatPEN = (value: number) =>
  new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN", maximumFractionDigits: 2 }).format(value);

export const TablePlaygroundPage = () => {
  const enablePagination = true;
  const pageSize = 10;

  const [selectedCount, setSelectedCount] = useState(0);

  const controller = useCustomTableController<InvoiceRow>({
    selection: {
      onChange: (rows) => setSelectedCount(rows.length),
    },
  });

  const data = useMemo<InvoiceRow[]>(() => {
    const today = new Date();

    // Deterministic pseudo-random generator (avoids Math.random in render).
    const mulberry32 = (seed: number) => () => {
      let t = (seed += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const seedBase = 1337;

    return Array.from({ length: 250 }).map((_, index) => {
      const rnd = mulberry32(seedBase + index * 17);
      const rand = (min: number, max: number) => min + rnd() * (max - min);
      const pick = <T,>(list: readonly T[]) => list[Math.floor(rnd() * list.length)];

      const created = new Date(today);
      created.setDate(created.getDate() - Math.floor(rand(0, 90)));

      return {
        id: String(index + 1),
        customer: pick(CUSTOMERS),
        segment: pick(SEGMENTS),
        city: pick(CITIES),
        region: pick(REGIONS),
        country: pick(COUNTRIES),
        status: pick(STATUSES),
        qty: Math.max(1, Math.floor(rand(1, 25))),
        amount: Math.round(rand(20, 5000) * 100) / 100,
        tax: 0,
        total: 0,
        paid: rnd() > 0.35,
        createdAt: created.toISOString().slice(0, 10),
      };
    });
  }, []);

  const enriched = useMemo(() => {
    return data.map((row) => {
      const rate = row.country === "Peru" ? 0.18 : row.country === "Chile" ? 0.19 : 0.16;
      const tax = Math.round(row.amount * rate * 100) / 100;
      const total = Math.round((row.amount + tax) * 100) / 100;
      return { ...row, tax, total };
    });
  }, [data]);

  const columns = useMemo<CustomColumn<InvoiceRow>[]>(
    () => [
      {
        id: "client",
        header: "Cliente",
        columns: [
          {
            accessorKey: "customer",
            header: "Nombre",
            size: 220,
          },
          {
            accessorKey: "segment",
            header: "Segmento",
            size: 140,
          },
          {
            accessorKey: "status",
            header: "Estado",
            size: 140,
            cell: (value) => {
              const status = String(value ?? "");
              const className =
                status === "Activo"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : status === "Suspendido"
                    ? "bg-amber-50 text-amber-700 border-amber-200"
                    : "bg-slate-50 text-slate-700 border-slate-200";

              return (
                <span
                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${className}`}
                >
                  {status}
                </span>
              );
            },
          },
          {
            accessorKey: "paid",
            header: "Pagado",
            size: 100,
            cell: (value) => (
              <span className={value ? "text-emerald-700" : "text-slate-500"}>{value ? "Si" : "No"}</span>
            ),
          },
        ],
      },
      {
        id: "location",
        header: "Ubicacion",
        columns: [
          {
            accessorKey: "country",
            header: "Pais",
            size: 120,
          },
          {
            accessorKey: "region",
            header: "Region",
            size: 120,
          },
          {
            accessorKey: "city",
            header: "Ciudad",
            size: 140,
          },
        ],
      },
      {
        id: "numbers",
        header: "Operacion",
        columns: [
          {
            accessorKey: "qty",
            header: "Cantidad",
            cell: (value) => <span className="tabular-nums">{Number(value ?? 0)}</span>,
            aggregatedCell: (value) => <span className="tabular-nums font-semibold">{Number(value ?? 0)}</span>,
            size: 120,
          },
          {
            accessorKey: "amount",
            header: "Monto",
            cell: (value) => <span className="tabular-nums">{formatPEN(Number(value ?? 0))}</span>,
            aggregatedCell: (value) => (
              <span className="tabular-nums font-semibold">{formatPEN(Number(value ?? 0))}</span>
            ),
            size: 140,
          },
          {
            accessorKey: "tax",
            header: "Impuesto",
            cell: (value) => <span className="tabular-nums">{formatPEN(Number(value ?? 0))}</span>,
            aggregatedCell: (value) => (
              <span className="tabular-nums font-semibold">{formatPEN(Number(value ?? 0))}</span>
            ),
            size: 140,
          },
          {
            accessorKey: "total",
            header: "Total",
            cell: (value) => <span className="tabular-nums">{formatPEN(Number(value ?? 0))}</span>,
            aggregatedCell: (value) => (
              <span className="tabular-nums font-semibold">{formatPEN(Number(value ?? 0))}</span>
            ),
            size: 140,
          },
          {
            accessorKey: "createdAt",
            header: "Fecha",
            size: 120,
          },
        ],
      },
    ],
    [],
  );

  return (
    <main className="h-dvh bg-slate-50 p-4">
      <section className="mx-auto flex h-full max-w-7xl min-h-0 flex-col gap-3">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold text-slate-900">Table Playground</h1>
            <p className="mt-1 text-sm text-slate-500">ERP table: scroll interno, selection, actions, panels.</p>
          </div>

          <div className="flex items-center gap-2">
            <div className="text-xs text-slate-600">Selected: {selectedCount}</div>
            <button
              type="button"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              onClick={() => controller.selection.cleanSelection()}
            >
              Clear selection
            </button>
            <button
              type="button"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              onClick={() => controller.selection.appendSelectRows(enriched.slice(0, 3))}
            >
              Select first 3
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1">
          <AsyncCustomTable
            id="table-playground"
            title="Invoices"
            subtitle="Grouping, sorting, filter, paginación y aggregates."
            queryKey={["invoices", "playground"]}
            queryFn={async () => {
              await new Promise((r) => setTimeout(r, 600));
              // Simulated API failure rate (deterministic enough for demos).
              // if (Math.random() < 0.15) throw new Error("API error: timeout");
              return enriched;
            }}
            queryOptions={{
              staleTime: 10_000,
              refetchOnWindowFocus: false,
              retry: 0,
            }}
            defaultGrouping={["country"]}
            columns={columns}
            enablePagination={enablePagination}
            pageSize={pageSize}
            emptyMessage="No hay registros"
            sidePanel
            fillParentHeight
            controller={controller}
            toolbarSlot={
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="rounded-xl border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  onClick={() => controller.selection.replaceSelection(enriched.slice(10, 15))}
                >
                  Replace selection
                </button>
              </div>
            }
            belowToolbarSlot={(rows, api) => (
              <div className="flex flex-wrap items-center justify-between gap-2  bg-slate-50 px-3 py-2">
                <div className="text-xs text-slate-600">Rows: {enriched.length}</div>
                {rows.length > 0 ? (
                  <button
                    type="button"
                    className="rounded-md border  bg-white px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
                    onClick={() => api.clearSelection()}
                  >
                    Clear selected ({rows.length})
                  </button>
                ) : (
                  <div className="text-xs text-slate-500">No selection: :/</div>
                )}
              </div>
            )}
            getRowActions={(row) => [
              {
                icon: MdVisibility,
                label: "Ver",
                onSelect: () => {
                  controller.row.replaceSelection(row);
                },
              },
              {
                icon: MdContentCopy,
                label: "Copiar ID",
                onSelect: () => {
                  void navigator.clipboard?.writeText(row.id);
                },
              },
            ]}
            getBulkActions={(rows, api) => [
              {
                icon: <MdContentCopy className="h-4 w-4" aria-hidden="true" />,
                label: "Copy IDs",
                onSelect: () => {
                  void navigator.clipboard?.writeText(rows.map((r) => r.id).join(","));
                },
              },
              {
                icon: <MdDoneAll className="h-4 w-4" aria-hidden="true" />,
                label: "Done",
                onSelect: () => api.clearSelection(),
              },
              {
                icon: <MdDeleteOutline className="h-4 w-4" aria-hidden="true" />,
                label: "Fake delete",
                onSelect: () => api.clearSelection(),
              },
            ]}
          />
        </div>
      </section>
    </main>
  );
};
