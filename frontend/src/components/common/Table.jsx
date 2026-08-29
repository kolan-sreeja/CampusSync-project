export default function Table({
  columns,
  emptyText = 'Không có dữ liệu.',
  getRowClassName,
  getRowKey,
  onRowClick,
  rows,
  ...props
}) {
  const safeRows = Array.isArray(rows) ? rows : []

  return (
    <div className="common-table-wrap">
      <table className="common-table" {...props}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} style={column.width ? { width: column.width } : undefined}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {safeRows.map((row, rowIndex) => (
            <tr
              className={getRowClassName ? getRowClassName(row, rowIndex) : undefined}
              key={getRowKey ? getRowKey(row, rowIndex) : row.id || rowIndex}
              onClick={onRowClick ? () => onRowClick(row, rowIndex) : undefined}
            >
              {columns.map((column) => (
                <td key={column.key}>
                  {column.render ? column.render(row, rowIndex) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {safeRows.length === 0 && <div className="common-table-empty">{emptyText}</div>}
    </div>
  )
}
