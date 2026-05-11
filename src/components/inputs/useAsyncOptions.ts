import { useCallback, useEffect, useState, useTransition } from "react";

type UseAsyncOptionsArgs<TOption> = {
  loadOptions: () => Promise<TOption[]>;
  loadOnMount?: boolean;
  loadOnInitialValue?: boolean;
  hasInitialValue?: boolean;
  errorMessage?: string;
};

export const useAsyncOptions = <TOption>({
  loadOptions,
  loadOnMount = true,
  loadOnInitialValue = false,
  hasInitialValue = false,
  errorMessage = "No se pudieron cargar las opciones",
}: UseAsyncOptionsArgs<TOption>) => {
  const [options, setOptions] = useState<TOption[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  const refresh = useCallback(() => {
    startTransition(async () => {
      setError(undefined);

      try {
        const nextOptions = await loadOptions();
        setOptions(nextOptions);
        setLoaded(true);
      } catch {
        setError(errorMessage);
      }
    });
  }, [errorMessage, loadOptions]);

  useEffect(() => {
    if (loaded || isPending) return;

    if (loadOnMount) {
      refresh();
      return;
    }

    if (loadOnInitialValue && hasInitialValue) {
      queueMicrotask(() => {
        refresh();
      });
    }
  }, [hasInitialValue, isPending, loadOnInitialValue, loadOnMount, loaded, refresh]);

  return {
    options,
    loaded,
    error,
    isPending,
    refresh,
  };
};
