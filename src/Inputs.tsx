import { useCallback } from "react";
import { useForm, useWatch } from "react-hook-form";
import { FiMail, FiUser } from "react-icons/fi";
import { Input } from "./components/inputs/Input";
import { Select } from "./components/inputs/Select";
import { SearchSelect } from "./components/inputs/SearchSelect";
import { AsyncSearchSelect } from "./components/inputs/AsyncSearchSelect";

type FormValues = {
  username: string;
  email: string;
  search: string;
  readonly: string;
  small: string;
  country: string;
  countrySearch: string;
  countries: string[];
  asyncCountry: string;
  asyncCountries: string[];
};

const countryOptions = [
  { label: "Perú", value: "pe" },
  { label: "Chile", value: "cl" },
  { label: "Colombia", value: "co" },
  { label: "México", value: "mx" },
  { label: "Argentina", value: "ar" },
  { label: "Ecuador", value: "ec" },
  { label: "Uruguay", value: "uy" },
  { label: "Paraguay", value: "py" },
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
      countrySearch: "",
      countries: [],
      asyncCountry: "pe",
      asyncCountries: [],
    },
  });

  const values = useWatch({
    control: form.control,
  });

  const loadCountries = useCallback(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 800);
    });

    return countryOptions;
  }, []);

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
            <h1 className="text-2xl font-semibold text-slate-900">Inputs Playground</h1>

            <p className="mt-1 text-sm text-slate-500">
              Página para probar Input, Select, SearchSelect y AsyncSearchSelect.
            </p>
          </div>

          <div className="grid gap-8">
            <section className="grid gap-4">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Inputs</h2>

              <Input
                form={form}
                name="username"
                label="Usuario"
                info="Nombre público del usuario."
                placeholder="john_doe"
                icon={FiUser}
              />

              <Input
                form={form}
                name="email"
                label="Email"
                info="Usaremos este correo para notificaciones."
                placeholder="correo@dominio.com"
                type="email"
                icon={FiMail}
              />

              <Input
                form={form}
                name="search"
                label="Buscar"
                info="El icono ejecuta una acción."
                placeholder="Buscar producto"
                required={false}
                onIconClick={async () => {
                  console.log("search:", form.getValues("search"));
                }}
              />

              <Input form={form} name="readonly" label="Read only" required={false} readOnly />

              <Input form={form} name="small" label="Small" placeholder="Input pequeño" required={false} small />
            </section>

            <section className="grid gap-4">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Select nativo</h2>

              <Select
                form={form}
                name="country"
                label="País"
                info="Select básico sin buscador."
                placeholder="Selecciona un país"
                options={countryOptions.slice(0, 3)}
              />
            </section>

            <section className="grid gap-4">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">SearchSelect</h2>

              <SearchSelect
                form={form}
                name="countrySearch"
                label="País con buscador"
                info="Selección simple usando el componente custom."
                placeholder="Selecciona un país"
                searchPlaceholder="Buscar país..."
                options={countryOptions}
              />

              <SearchSelect
                form={form}
                name="countries"
                label="Países"
                info="Puedes seleccionar más de un país."
                multiple
                placeholder="Selecciona países"
                searchPlaceholder="Buscar países..."
                options={countryOptions}
                onRefresh={() => {
                  console.log("refresh multi search select");
                }}
              />
            </section>

            <section className="grid gap-4">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">AsyncSearchSelect</h2>

              <AsyncSearchSelect
                form={form}
                name="asyncCountry"
                label="País async"
                info="Carga las opciones al abrir el dropdown."
                placeholder="Selecciona un país"
                searchPlaceholder="Buscar país..."
                loadOptions={loadCountries}
              />

              <AsyncSearchSelect
                form={form}
                name="asyncCountries"
                label="Países async"
                info="Carga opciones async y permite selección múltiple."
                multiple
                placeholder="Selecciona países"
                searchPlaceholder="Buscar países..."
                loadOptions={loadCountries}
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
                form.setError("countries", {
                  type: "manual",
                  message: "Selecciona al menos un país",
                });
              }}
              className="rounded-md border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              Set countries error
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
