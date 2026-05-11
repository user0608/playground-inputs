import { useCallback, useEffect, useState, useTransition } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";
import type { ColumnDef } from "@tanstack/react-table";
import { SearchTableSelect } from "./SearchTableSelect";
import type { SelectOption } from "./SelectOption";
import { toStringArray } from "../../utils/toStringArray";

type AsyncSearchTableSelectProps<TFormValues extends FieldValues, TOption extends SelectOption = SelectOption> = {
  form: UseFormReturn<TFormValues>;
  name: Path<TFormValues>;
  loadOptions: () => Promise<TOption[]>;
  columns?: ColumnDef<TOption, unknown>[];
  searchKeys?: readonly string[];
  label?: string;
  info?: string;
  required?: boolean;
  multiple?: boolean;
  emptyMessage?: string;
  readOnly?: boolean;
  pageSize?: number;
  onChange?: (value: string | string[]) => void;
  loadOnMount?: boolean;
};

export const AsyncSearchTableSelect = <TFormValues extends FieldValues, TOption extends SelectOption = SelectOption>({
  form,
  name,
  loadOptions,
  columns,
  searchKeys,
  label,
  info,
  required,
  multiple = false,
  emptyMessage,
  readOnly,
  pageSize,
  onChange,
  loadOnMount = true,
}: AsyncSearchTableSelectProps<TFormValues, TOption>) => {
  const value = useWatch({
    control: form.control,
    name,
  });

  const selectedValues = multiple ? toStringArray(value) : value ? [String(value)] : [];
  const hasInitialValue = selectedValues.length > 0;

  const [options, setOptions] = useState<TOption[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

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
    if (loaded || isPending) return;

    if (loadOnMount) {
      refresh();
      return;
    }

    if (!hasInitialValue) return;

    queueMicrotask(() => {
      refresh();
    });
  }, [hasInitialValue, isPending, loadOnMount, loaded, refresh]);

  return (
    <SearchTableSelect
      form={form}
      name={name}
      options={options}
      columns={columns}
      searchKeys={searchKeys}
      label={label}
      info={error ?? info}
      required={required}
      multiple={multiple}
      emptyMessage={error ?? emptyMessage}
      readOnly={readOnly || isPending}
      loading={isPending}
      pageSize={pageSize}
      onChange={onChange}
      onRefresh={refresh}
    />
  );
};
