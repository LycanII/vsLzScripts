const assert = require('assert');
const vscode = require('vscode');
const { extractTableInfo, getValue } = require('../generalFuncs');

suite('Extension Test Suite', () => {
	vscode.window.showInformationMessage('Start all tests.');

	test('extractTableInfo handles schema-qualified tables and aliases', () => {
		const info = extractTableInfo('SELECT * FROM [sales].[Orders] o WHERE o.Id = 1');
		assert.strictEqual(info.length, 1);
		assert.strictEqual(info[0].schema, 'sales');
		assert.strictEqual(info[0].table, 'Orders');
		assert.strictEqual(info[0].full, '[sales].[Orders]');
	});

	test('getValue returns valid varbinary SQL syntax', () => {
		const result = getValue('0x0102', { dataTypeName: 'varbinary', columnSize: 4 });
		assert.strictEqual(result, '0x0102');
	});

	test('getValue converts boolean-like bit values to SQL bit literals', () => {
		assert.strictEqual(getValue('True', { dataTypeName: 'bit' }), '1');
		assert.strictEqual(getValue('False', { dataTypeName: 'bit' }), '0');
	});
});
