import type { DataTable } from '@somapath/shared';

/** A table printed from checked task data (tax bands, frequency tables, raw data). */
export function DataTableView({ table }: { table: DataTable }) {
  return <table className="data-table">
    <caption>{table.caption}</caption>
    {table.header.length > 0 && <thead><tr>{table.header.map((cell) => <th key={cell} scope="col">{cell}</th>)}</tr></thead>}
    <tbody>{table.rows.map((row, index) => <tr key={index}>{row.map((cell, column) => <td key={column}>{cell}</td>)}</tr>)}</tbody>
  </table>;
}
