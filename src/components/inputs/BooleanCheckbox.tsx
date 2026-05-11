import { useId } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { useController } from "react-hook-form";
import classNames from "classnames";
import { FieldLayout } from "./FieldLayout";

type BooleanCheckboxProps<TFormValues extends FieldValues> = {
  form: UseFormReturn<TFormValues>;
  name: Path<TFormValues>;
  label?: string;
  info?: string;
  required?: boolean;
  readOnly?: boolean;
  className?: string;
  onChange?: (value: boolean) => void;
  onRefresh?: () => Promise<void> | void;
};

export const BooleanCheckbox = <TFormValues extends FieldValues>({
  form,
  name,
  label,
  info,
  required,
  readOnly,
  className,
  onChange,
  onRefresh,
}: BooleanCheckboxProps<TFormValues>) => {
  const controller = useController({
    name,
    control: form.control,
  });

  const autoId = useId();
  const id = `${String(name)}-${autoId}`;
  const error = controller.fieldState.error;
  const checked = Boolean(controller.field.value);

  return (
    <FieldLayout
      id={id}
      label={label}
      info={info}
      required={required}
      onRefresh={onRefresh}
      error={error?.message ? String(error.message) : undefined}
    >
      <label
        htmlFor={id}
        className={classNames(
          "flex items-center gap-2 rounded-md border px-3 py-2 text-sm",
          error ? "border-red-300" : "border-slate-200",
          readOnly ? "bg-slate-50 text-slate-500" : "bg-white text-slate-700",
          !readOnly && "hover:bg-slate-50",
          className,
        )}
      >
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={readOnly}
          onBlur={() => controller.field.onBlur()}
          onChange={(event) => {
            const next = event.target.checked;
            controller.field.onChange(next);
            onChange?.(next);
          }}
          className="h-4 w-4 accent-slate-900"
        />
        <span className="select-none">{checked ? "Sí" : "No"}</span>
      </label>
    </FieldLayout>
  );
};
