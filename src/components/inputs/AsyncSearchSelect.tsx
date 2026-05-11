import { useCallback, useEffect, useState, useTransition } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";
import { SearchSelect } from "./SearchSelect";
import { toStringArray } from "../../utils/toStringArray";

type SearchSelectOption = {
  label: string;
  value: string;
};

type AsyncSearchSelectProps<TFormValues extends FieldValues> = {
  form: UseFormReturn<TFormValues>;
  name: Path<TFormValues>;
  loadOptions: () => Promise<SearchSelectOption[]>;
  label?: string;
  info?: string;
  required?: boolean;
  multiple?: boolean;
  className?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  readOnly?: boolean;
  small?: boolean;
  onChange?: (value: string | string[]) => void;
};

export const AsyncSearchSelect = <TFormValues extends FieldValues>({
  form,
  name,
  loadOptions,
  label,
  info,
  required,
  multiple = false,
  className,
  placeholder = "Seleccionar",
  searchPlaceholder,
  emptyMessage = "No hay resultados",
  readOnly,
  small,
  onChange,
}: AsyncSearchSelectProps<TFormValues>) => {
  const value = useWatch({
    control: form.control,
    name,
  });

  const [options, setOptions] = useState<SearchSelectOption[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  const selectedValues = multiple ? toStringArray(value) : value ? [String(value)] : [];

  const hasInitialValue = selectedValues.length > 0;

  const refresh = useCallback(() => {
    startTransition(async () => {
      setError(undefined);

      try {
        const nextOptions = await loadOptions();

        setOptions(nextOptions);
        setLoaded(true);
      } catch {
        setError("No se pudieron cargar las opciones");
      }
    });
  }, [loadOptions]);

  useEffect(() => {
    if (!hasInitialValue || loaded || isPending) return;

    queueMicrotask(() => {
      refresh();
    });
  }, [hasInitialValue, loaded, isPending, refresh]);

  const handleOpen = useCallback(() => {
    if (loaded || isPending) return;

    refresh();
  }, [loaded, isPending, refresh]);

  return (
    <SearchSelect
      form={form}
      name={name}
      options={options}
      label={label}
      info={info}
      required={required}
      multiple={multiple}
      className={className}
      placeholder={isPending ? "Cargando..." : placeholder}
      searchPlaceholder={searchPlaceholder}
      emptyMessage={error ?? emptyMessage}
      readOnly={readOnly || isPending}
      small={small}
      onChange={onChange}
      onRefresh={refresh}
      onOpen={handleOpen}
      loading={isPending}
    />
  );
};
