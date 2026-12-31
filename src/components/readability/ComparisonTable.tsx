import { ScrollTable } from "@/components/ui/ScrollTable";

type ComparisonTableColumn = {
  key: string;
  header: string;
};

type ComparisonTableProps = {
  columns: ComparisonTableColumn[];
  rows: Record<string, string>[];
  caption?: string;
  /** 휴대폰에서 옆으로 미는 대신 행마다 카드처럼 쌓아 모든 칸을 바로 보이게 한다(globals.css .table-stack) */
  stack?: boolean;
};

export function ComparisonTable({
  columns,
  rows,
  caption,
  stack = false,
}: ComparisonTableProps) {
  const primaryKey = columns[0]?.key;
  const role = (name: string) => (stack ? name : undefined);

  return (
    <div>
      <ScrollTable className={stack ? "comparison-table-wrap table-stack" : "comparison-table-wrap"} label={caption}>
        <table role={role("table")}>
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <thead className="bg-beige text-[var(--text-primary)]">
            <tr role={role("row")}>
              {columns.map((col) => (
                <th
                  role={role("columnheader")}
                  key={col.key}
                  scope="col"
                  className="px-4 py-3 font-bold md:px-5"
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-beige-dark">
            {rows.map((row, index) => (
              <tr key={`${row[primaryKey ?? "row"]}-${index}`} role={role("row")}>
                {columns.map((col) => (
                  <td
                    key={col.key}
                    role={role("cell")}
                    data-label={stack && columns.length > 2 && col.key !== primaryKey ? col.header : undefined}
                    className={
                      col.key === primaryKey
                        ? "px-4 py-3 font-semibold text-[var(--text-primary)] md:px-5"
                        : "px-4 py-3 leading-relaxed text-[var(--text-body)] md:px-5"
                    }
                  >
                    {row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollTable>
    </div>
  );
}
