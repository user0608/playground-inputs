import { useRef, type MutableRefObject } from "react";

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

const createSelectionController = <TData>(refs: {
  selectRowFnRef: MutableRefObject<SelectRowFn<TData> | undefined>;
  cleanSelectionFnRef: MutableRefObject<(() => void) | undefined>;
  getSelectedRowsFnRef: MutableRefObject<SelectedRowsFn<TData> | undefined>;
}): SelectionController<TData> => {
  const appendSelectRows = (rows: TData | TData[]) => {
    if (refs.selectRowFnRef.current == null) return;
    refs.selectRowFnRef.current(rows);
  };

  const replaceSelection = (rows: TData | TData[]) => {
    if (refs.cleanSelectionFnRef.current == null) return;
    refs.cleanSelectionFnRef.current();
    setTimeout(() => appendSelectRows(rows), 2);
  };

  const cleanSelection = () => {
    if (refs.cleanSelectionFnRef.current == null) return;
    refs.cleanSelectionFnRef.current();
  };

  const getSelectedRows = (): TData[] => {
    if (refs.getSelectedRowsFnRef.current == null) return [];
    return refs.getSelectedRowsFnRef.current();
  };

  return {
    appendSelectRows,
    replaceSelection,
    cleanSelection,
    getSelectedRows,
  };
};

const createRowController = <TData>(refs: {
  selectRowFnRef: MutableRefObject<((row: TData) => void) | undefined>;
  cleanSelectionFnRef: MutableRefObject<(() => void) | undefined>;
  getSelectedRowFnRef: MutableRefObject<(() => TData | undefined) | undefined>;
}): RowController<TData> => {
  const selectRow = (row: TData) => {
    if (refs.selectRowFnRef.current == null) return;
    refs.selectRowFnRef.current(row);
  };

  const replaceSelection = (row: TData) => {
    if (refs.cleanSelectionFnRef.current == null) return;
    refs.cleanSelectionFnRef.current();
    setTimeout(() => selectRow(row), 2);
  };

  const cleanSelection = () => {
    if (refs.cleanSelectionFnRef.current == null) return;
    refs.cleanSelectionFnRef.current();
  };

  const getSelectedRow = (): TData | undefined => {
    if (refs.getSelectedRowFnRef.current == null) return undefined;
    return refs.getSelectedRowFnRef.current();
  };

  return {
    selectRow,
    replaceSelection,
    cleanSelection,
    getSelectedRow,
  };
};

export const useCustomTableController = <TData>(props?: {
  selection?: {
    onChange?: (rows: TData[]) => void;
  };
  row?: {
    onChange?: (row?: TData) => void;
  };
}): CustomTableController<TData> => {
  const selection_selectRowFnRef = useRef<SelectRowFn<TData> | undefined>(undefined);
  const selection_cleanSelectionFnRef = useRef<(() => void) | undefined>(undefined);
  const selection_getSelectedRowsFnRef = useRef<SelectedRowsFn<TData> | undefined>(undefined);

  const row_selectRowFnRef = useRef<((row: TData) => void) | undefined>(undefined);
  const row_cleanSelectionFnRef = useRef<(() => void) | undefined>(undefined);
  const row_getSelectedRowFnRef = useRef<(() => TData | undefined) | undefined>(undefined);

  const changeRowsSelection = (rows: TData[]) => props?.selection?.onChange?.(rows);
  const changeRowSelection = (row?: TData) => props?.row?.onChange?.(row);

  const selection = createSelectionController({
    selectRowFnRef: selection_selectRowFnRef,
    cleanSelectionFnRef: selection_cleanSelectionFnRef,
    getSelectedRowsFnRef: selection_getSelectedRowsFnRef,
  });

  const row = createRowController({
    selectRowFnRef: row_selectRowFnRef,
    cleanSelectionFnRef: row_cleanSelectionFnRef,
    getSelectedRowFnRef: row_getSelectedRowFnRef,
  });

  const register = (registerProps: RegisterProps<TData>) => {
    if (registerProps.selection != null) {
      selection_selectRowFnRef.current = registerProps.selection.selectRowFn;
      selection_cleanSelectionFnRef.current = registerProps.selection.cleanSelectionFn;
      selection_getSelectedRowsFnRef.current = registerProps.selection.getSelectedRowsFn;
    }

    if (registerProps.row != null) {
      row_selectRowFnRef.current = registerProps.row.selectRowFn;
      row_cleanSelectionFnRef.current = registerProps.row.cleanSelectionFn;
      row_getSelectedRowFnRef.current = registerProps.row.getSelectedRowFn;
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
