const MAX_INSERT_BATCH_SIZE = 1000;

function buildColumnList(columnInfo, includeIdentity = false) {
  const columns = columnInfo.filter((column) => {
    if (['timestamp', 'rowversion'].includes(String(column.dataTypeName || '').toLowerCase())) {
      return false;
    }

    if (column.isIdentity && !includeIdentity) {
      return false;
    }

    return true;
  });

  return columns.map((column) => `[${column.columnName}]`).join(', ');
}

function buildValueList(row, columnInfo, includeIdentity = false, formatValueFn = (value) => `'${String(value).replace(/'/g, "''")}'`, includeColumnComments = false) {
  const values = columnInfo.filter((column) => {
    if (['timestamp', 'rowversion'].includes(String(column.dataTypeName || '').toLowerCase())) {
      return false;
    }

    if (column.isIdentity && !includeIdentity) {
      return false;
    }

    return true;
  }).map((column) => {
    const raw = row[column.columnName];
    if (raw === null || raw === undefined || (typeof raw === 'object' && raw !== null && raw.isNull === true)) {
      return 'NULL';
    }

    const value = formatValueFn(raw, column);
    return includeColumnComments ? `/* ${column.columnName} */ ${value}` : value;
  });

  return values.join(', ');
}

function buildInsertStatements({ tableInfo, columnInfo, rows, addIdentityColumns = false, allowInsertPerRow = false, batchSize = MAX_INSERT_BATCH_SIZE, includeColumnComments = false, formatValueFn = null }) {
  const effectiveFormat = formatValueFn || ((value, column) => {
    const typeName = String(column?.dataTypeName || '').toLowerCase();
    const text = String(value ?? '');
    if (typeName === 'bit') {
      const normalized = text.trim().toLowerCase();
      return normalized === 'true' || normalized === '1' ? '1' : '0';
    }
    if (typeName === 'varbinary' || typeName === 'binary') {
      const trimmed = text.trim();
      return /^0x[0-9a-f]+$/i.test(trimmed) ? trimmed : `cast('${text.replace(/'/g, "''")}' as varbinary(${column?.columnSize || 'max'}))`;
    }
    if (['nvarchar', 'nchar', 'ntext', 'varchar', 'char', 'text'].includes(typeName)) {
      return `N'${text.replace(/'/g, "''")}'`;
    }
    return `'${text.replace(/'/g, "''")}'`;
  });

  if (!tableInfo || !tableInfo.qualifiedName) {
    throw new Error('Table info is required to build INSERT statements.');
  }

  const columns = columnInfo.filter((column) => {
    if (['timestamp', 'rowversion'].includes(String(column.dataTypeName || '').toLowerCase())) {
      return false;
    }

    if (column.isIdentity && !addIdentityColumns) {
      return false;
    }

    return true;
  });

  const statementParts = [];
  const effectiveBatchSize = Math.min(Math.max(1, Number(batchSize) || MAX_INSERT_BATCH_SIZE), MAX_INSERT_BATCH_SIZE);

  if (allowInsertPerRow) {
    for (const row of rows) {
      const values = buildValueList(row, columnInfo, addIdentityColumns, effectiveFormat, includeColumnComments);
      statementParts.push(`INSERT INTO ${tableInfo.qualifiedName} (${buildColumnList(columnInfo, addIdentityColumns)})\nVALUES (${values});`);
    }
    return statementParts;
  }

  const rowChunks = [];
  for (let i = 0; i < rows.length; i += effectiveBatchSize) {
    rowChunks.push(rows.slice(i, i + effectiveBatchSize));
  }

  for (const chunk of rowChunks) {
    const rowsSql = chunk
      .map((row) => `(${buildValueList(row, columnInfo, addIdentityColumns, effectiveFormat, includeColumnComments)})`)
      .join(',\n');
    statementParts.push(`INSERT INTO ${tableInfo.qualifiedName} (${buildColumnList(columnInfo, addIdentityColumns)})\nVALUES ${rowsSql};`);
  }

  return statementParts;
}

module.exports = {
  MAX_INSERT_BATCH_SIZE,
  buildColumnList,
  buildValueList,
  buildInsertStatements,
};
