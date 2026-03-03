import type { ReactNode } from "react";

interface Column<T> {
  header: string;
  render: (item: T) => ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyFn: (item: T) => string;
  loading?: boolean;
  error?: string;
  emptyMessage?: string;
}

export type { Column };

export function DataTable<T>({
  columns,
  data,
  keyFn,
  loading,
  error,
  emptyMessage = "Nenhum item encontrado.",
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="p-10 text-center text-slate-500 text-sm">
        Carregando...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-10 text-center text-slate-600 text-sm">{error}</div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="p-10 text-center text-slate-500 text-sm">
        {emptyMessage}
      </div>
    );
  }

  return (
    <table className="w-full">
      <thead className="bg-slate-50 border-b border-slate-200">
        <tr>
          {columns.map((col) => (
            <th
              key={col.header}
              className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide"
            >
              {col.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {data.map((item) => (
          <tr key={keyFn(item)} className="hover:bg-slate-50 transition-colors">
            {columns.map((col) => (
              <td
                key={col.header}
                className={col.className ?? "px-4 py-3 text-sm text-slate-600"}
              >
                {col.render(item)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
