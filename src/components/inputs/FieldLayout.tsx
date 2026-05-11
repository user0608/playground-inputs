import type React from "react";
import { FiInfo, FiRefreshCw } from "react-icons/fi";
import classNames from "classnames";

type FieldLayoutProps = {
  id: string;
  label?: string;
  info?: string;
  error?: string;
  required?: boolean;
  onRefresh?: () => Promise<void> | void;
  loading?: boolean;
  children: React.ReactNode;
};

export const FieldLayout = ({
  id,
  label,
  info,
  error,
  required = true,
  onRefresh,
  loading = false,
  children,
}: FieldLayoutProps) => {
  return (
    <div className="grid gap-1.5">
      {label && (
        <div className="flex items-center gap-1.5">
          <label htmlFor={id} className="text-sm font-medium text-slate-900">
            {label}
          </label>

          {required && <span className="text-sm font-medium text-red-500">*</span>}

          {info && (
            <span className="group relative inline-flex">
              <button
                type="button"
                aria-label={info}
                className="inline-flex h-4 w-4 items-center justify-center rounded-full text-slate-400 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-200"
              >
                <FiInfo size={14} />
              </button>

              <span
                role="tooltip"
                className={classNames(
                  "pointer-events-none absolute left-1/2 top-full z-50 mt-1 hidden w-max max-w-64 -translate-x-1/2 rounded-md bg-slate-900 px-2 py-1.5 text-xs font-normal leading-relaxed text-white shadow-md",
                  "group-hover:block group-focus-within:block",
                )}
              >
                {info}
              </span>
            </span>
          )}

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              aria-label="Actualizar"
              className="inline-flex h-4 w-4 items-center justify-center rounded-full text-slate-400 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-200"
              disabled={loading}
            >
              <FiRefreshCw size={14} />
            </button>
          )}
        </div>
      )}

      {children}

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
};
