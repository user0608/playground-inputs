import { useMemo, useState } from "react";
import { PaginationRangeInput, type PaginationRangeData } from "./components/table/PaginationRangeInput";

const items = Array.from({ length: 100 }, (_, index) => ({
  id: index + 1,
  name: `Item ${index + 1}`,
}));

export const PaginationRangeInputDemo = () => {
  const [pageData, setPageData] = useState<PaginationRangeData>({
    totalItems: items.length,
    limitItems: 10,
    offsetItems: 0,
  });

  const visibleItems = useMemo(() => {
    return items.slice(pageData.offsetItems, pageData.offsetItems + pageData.limitItems);
  }, [pageData.limitItems, pageData.offsetItems]);

  return (
    <div className="p-4 flex flex-col gap-4">
      <div className="border rounded-md overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b">
              <th className="text-left p-2">ID</th>
              <th className="text-left p-2">Name</th>
            </tr>
          </thead>

          <tbody>
            {visibleItems.map((item) => (
              <tr key={item.id} className="border-b last:border-b-0">
                <td className="p-2">{item.id}</td>
                <td className="p-2">{item.name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <PaginationRangeInput
        pageData={pageData}
        maxItemsRange={10}
        onChange={(limitItems, offsetItems) => {
          setPageData((current) => ({
            ...current,
            limitItems,
            offsetItems,
          }));
        }}
      />
    </div>
  );
};
