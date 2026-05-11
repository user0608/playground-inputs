import { type SortingState } from "@tanstack/react-table";
import { useMemo, useState } from "react";

type LimitOffset = {
  limit: number;
  offset: number;
};

function paginate<T>(array: T[], limit: number, offset: number): T[] {
  if (limit <= 0) return [];

  const safeOffset = Math.max(0, offset);

  if (safeOffset >= array.length) return [];

  return array.slice(safeOffset, safeOffset + limit);
}

export const defaultOnSortFunc = <T>(a: T, b: T, columnId: string): number => {
  const aValue = (a as Record<string, unknown>)?.[columnId];
  const bValue = (b as Record<string, unknown>)?.[columnId];

  if (aValue == null && bValue == null) return 0;
  if (aValue == null) return -1;
  if (bValue == null) return 1;

  if (typeof aValue === "boolean" && typeof bValue === "boolean") {
    return Number(aValue) - Number(bValue);
  }

  if (typeof aValue === "number" && typeof bValue === "number") {
    return aValue - bValue;
  }

  if (aValue instanceof Date && bValue instanceof Date) {
    return aValue.getTime() - bValue.getTime();
  }

  if (typeof aValue === "string" && typeof bValue === "string") {
    return aValue.localeCompare(bValue, undefined, { sensitivity: "base" });
  }

  return String(aValue).localeCompare(String(bValue), undefined, { sensitivity: "base" });
};

export const useArrayPaginator = <T>(
  array: T[],
  opts?: {
    limit?: number;
    onSortFunc?: (a: T, b: T, columnId: string) => number;
    strictSort?: boolean;
  },
) => {
  const [sorting, setSorting] = useState<SortingState>([]);

  const [pageState, setPageState] = useState<LimitOffset>(() => ({
    limit: Math.max(1, opts?.limit ?? 100),
    offset: 0,
  }));

  const limit = Math.max(1, pageState.limit);
  const offset = Math.max(0, pageState.offset);
  const safeOffset = offset >= array.length ? 0 : offset;

  const setLimitOffset = ({ limit, offset }: LimitOffset) => {
    setPageState({
      limit: Math.max(1, limit),
      offset: Math.max(0, offset),
    });
  };

  const pageData = useMemo(() => {
    if (array.length === 0) return [];

    const sortedArray = [...array];

    if (sorting.length > 0) {
      const sortFn = opts?.onSortFunc ?? defaultOnSortFunc;
      const strictSort = opts?.strictSort ?? false;

      sortedArray.sort((a, b) => {
        for (const { id, desc } of sorting) {
          if (strictSort) {
            const aIsObject = a != null && typeof a === "object";
            const bIsObject = b != null && typeof b === "object";

            if (!aIsObject || !bIsObject) continue;
            if (!(id in a) || !(id in b)) continue;
          }

          const result = sortFn(a, b, id);

          if (result !== 0) {
            return desc ? -result : result;
          }
        }

        return 0;
      });
    }

    return paginate(sortedArray, limit, safeOffset);
  }, [array, limit, safeOffset, sorting, opts?.onSortFunc, opts?.strictSort]);

  return {
    pageConstraints: {
      limitItems: limit,
      offsetItems: safeOffset,
      totalItems: array.length,
    },
    setLimitOffset,
    onSortChange: setSorting,
    pageData,
  };
};
