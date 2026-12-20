import React from 'react';

export default function DataTable({ columns, data, emptyMessage = 'No records found' }) {
  return <div className="data-table-wrap" role="region" aria-label="Records" tabIndex={0}>
    <table className="data-table" role="table">
      <thead role="rowgroup"><tr role="row">{columns.map((col,i) => <th key={i} scope="col" role="columnheader">{col.header}</th>)}</tr></thead>
      <tbody role="rowgroup">{data?.length ? data.map((row,i) => <tr role="row" key={row._id || row.id || i}>
        {columns.map((col,j) => <td key={j} role="cell"><span className="data-cell-label" aria-hidden="true">{col.header}</span><div className="data-cell-value">{col.render ? col.render(row) : row[col.accessor]}</div></td>)}
      </tr>) : <tr role="row"><td role="cell" className="data-table-empty" colSpan={columns.length}>{emptyMessage}</td></tr>}</tbody>
    </table>
  </div>;
}
