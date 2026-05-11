import { useCallback, useEffect, useState, useTransition } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";
import { CardSelect } from "./CardSelect";
import type { SelectOption } from "./SelectOption";
import { toStringArray } from "../../utils/toStringArray";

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
