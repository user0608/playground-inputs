import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { useController } from "react-hook-form";
import classNames from "classnames";
import { FieldLayout } from "./FieldLayout";
import type { SelectOption } from "./SelectOption";
import { toStringArray } from "../../utils/toStringArray";

type CardSelectProps<TFormValues extends FieldValues, TOption extends SelectOption = SelectOption> = {
  form: UseFormReturn<TFormValues>;
  name: Path<TFormValues>;
  options: TOption[];
  label?: string;
  info?: string;
  required?: boolean;
  multiple?: boolean;
  readOnly?: boolean;
  loading?: boolean;
  onChange?: (value: string | string[]) => void;
  onRefresh?: () => Promise<void> | void;
  className?: string;
};

export const CardSelect = <TFormValues extends FieldValues, TOption extends SelectOption = SelectOption>({
  form,
  name,
  options,
  label,
  info,
  required,
  multiple = false,
  readOnly,
  loading = false,
  onChange,
  onRefresh,
  className,
}: CardSelectProps<TFormValues, TOption>) => {
  const controller = useController({
    name,
    control: form.control,
  });

  const id = String(name);
  const error = controller.fieldState.error;

  const selectedValues = multiple
    ? toStringArray(controller.field.value)
    : controller.field.value
      ? [String(controller.field.value)]
      : [];

  const updateValue = (value: string | string[]) => {
    controller.field.onChange(value);
    onChange?.(value);
  };

  const toggleValue = (value: string) => {
    if (readOnly || loading) return;

    if (!multiple) {
      // Same click deselects.
      updateValue(selectedValues.includes(value) ? "" : value);
      controller.field.onBlur();
      return;
    }

    const nextValue = selectedValues.includes(value)
      ? selectedValues.filter((selectedValue) => selectedValue !== value)
      : [...selectedValues, value];

    updateValue(nextValue);
    controller.field.onBlur();
  };

  return (
    <FieldLayout
      id={id}
      label={label}
      info={info}
      required={required}
      onRefresh={onRefresh}
      error={error?.message ? String(error.message) : undefined}
      loading={loading}
    >
      <div
        role={multiple ? "group" : "radiogroup"}
        aria-labelledby={label ? id : undefined}
        className={classNames("flex flex-wrap gap-2", className)}
      >
        {options.map((option) => {
          const selected = selectedValues.includes(option.value);

          return (
            <button
              key={option.value}
              type="button"
              disabled={readOnly || loading}
              onClick={() => toggleValue(option.value)}
              className={classNames(
                "inline-flex items-center rounded-lg border px-3 py-2 text-sm transition",
                "focus:outline-none focus:ring-2 focus:ring-slate-200 disabled:cursor-not-allowed disabled:opacity-60",
                selected
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50",
              )}
              aria-pressed={selected}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </FieldLayout>
  );
};
