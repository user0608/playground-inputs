import { useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { FiMail, FiUser } from "react-icons/fi";
import type { ColumnDef } from "@tanstack/react-table";
import { Input } from "./components/inputs/Input";
import { Select } from "./components/inputs/Select";
import { SearchSelect } from "./components/inputs/SearchSelect";
import { AsyncSearchSelect } from "./components/inputs/AsyncSearchSelect";
import { SearchTableSelect } from "./components/inputs/SearchTableSelect";
import { CardSelect } from "./components/inputs/CardSelect";
import { AsyncCardSelect } from "./components/inputs/AsyncCardSelect";
import { AsyncSearchTableSelect } from "./components/inputs/AsyncSearchTableSelect";
import { BooleanCheckbox } from "./components/inputs/BooleanCheckbox";
import { BooleanSelect } from "./components/inputs/BooleanSelect";
import type { SelectOption } from "./components/inputs/SelectOption";

type Customer = SelectOption<{
  ruc: string;
  city: string;
  status: string;
}>;

type FormValues = {
  username: string;
  email: string;
  search: string;
  readonly: string;
  small: string;
  country: string;
  countries: string[];
  cardCountry: string;
  cardCountries: string[];
  asyncCardCountry: string;
  asyncCardCountries: string[];
  randomOption: string;
  randomOptions: string[];

  asyncCountry: string;
  asyncCountries: string[];

  customer: string;
  customers: string[];
  readonlyCustomer: string;
  asyncCustomer: string;
  asyncCustomers: string[];

  checkboxFlag: boolean;
  yesNoFlag: boolean;
};

const countries: SelectOption[] = [
  { label: "Perú", value: "pe" },
  { label: "Chile", value: "cl" },
  { label: "Colombia", value: "co" },
];

const customers: Customer[] = [
  { value: "1", label: "Acme SAC", ruc: "20123456789", city: "Lima", status: "Activo" },
  { value: "2", label: "Globex Perú", ruc: "20987654321", city: "Arequipa", status: "Activo" },
  { value: "3", label: "Inka Foods", ruc: "20456789123", city: "Cusco", status: "Suspendido" },
  { value: "4", label: "Andes Logistics", ruc: "20678912345", city: "Lima", status: "Activo" },
  { value: "5", label: "Pacific Retail", ruc: "20555111222", city: "Trujillo", status: "Activo" },
  { value: "6", label: "Amazonía Export", ruc: "20333111444", city: "Iquitos", status: "Inactivo" },
  { value: "7", label: "Soluciones Norte", ruc: "20777888999", city: "Piura", status: "Activo" },
  { value: "8", label: "Textiles Sur", ruc: "20222444555", city: "Tacna", status: "Activo" },
  { value: "9", label: "Mercado Central", ruc: "20888111222", city: "Lima", status: "Suspendido" },
  { value: "10", label: "DataBridge", ruc: "20999123456", city: "Huancayo", status: "Activo" },
  { value: "11", label: "Nova Consulting", ruc: "20111999888", city: "Chiclayo", status: "Activo" },
  { value: "12", label: "Altura Mining", ruc: "20666123456", city: "Cajamarca", status: "Inactivo" },
];

export const PlaygroundPage = () => {
  const form = useForm<FormValues>({
    defaultValues: {
      username: "",
      email: "",
      search: "",
      readonly: "Campo solo lectura",
      small: "",
      country: "",
      countries: [],
      cardCountry: "",
      cardCountries: [],
      asyncCardCountry: "",
      asyncCardCountries: [],
      randomOption: "",
      randomOptions: [],

      asyncCountry: "",
      asyncCountries: [],

      customer: "",
      customers: [],
      readonlyCustomer: "1",
      asyncCustomer: "",
      asyncCustomers: [],

      checkboxFlag: false,
      yesNoFlag: false,
    },
  });

  const values = useWatch({
    control: form.control,
  });

  const onSubmit = (data: FormValues) => {
    console.log("submit", data);
  };

  const customerColumns = useMemo<ColumnDef<Customer, unknown>[]>(
    () => [
      {
        accessorKey: "ruc",
        header: "RUC",
        cell: ({ row }) => <span className="block truncate text-slate-600">{row.original.ruc}</span>,
      },
      {
        accessorKey: "city",
        header: "Ciudad",
        cell: ({ row }) => <span className="block truncate text-slate-600">{row.original.city}</span>,
      },
      {
        accessorKey: "status",
        header: "Estado",
        cell: ({ row }) => <span className="block truncate text-slate-600">{row.original.status}</span>,
      },
    ],
    [],
  );

  const randomOptions1000 = useMemo<SelectOption[]>(() => {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    const makeToken = () =>
      Array.from({ length: 6 })
        .map(() => alphabet[Math.floor(Math.random() * alphabet.length)])
        .join("");

    return Array.from({ length: 10000 }).map((_, index) => {
      const token = makeToken();
      return {
        label: `Opción ${index + 1} (${token})`,
        value: token,
      };
    });
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <section className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1fr_420px]">
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-slate-900">Inputs Playground</h1>
            <p className="mt-1 text-sm text-slate-500">Página única para probar todos los inputs actuales.</p>
          </div>

          <div className="grid gap-8">
            <section className="grid gap-5">
              <h2 className="text-sm font-semibold text-slate-900">Inputs</h2>

              <Input
                form={form}
                name="username"
                label="Usuario"
                info="Campo requerido"
                placeholder="john_doe"
                icon={FiUser}
              />

              <Input
                form={form}
                name="email"
                label="Email"
                placeholder="correo@dominio.com"
                type="email"
                icon={FiMail}
              />

              <Input
                form={form}
                name="search"
                label="Buscar"
                placeholder="Buscar producto"
                onIconClick={async () => {
                  console.log("search:", form.getValues("search"));
                }}
              />

              <Input form={form} name="readonly" label="Read only" readOnly />
              <Input form={form} name="small" label="Small" placeholder="Input pequeño" small />

              <div className="grid gap-5 pt-2">
                <h3 className="text-sm font-semibold text-slate-900">Boolean</h3>

                <BooleanCheckbox form={form} name="checkboxFlag" label="Checkbox boolean" />
                <BooleanSelect form={form} name="yesNoFlag" label="Select Sí/No" placeholder="Selecciona" />
              </div>
            </section>

            <section className="grid gap-5">
              <h2 className="text-sm font-semibold text-slate-900">Selects</h2>

              <Select
                form={form}
                name="country"
                label="País"
                placeholder="Selecciona un país"
                options={countries}
              />

              <SearchSelect
                form={form}
                name="countries"
                label="Países"
                multiple
                placeholder="Selecciona países"
                options={countries}
              />

              <SearchSelect
                form={form}
                name="randomOption"
                label="Opciones aleatorias"
                placeholder="Selecciona una opción"
                options={randomOptions1000}
              />

              <SearchSelect
                form={form}
                name="randomOptions"
                label="Opciones aleatorias (multiple)"
                multiple
                placeholder="Selecciona opciones"
                options={randomOptions1000}
              />

              <CardSelect
                form={form}
                name="cardCountry"
                label="País (cards)"
                info="Click selecciona. Click sobre el seleccionado deselecciona."
                options={countries}
              />

              <CardSelect
                form={form}
                name="cardCountries"
                label="Países (cards)"
                info="Modo múltiple para filtros."
                multiple
                options={countries}
              />

              <AsyncCardSelect
                form={form}
                name="asyncCardCountry"
                label="País (cards async)"
                loadOptions={async () => {
                  await new Promise((resolve) => setTimeout(resolve, 600));
                  return countries;
                }}
              />

              <AsyncCardSelect
                form={form}
                name="asyncCardCountries"
                label="Países (cards async)"
                multiple
                loadOptions={async () => {
                  await new Promise((resolve) => setTimeout(resolve, 600));
                  return countries;
                }}
              />

              <AsyncSearchSelect
                form={form}
                name="asyncCountry"
                label="País (async)"
                placeholder="Selecciona (carga async)"
                loadOptions={async () => {
                  await new Promise((resolve) => setTimeout(resolve, 600));
                  return countries;
                }}
              />

              <AsyncSearchSelect
                form={form}
                name="asyncCountries"
                label="Países (async)"
                multiple
                placeholder="Selecciona (carga async)"
                loadOptions={async () => {
                  await new Promise((resolve) => setTimeout(resolve, 600));
                  return countries;
                }}
              />
            </section>

            <section className="grid gap-6">
              <h2 className="text-sm font-semibold text-slate-900">SearchTableSelect</h2>

              <SearchTableSelect
                form={form}
                name="customer"
                label="Cliente"
                info="Selección simple desde una tabla (con columnas extra y búsqueda por varias keys)."
                options={customers}
                columns={customerColumns}
                searchKeys={["label", "ruc", "city", "status"]}
                onRefresh={() => {
                  console.log("refresh customer");
                }}
              />

              <SearchTableSelect
                form={form}
                name="customers"
                label="Clientes"
                info="Selección múltiple desde una tabla."
                multiple
                options={customers}
                columns={customerColumns}
                searchKeys={["label", "ruc", "city", "status"]}
                onRefresh={() => {
                  console.log("refresh customers");
                }}
              />

              <SearchTableSelect
                form={form}
                name="readonlyCustomer"
                label="Cliente readOnly"
                info="Este campo está bloqueado."
                options={customers}
                columns={customerColumns}
                searchKeys={["label", "ruc", "city", "status"]}
                readOnly
              />

              <AsyncSearchTableSelect
                form={form}
                name="asyncCustomer"
                label="Cliente (table async)"
                info="Opciones cargadas async."
                loadOptions={async () => {
                  await new Promise((resolve) => setTimeout(resolve, 700));
                  return customers;
                }}
                columns={customerColumns}
                searchKeys={["label", "ruc", "city", "status"]}
              />

              <AsyncSearchTableSelect
                form={form}
                name="asyncCustomers"
                label="Clientes (table async)"
                multiple
                info="Opciones cargadas async (multiple)."
                loadOptions={async () => {
                  await new Promise((resolve) => setTimeout(resolve, 700));
                  return customers;
                }}
                columns={customerColumns}
                searchKeys={["label", "ruc", "city", "status"]}
              />
            </section>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="submit"
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Submit
            </button>

            <button
              type="button"
              onClick={() => form.reset()}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Reset
            </button>

            <button
              type="button"
              onClick={() => {
                form.setError("email", {
                  type: "manual",
                  message: "Error seteado manualmente",
                });
              }}
              className="rounded-md border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              Set email error
            </button>

            <button
              type="button"
              onClick={() => {
                form.setError("customer", {
                  type: "manual",
                  message: "Selecciona un cliente",
                });
              }}
              className="rounded-md border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              Set table error
            </button>

            <button
              type="button"
              onClick={() => form.clearErrors()}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Clear errors
            </button>
          </div>
        </form>

        <aside className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Estado del form</h2>

          <div className="mt-4 grid gap-4">
            <div>
              <p className="mb-1 text-xs font-medium uppercase text-slate-500">values</p>
              <pre className="max-h-80 overflow-auto rounded-md bg-slate-100 p-3 text-sm">
                {JSON.stringify(values, null, 2)}
              </pre>
            </div>

            <div>
              <p className="mb-1 text-xs font-medium uppercase text-slate-500">errors</p>
              <pre className="max-h-72 overflow-auto rounded-md bg-slate-100 p-3 text-sm">
                {JSON.stringify(form.formState.errors, null, 2)}
              </pre>
            </div>

            <div>
              <p className="mb-1 text-xs font-medium uppercase text-slate-500">formState</p>
              <pre className="rounded-md bg-slate-100 p-3 text-sm">
                {JSON.stringify(
                  {
                    isDirty: form.formState.isDirty,
                    isValid: form.formState.isValid,
                    isSubmitting: form.formState.isSubmitting,
                  },
                  null,
                  2,
                )}
              </pre>
            </div>
          </div>
        </aside>
      </section>
    </main>
  );
};
