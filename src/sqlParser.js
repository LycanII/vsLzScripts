function normalizeIdentifier(raw) {
  if (!raw) {
    return '';
  }

  return String(raw)
    .trim()
    .replace(/^\(\s*/, '')
    .replace(/\s*\)$/, '')
    .replace(/^\[|\]$/g, '')
    .replace(/^`|`$/g, '')
    .replace(/^"|"$/g, '')
    .replace(/\[|\]/g, '')
    .replace(/`/g, '')
    .replace(/"/g, '');
}

function buildQualifiedName(parts) {
  if (!parts || parts.length === 0) {
    return '';
  }

  const cleaned = parts.map((part) => normalizeIdentifier(part)).filter(Boolean);
  if (cleaned.length === 0) {
    return '';
  }

  if (cleaned.length === 1) {
    return `[${cleaned[0]}]`;
  }

  if (cleaned.length === 2) {
    return `[${cleaned[0]}].[${cleaned[1]}]`;
  }

  return `[${cleaned[0]}].[${cleaned[1]}].[${cleaned[2]}]`;
}

function parseTableInfo(sql) {
  if (!sql || typeof sql !== 'string') {
    return null;
  }

  const query = sql.replace(/\r?\n/g, ' ');
  const match = query.match(/\b(?:FROM|JOIN|UPDATE|INTO)\s+(?:\(?\s*)?([\w\.\[\]\"`]+)(?:\s+(?:AS\s+)?[A-Za-z_][\w$]*)?/i);

  if (!match || !match[1]) {
    return null;
  }

  const rawTable = match[1].trim();
  const cleaned = rawTable
    .replace(/^\(/, '')
    .replace(/\)$/, '')
    .replace(/\[/g, '')
    .replace(/\]/g, '')
    .replace(/`/g, '')
    .replace(/"/g, '');

  const parts = cleaned
    .split('.')
    .map((part) => normalizeIdentifier(part))
    .filter(Boolean);

  if (!parts.length) {
    return null;
  }

  const result = {
    table: parts[parts.length - 1],
    qualifiedName: buildQualifiedName(parts),
  };

  if (parts.length === 2) {
    result.schema = parts[0];
  }

  if (parts.length >= 3) {
    result.database = parts[0];
    result.schema = parts[1];
  }

  if (!result.schema) {
    result.schema = 'dbo';
    result.qualifiedName = `[${result.schema}].[${result.table}]`;
  }

  return result;
}

module.exports = {
  parseTableInfo,
  normalizeIdentifier,
  buildQualifiedName,
};
