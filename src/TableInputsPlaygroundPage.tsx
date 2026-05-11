import { useForm, useWatch } from "react-hook-form";
import { SearchTableSelect } from "./components/inputs/SearchTableSelect";

type Customer = {
  value: string;
  label: string;
  ruc: string;
  city: string;
  status: string;
};

type FormValues = {
  customer: string;
  customers: string[];
  readonlyCustomer: string;
};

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

export const TableInputsPlaygroundPage = () => {
  const form = useForm<FormValues>({
    defaultValues: {
      customer: "",
      customers: [],
      readonlyCustomer: "1",
    },
  });

  const values = useWatch({
    control: form.control,
  });

  const onSubmit = (data: FormValues) => {
    console.log("submit", data);
  };

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <section className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1fr_420px]">
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-slate-900">SearchTableSelect Playground</h1>

            <p className="mt-1 text-sm text-slate-500">
              Página para probar selección simple, múltiple, readOnly, errores y refresh.
            </p>
          </div>

          <div className="grid gap-6">
            <SearchTableSelect
              form={form}
              name="customer"
              label="Cliente"
              info="Selección simple desde una tabla."
              options={customers}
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
              readOnly
            />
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
                form.setError("customer", {
                  type: "manual",
                  message: "Selecciona un cliente",
                });
              }}
              className="rounded-md border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              Set simple error
            </button>

            <button
              type="button"
              onClick={() => {
                form.setError("customers", {
                  type: "manual",
                  message: "Selecciona al menos un cliente",
                });
              }}
              className="rounded-md border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              Set multiple error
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
