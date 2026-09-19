function isNullishValue(value) {
  return value === null || value === undefined || (typeof value === 'object' && value !== null && value.isNull === true);
}

function escapeSqlString(value) {
  return String(value).replace(/'/g, "''");
}

function formatBit(value) {
  if (typeof value === 'boolean') {
    return value ? '1' : '0';
  }

  const normalized = String(value).trim().toLowerCase();
  if (normalized === 'true' || normalized === '1') {
    return '1';
  }

  return '0';
}

function formatNumeric(value) {
  if (isNullishValue(value)) {
    return 'NULL';
  }

  const num = Number(value);
  return Number.isFinite(num) ? String(num) : 'NULL';
}

function formatStringValue(value, typeName) {
  if (isNullishValue(value)) {
    return 'NULL';
  }

  const escaped = escapeSqlString(value);
  const normalizedType = String(typeName || '').toLowerCase();

  if (['nvarchar', 'nchar', 'ntext'].includes(normalizedType)) {
    return `N'${escaped}'`;
  }

  if (['varchar', 'char', 'text'].includes(normalizedType)) {
    return `'${escaped}'`;
  }

  return `'${escaped}'`;
}

function formatBinaryValue(value, colSize) {
  if (isNullishValue(value)) {
    return 'NULL';
  }

  const text = String(value).trim();
  if (/^0x[0-9a-f]+$/i.test(text)) {
    return text;
  }

  const size = colSize || 'max';
  return `cast('${escapeSqlString(text)}' as varbinary(${size}))`;
}

function formatValue(displayValue, colinfo = {}) {
  if (isNullishValue(displayValue)) {
    return 'NULL';
  }

  const typeName = String(colinfo.dataTypeName || '').toLowerCase();
  const value = String(displayValue);

  switch (typeName) {
    case 'bit':
      return formatBit(displayValue);
    case 'int':
    case 'bigint':
    case 'smallint':
    case 'tinyint':
    case 'money':
    case 'decimal':
    case 'float':
    case 'smallmoney':
    case 'numeric':
    case 'real':
      return formatNumeric(value);
    case 'nvarchar':
    case 'nchar':
    case 'ntext':
    case 'varchar':
    case 'char':
    case 'text':
      return formatStringValue(value, typeName);
    case 'binary':
    case 'varbinary':
      return formatBinaryValue(value, colinfo.columnSize);
    case 'uniqueidentifier':
      return `'${escapeSqlString(value)}'`;
    default:
      return `'${escapeSqlString(value)}'`;
  }
}

module.exports = {
  formatValue,
  formatBit,
  formatNumeric,
  formatStringValue,
  formatBinaryValue,
  escapeSqlString,
};
