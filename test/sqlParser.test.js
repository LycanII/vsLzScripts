const assert = require('assert');
const { parseTableInfo } = require('../src/sqlParser');

suite('sqlParser', () => {
  test('standard query resolves to dbo table', () => {
    const info = parseTableInfo('SELECT * FROM Users');
    assert.deepStrictEqual(info, {
      table: 'Users',
      schema: 'dbo',
      qualifiedName: '[dbo].[Users]',
    });
  });

  test('two-part name keeps schema', () => {
    const info = parseTableInfo('SELECT * FROM [sales].[Orders]');
    assert.deepStrictEqual(info, {
      table: 'Orders',
      schema: 'sales',
      qualifiedName: '[sales].[Orders]',
    });
  });

  test('alias is ignored when extracting table info', () => {
    const info = parseTableInfo('SELECT * FROM [sales].[Orders] o WHERE o.Id = 1');
    assert.deepStrictEqual(info, {
      table: 'Orders',
      schema: 'sales',
      qualifiedName: '[sales].[Orders]',
    });
  });

  test('lowercase and multiline input is handled', () => {
    const info = parseTableInfo(`select a.Id, a.Name
from custom_schema.Accounts as a
where a.Active = 1`);
    assert.deepStrictEqual(info, {
      table: 'Accounts',
      schema: 'custom_schema',
      qualifiedName: '[custom_schema].[Accounts]',
    });
  });
});
