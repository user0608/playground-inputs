import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";
import { CardSelect } from "./CardSelect";
import type { SelectOption } from "./SelectOption";
import { toStringArray } from "../../utils/toStringArray";
import { useAsyncOptions } from "./useAsyncOptions";

type AsyncCardSelectProps<TFormValues extends FieldValues, TOption extends SelectOption = SelectOption> = {
  form: UseFormReturn<TFormValues>;
  name: Path<TFormValues>;
  loadOptions: () => Promise<TOption[]>;
  label?: string;
  info?: string;
  required?: boolean;
  multiple?: boolean;
  readOnly?: boolean;
  onChange?: (value: string | string[]) => void;
  className?: string;
  loadOnMount?: boolean;
};

export const AsyncCardSelect = <TFormValues extends FieldValues, TOption extends SelectOption = SelectOption>({
  form,
  name,
  loadOptions,
  label,
  info,
  required,
  multiple = false,
  readOnly,
  onChange,
  className,
  loadOnMount = true,
}: AsyncCardSelectProps<TFormValues, TOption>) => {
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
    <CardSelect
      form={form}
      name={name}
      options={options}
      label={label}
      info={error ?? info}
      required={required}
      multiple={multiple}
      readOnly={readOnly || isPending}
      loading={isPending}
      onChange={onChange}
      onRefresh={refresh}
      className={className}
    />
  );
};
