const assert = require('assert');
const { formatValue } = require('../src/valueFormatter');

suite('valueFormatter', () => {
  test('string escaping is safe', () => {
    assert.strictEqual(formatValue("O'Connor", { dataTypeName: 'varchar' }), "'O''Connor'");
  });

  test('unicode strings use N-prefix', () => {
    assert.strictEqual(formatValue('Prüfung', { dataTypeName: 'nvarchar' }), "N'Prüfung'");
  });

  test('nulls and null-like values become NULL', () => {
    assert.strictEqual(formatValue(null, { dataTypeName: 'varchar' }), 'NULL');
    assert.strictEqual(formatValue(undefined, { dataTypeName: 'int' }), 'NULL');
    assert.strictEqual(formatValue({ isNull: true }, { dataTypeName: 'bit' }), 'NULL');
  });

  test('bit values map to SQL bit literals', () => {
    assert.strictEqual(formatValue('True', { dataTypeName: 'bit' }), '1');
    assert.strictEqual(formatValue('False', { dataTypeName: 'bit' }), '0');
    assert.strictEqual(formatValue('1', { dataTypeName: 'bit' }), '1');
    assert.strictEqual(formatValue('0', { dataTypeName: 'bit' }), '0');
  });

  test('numeric values are preserved', () => {
    assert.strictEqual(formatValue('-12.5', { dataTypeName: 'decimal' }), '-12.5');
    assert.strictEqual(formatValue('42', { dataTypeName: 'int' }), '42');
  });

  test('varbinary hex literals are emitted raw', () => {
    assert.strictEqual(formatValue('0x01A3FF', { dataTypeName: 'varbinary', columnSize: 4 }), '0x01A3FF');
  });
});
