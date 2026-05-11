import classNames from "classnames";

export const fieldClassName = ({
  small,
  error,
  className,
  withRightIcon,
  disabled,
  readOnly,
}: {
  small?: boolean;
  error?: boolean;
  className?: string;
  withRightIcon?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
}) =>
  classNames(
    "w-full rounded-md border text-sm text-slate-900 shadow-sm outline-none",
    "placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-200",
    "disabled:cursor-not-allowed disabled:opacity-60",
    small ? "h-8 px-2" : "h-10 px-3",
    withRightIcon && "pr-10",
    disabled || readOnly ? "bg-slate-50" : "bg-white",
    error ? "border-red-500 focus:border-red-500 focus:ring-red-100" : "border-slate-300",
    className,
  );
