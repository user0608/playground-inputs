import { type Dispatch, type SetStateAction, useDeferredValue, useMemo, useState } from "react";

type SearchableRecord = Record<string, unknown>;
type FilterFn<T> = (item: T) => boolean;

type IndexedItem<T> = {
  item: T;
  searchIndex: string;
};

type UseFilterDataOptions<T extends SearchableRecord> = {
  filters?: FilterFn<T>[];
  searchableKeys?: readonly (keyof T & string)[];
  ignoredKeys?: readonly (keyof T & string)[];
};

const normalizeString = (value: unknown): string =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const isSearchableValue = (value: unknown): value is string | number =>
  typeof value === "string" || typeof value === "number";

const normalizeSearchValue = (key: string, value: string | number): string => {
  let normalizedValue = normalizeString(value);

  if (typeof value === "number") {
    normalizedValue = `#${normalizedValue}`;
  }

  if (key.toLowerCase().endsWith("codigo") && !normalizedValue.startsWith("#")) {
    normalizedValue = `.${normalizedValue}`;
  }

  return normalizedValue;
};

const getKeysToSearch = <T extends SearchableRecord>(
  item: T,
  searchableKeys?: readonly (keyof T & string)[],
  ignoredKeys?: readonly (keyof T & string)[],
): string[] => {
  if (searchableKeys?.length) {
    return [...searchableKeys];
  }

  const ignoredKeysSet = new Set<string>(ignoredKeys);
  const keys: string[] = [];

  for (const key in item) {
    if (ignoredKeysSet.has(key)) continue;

    if (isSearchableValue(item[key])) {
      keys.push(key);
    }
  }

  return keys;
};

const createSearchIndex = <T extends SearchableRecord>(
  item: T,
  searchableKeys?: readonly (keyof T & string)[],
  ignoredKeys?: readonly (keyof T & string)[],
): string => {
  let index = "";

  const keys = getKeysToSearch(item, searchableKeys, ignoredKeys);

  for (const key of keys) {
    const value = item[key];

    if (!isSearchableValue(value)) continue;

    const normalizedValue = normalizeSearchValue(key, value);

    if (normalizedValue) {
      index += `${normalizedValue} `;
    }
  }

  return index;
};

const parseSearchSections = (search: string): string[] => {
  const rawSections = search.split(";");
  const sections: string[] = [];

  for (const section of rawSections) {
    const normalizedSection = normalizeString(section);

    if (normalizedSection.length >= 2) {
      sections.push(normalizedSection);
    }
  }

  return sections;
};

export const useFilterData = <T extends SearchableRecord>(
  data: T[] | undefined,
  options?: UseFilterDataOptions<T>,
): [T[], Dispatch<SetStateAction<string>>] => {
  const [search, setSearchValue] = useState("");
  const deferredSearch = useDeferredValue(search);

  const filters = options?.filters;
  const searchableKeys = options?.searchableKeys;
  const ignoredKeys = options?.ignoredKeys;

  const searchSections = useMemo(() => parseSearchSections(deferredSearch), [deferredSearch]);

  const indexedData = useMemo<IndexedItem<T>[]>(() => {
    if (!data?.length) return [];

    const result: IndexedItem<T>[] = [];

    for (const item of data) {
      result.push({
        item,
        searchIndex: createSearchIndex(item, searchableKeys, ignoredKeys),
      });
    }

    return result;
  }, [data, searchableKeys, ignoredKeys]);

  const filteredData = useMemo<T[]>(() => {
    if (!data?.length) return [];

    const hasFilters = Boolean(filters?.length);
    const hasSearch = searchSections.length > 0;

    if (!hasFilters && !hasSearch) {
      return data;
    }

    const result: T[] = [];

    for (const { item, searchIndex } of indexedData) {
      if (hasFilters) {
        let passesFilters = true;

        for (const filter of filters!) {
          if (!filter(item)) {
            passesFilters = false;
            break;
          }
        }

        if (!passesFilters) continue;
      }

      if (hasSearch) {
        let matchesSearch = true;

        for (const section of searchSections) {
          if (!searchIndex.includes(section)) {
            matchesSearch = false;
            break;
          }
        }

        if (!matchesSearch) continue;
      }

      result.push(item);
    }

    return result;
  }, [data, indexedData, filters, searchSections]);

  return [filteredData, setSearchValue];
};
