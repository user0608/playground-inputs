import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { useController } from "react-hook-form";
import classNames from "classnames";
import { FieldLayout } from "./FieldLayout";

type BooleanYesNoProps<TFormValues extends FieldValues> = {
  form: UseFormReturn<TFormValues>;
  name: Path<TFormValues>;
  label?: string;
  info?: string;
  required?: boolean;
  readOnly?: boolean;
  onChange?: (value: boolean) => void;
  onRefresh?: () => Promise<void> | void;
  className?: string;
  yesLabel?: string;
  noLabel?: string;
};

export const BooleanYesNo = <TFormValues extends FieldValues>({
  form,
  name,
  label,
  info,
  required,
  readOnly,
  onChange,
  onRefresh,
  className,
  yesLabel = "Sí",
  noLabel = "No",
}: BooleanYesNoProps<TFormValues>) => {
  const controller = useController({
    name,
    control: form.control,
  });

  const id = String(name);
  const error = controller.fieldState.error;
  const value = Boolean(controller.field.value);

  const setValue = (next: boolean) => {
    if (readOnly) return;
    controller.field.onChange(next);
    controller.field.onBlur();
    onChange?.(next);
  };

  return (
    <FieldLayout
      id={id}
      label={label}
      info={info}
      required={required}
      onRefresh={onRefresh}
      error={error?.message ? String(error.message) : undefined}
    >
      <div
        className={classNames(
          "inline-flex overflow-hidden rounded-lg border",
          error ? "border-red-300" : "border-slate-200",
          readOnly && "opacity-70",
          className,
        )}
      >
        <button
          type="button"
          disabled={readOnly}
          onClick={() => setValue(true)}
          className={classNames(
            "px-3 py-2 text-sm transition focus:outline-none focus:ring-2 focus:ring-slate-200",
            value ? "bg-slate-900 text-white" : "bg-white text-slate-700 hover:bg-slate-50",
          )}
          aria-pressed={value}
        >
          {yesLabel}
        </button>

        <div className="w-px bg-slate-200" />

        <button
          type="button"
          disabled={readOnly}
          onClick={() => setValue(false)}
          className={classNames(
            "px-3 py-2 text-sm transition focus:outline-none focus:ring-2 focus:ring-slate-200",
            !value ? "bg-slate-900 text-white" : "bg-white text-slate-700 hover:bg-slate-50",
          )}
          aria-pressed={!value}
        >
          {noLabel}
        </button>
      </div>
    </FieldLayout>
  );
};
