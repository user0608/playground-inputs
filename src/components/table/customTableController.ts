import { useRef } from "react";

type SelectRowFn<T> = (row: T | T[]) => void;
type SelectedRowsFn<T> = () => T[];

type RegisterProps<T> = {
  selection?: {
    selectRowFn: SelectRowFn<T>;
    cleanSelectionFn: () => void;
    getSelectedRowsFn: SelectedRowsFn<T>;
  };
  row?: {
    selectRowFn: (row: T) => void;
    cleanSelectionFn: () => void;
    getSelectedRowFn: () => T | undefined;
  };
};

type SelectionController<T> = {
  appendSelectRows: (rows: T | T[]) => void;
  replaceSelection: (rows: T | T[]) => void;
  cleanSelection: () => void;
  getSelectedRows: () => T[];
};

type RowController<T> = {
  selectRow: (row: T) => void;
  replaceSelection: (row: T) => void;
  cleanSelection: () => void;
  getSelectedRow: () => T | undefined;
};

export type CustomTableController<T> = {
  register: (props: RegisterProps<T>) => void;
  selection: SelectionController<T>;
  row: RowController<T>;
};

export type CustomTableControllerInternal<T> = {
  events: {
    selection: {
      changeRowsSelection: (rows: T[]) => void;
    };
    row: {
      changeRowSelection: (row?: T) => void;
    };
  };
  register: (props: RegisterProps<T>) => void;
} & CustomTableController<T>;

export const useCustomTableController = <TData>(props?: {
  selection?: {
    onChange?: (rows: TData[]) => void;
  };
  row?: {
    onChange?: (row?: TData) => void;
  };
}): CustomTableController<TData> => {
  const selectionSelectRowFnRef = useRef<SelectRowFn<TData> | undefined>(undefined);
  const selectionCleanSelectionFnRef = useRef<(() => void) | undefined>(undefined);
  const selectionGetSelectedRowsFnRef = useRef<SelectedRowsFn<TData> | undefined>(undefined);

  const rowSelectRowFnRef = useRef<((row: TData) => void) | undefined>(undefined);
  const rowCleanSelectionFnRef = useRef<(() => void) | undefined>(undefined);
  const rowGetSelectedRowFnRef = useRef<(() => TData | undefined) | undefined>(undefined);

  const changeRowsSelection = (rows: TData[]) => props?.selection?.onChange?.(rows);
  const changeRowSelection = (row?: TData) => props?.row?.onChange?.(row);

  // Define controllers inline to avoid passing refs through function arguments during render.
  const selection: SelectionController<TData> = {
    appendSelectRows: (rows) => selectionSelectRowFnRef.current?.(rows),
    replaceSelection: (rows) => {
      selectionCleanSelectionFnRef.current?.();
      setTimeout(() => selectionSelectRowFnRef.current?.(rows), 2);
    },
    cleanSelection: () => selectionCleanSelectionFnRef.current?.(),
    getSelectedRows: () => selectionGetSelectedRowsFnRef.current?.() ?? [],
  };

  const row: RowController<TData> = {
    selectRow: (rowValue) => rowSelectRowFnRef.current?.(rowValue),
    replaceSelection: (rowValue) => {
      rowCleanSelectionFnRef.current?.();
      setTimeout(() => rowSelectRowFnRef.current?.(rowValue), 2);
    },
    cleanSelection: () => rowCleanSelectionFnRef.current?.(),
    getSelectedRow: () => rowGetSelectedRowFnRef.current?.(),
  };

  const register = (registerProps: RegisterProps<TData>) => {
    if (registerProps.selection != null) {
      selectionSelectRowFnRef.current = registerProps.selection.selectRowFn;
      selectionCleanSelectionFnRef.current = registerProps.selection.cleanSelectionFn;
      selectionGetSelectedRowsFnRef.current = registerProps.selection.getSelectedRowsFn;
    }

    if (registerProps.row != null) {
      rowSelectRowFnRef.current = registerProps.row.selectRowFn;
      rowCleanSelectionFnRef.current = registerProps.row.cleanSelectionFn;
      rowGetSelectedRowFnRef.current = registerProps.row.getSelectedRowFn;
    }
  };

  return {
    register,
    events: {
      selection: {
        changeRowsSelection,
      },
      row: {
        changeRowSelection,
      },
    },
    selection,
    row,
  } as CustomTableControllerInternal<TData>;
};
