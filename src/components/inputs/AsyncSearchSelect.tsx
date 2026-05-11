import { useCallback } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";
import { SearchSelect } from "./SearchSelect";
import { toStringArray } from "../../utils/toStringArray";
import type { SelectOption } from "./SelectOption";
import { useAsyncOptions } from "./useAsyncOptions";

type AsyncSearchSelectProps<TFormValues extends FieldValues> = {
  form: UseFormReturn<TFormValues>;
  name: Path<TFormValues>;
  loadOptions: () => Promise<SelectOption[]>;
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

  const selectedValues = multiple ? toStringArray(value) : value ? [String(value)] : [];

  const hasInitialValue = selectedValues.length > 0;

  const { options, loaded, error, isPending, refresh } = useAsyncOptions<SelectOption>({
    loadOptions,
    loadOnMount: false,
    loadOnInitialValue: true,
    hasInitialValue,
  });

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
