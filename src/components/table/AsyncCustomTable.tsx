import type { ReactNode } from "react";
import { useQuery, type QueryKey, type UseQueryOptions } from "@tanstack/react-query";
import { CustomTable, type CustomTableProps } from "./CustomTable";

type AsyncCustomTableProps<TData extends Record<string, unknown>> = Omit<
  CustomTableProps<TData>,
  "data" | "emptyMessage" | "loading" | "loadingMessage" | "isFetching" | "error" | "onRetry" | "onRefresh"
> & {
  queryKey: QueryKey;
  queryFn: () => Promise<TData[]>;
  queryOptions?: Omit<UseQueryOptions<TData[], Error, TData[], QueryKey>, "queryKey" | "queryFn">;

  loadingMessage?: string;
  errorMessage?: (error: Error) => ReactNode;
  emptyMessage?: string;
};

export function AsyncCustomTable<TData extends Record<string, unknown>>({
  queryKey,
  queryFn,
  queryOptions,
  loadingMessage = "Cargando...",
  errorMessage,
  emptyMessage = "No hay datos",
  ...tableProps
}: AsyncCustomTableProps<TData>) {
  const query = useQuery<TData[], Error, TData[], QueryKey>({ queryKey, queryFn, ...queryOptions });
  return (
    <CustomTable
      {...tableProps}
      loading={query.isLoading}
      loadingMessage={loadingMessage}
      isFetching={query.isFetching}
      error={query.isError ? (errorMessage ? errorMessage(query.error) : "Error cargando datos") : undefined}
      onRetry={() => void query.refetch()}
      onRefresh={() => void query.refetch()}
      data={query.data ?? []}
      emptyMessage={emptyMessage}
    />
  );
}

export type { AsyncCustomTableProps };
