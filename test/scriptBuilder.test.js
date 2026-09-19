const assert = require('assert');
const { buildInsertStatements, MAX_INSERT_BATCH_SIZE } = require('../src/scriptBuilder');

suite('scriptBuilder', () => {
  test('identity columns are excluded unless enabled', () => {
    const tableInfo = { qualifiedName: '[dbo].[Orders]' };
    const columnInfo = [
      { columnName: 'Id', dataTypeName: 'int', isIdentity: true },
      { columnName: 'Name', dataTypeName: 'nvarchar' },
    ];
    const rows = [{ Id: 1, Name: 'Alice' }];

    const result = buildInsertStatements({ tableInfo, columnInfo, rows, addIdentityColumns: false });
    assert.ok(result[0].includes('[Name]'));
    assert.ok(!result[0].includes('[Id]'));
  });

  test('batching respects the SQL Server 1000-row limit', () => {
    const tableInfo = { qualifiedName: '[dbo].[Orders]' };
    const columnInfo = [{ columnName: 'Id', dataTypeName: 'int' }];
    const rows = Array.from({ length: 1001 }, (_, i) => ({ Id: i + 1 }));

    const result = buildInsertStatements({ tableInfo, columnInfo, rows, addIdentityColumns: true, allowInsertPerRow: false, batchSize: MAX_INSERT_BATCH_SIZE });
    assert.strictEqual(result.length, 2);
    assert.ok(result[0].includes("('1000')"));
    assert.ok(!result[0].includes("('1001')"));
    assert.ok(result[1].includes("('1001')"));
  });

  test('configured batch size controls multi-row statements', () => {
    const tableInfo = { qualifiedName: '[dbo].[Orders]' };
    const columnInfo = [{ columnName: 'Id', dataTypeName: 'int' }];
    const rows = Array.from({ length: 5 }, (_, i) => ({ Id: i + 1 }));

    const result = buildInsertStatements({ tableInfo, columnInfo, rows, addIdentityColumns: true, batchSize: 2 });
    assert.strictEqual(result.length, 3);
    assert.ok(result[0].includes("('1'),\n('2')"));
    assert.ok(result[2].includes("('5')"));
  });

  test('rowversion columns are excluded from generated inserts', () => {
    const tableInfo = { qualifiedName: '[dbo].[Orders]' };
    const columnInfo = [
      { columnName: 'Id', dataTypeName: 'int' },
      { columnName: 'Version', dataTypeName: 'rowversion' },
    ];

    const result = buildInsertStatements({
      tableInfo,
      columnInfo,
      rows: [{ Id: 1, Version: '0x01' }],
      addIdentityColumns: true,
    });

    assert.ok(result[0].includes('[Id]'));
    assert.ok(!result[0].includes('[Version]'));
  });

  test('single row mode produces one insert per row', () => {
    const tableInfo = { qualifiedName: '[dbo].[Orders]' };
    const columnInfo = [{ columnName: 'Id', dataTypeName: 'int' }, { columnName: 'Name', dataTypeName: 'nvarchar' }];
    const rows = [{ Id: 1, Name: 'Alice' }, { Id: 2, Name: 'Bob' }];

    const result = buildInsertStatements({ tableInfo, columnInfo, rows, addIdentityColumns: true, allowInsertPerRow: true });
    assert.strictEqual(result.length, 2);
  });
});
