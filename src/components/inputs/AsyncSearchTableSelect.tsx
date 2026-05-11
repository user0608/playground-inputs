import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";
import type { ColumnDef } from "@tanstack/react-table";
import { SearchTableSelect } from "./SearchTableSelect";
import type { SelectOption } from "./SelectOption";
import { toStringArray } from "../../utils/toStringArray";
import { useAsyncOptions } from "./useAsyncOptions";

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

  const { options, error, isPending, refresh } = useAsyncOptions<TOption>({
    loadOptions,
    loadOnMount,
    loadOnInitialValue: !loadOnMount,
    hasInitialValue,
  });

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
