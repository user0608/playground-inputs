// Select.tsx
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { useController } from "react-hook-form";
import { FiChevronDown } from "react-icons/fi";
import classNames from "classnames";
import { FieldLayout } from "./FieldLayout";
import { fieldClassName } from "./fieldClassName";

type SelectOption = {
  label: string;
  value: string;
};

type SelectProps<TFormValues extends FieldValues> = {
  form: UseFormReturn<TFormValues>;
  name: Path<TFormValues>;
  options: SelectOption[];
  label?: string;
  info?: string;
  required?: boolean;
  className?: string;
  placeholder?: string;
  readOnly?: boolean;
  onChange?: (value: string) => void;
  small?: boolean;
  onRefresh?: () => Promise<void> | void;
};

export const Select = <TFormValues extends FieldValues>({
  form,
  name,
  options,
  label,
  info,
  required,
  className,
  placeholder,
  readOnly,
  onChange,
  small,
  onRefresh,
}: SelectProps<TFormValues>) => {
  const controller = useController({
    name,
    control: form.control,
  });

  const id = String(name);
  const error = controller.fieldState.error;

  return (
    <FieldLayout
      id={id}
      label={label}
      info={info}
      required={required}
      onRefresh={onRefresh}
      error={error?.message ? String(error.message) : undefined}
    >
      <div className="relative">
        <select
          id={id}
          name={controller.field.name}
          value={String(controller.field.value ?? "")}
          disabled={readOnly}
          onBlur={() => controller.field.onBlur()}
          onChange={(event) => {
            const value = event.target.value;

            controller.field.onChange(value);
            onChange?.(value);
          }}
          className={classNames(
            fieldClassName({
              small,
              error: Boolean(error),
              className,
              withRightIcon: true,
              disabled: readOnly,
            }),
            "appearance-none",
          )}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}

          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <FiChevronDown
          size={small ? 16 : 18}
          className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-500"
        />
      </div>
    </FieldLayout>
  );
};
