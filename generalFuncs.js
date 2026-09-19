
const vscode = require('vscode');
const { parseTableInfo } = require('./src/sqlParser');
const { formatValue } = require('./src/valueFormatter');
const { buildInsertStatements } = require('./src/scriptBuilder');
const { getMssqlApi, connectToActiveEditor, runSqlQuery } = require('./src/mssqlClient');

/** @typedef {{ database?: string, schema?: string, table?: string, qualifiedName?: string, full?: string }} TableInfo */

function PostProcessing(insetStr, table, config) {
    const allowIdentity = config.get('addIdentityColumns') === true;
    if (allowIdentity) {
        insetStr.unshift(`set identity_insert ${table} on; \ngo; \n`);
        insetStr.push(`set identity_insert ${table} off; \ngo; \n`);
    }

    return insetStr;
}

async function runForInsert(query) {
    const allowIdentity = vscode.workspace.getConfiguration('LzScripts').get('addIdentityColumns') === true;
    const allowMultipleInsert = vscode.workspace.getConfiguration('LzScripts').get('allowInsertPerRow') === true;
    const batchSize = vscode.workspace.getConfiguration('LzScripts').get('batchSize') || 1000;
    const includeColumnComments = vscode.workspace.getConfiguration('LzScripts').get('includeColumnComments') === true;

    const tableInfo = parseTableInfo(query) || {};
    if (!tableInfo || !tableInfo.qualifiedName) {
        throw new Error('Target table not found');
    }

    const mssqlApi = await getMssqlApi();
    if (!mssqlApi) {
        return null;
    }

    const connectionUri = await connectToActiveEditor();
    if (!connectionUri) {
        return null;
    }

    const serverInfo = await mssqlApi.connectionSharing.getServerInfo(connectionUri);
    let currentDb = serverInfo?.databaseName;

    if (!currentDb) {
        const databases = await mssqlApi.connectionSharing.listDatabases(connectionUri);
        const selectedDb = await vscode.window.showQuickPick(databases, {
            placeHolder: 'Select a database to use',
        });
        currentDb = selectedDb;
    }

    const existenceQuery = `SELECT CASE WHEN OBJECT_ID(N'${tableInfo.qualifiedName.replace(/\[/g, '').replace(/\]/g, '')}') IS NOT NULL THEN 1 ELSE 0 END AS res;`;
    const tableResult = await runSqlQuery(existenceQuery, currentDb, connectionUri);
    const tableExists = tableResult && tableResult.rows && tableResult.rows[0] && tableResult.rows[0][0]?.displayValue === '1';

    if (!tableExists) {
        throw new Error('Target Table not found');
    }

    const data = await runSqlQuery(query, currentDb, connectionUri);
    if (!data || data.rowCount === 0) {
        throw new Error('No records found');
    }

    const rows = (data.rows || []).map((row) => {
        const record = {};
        for (let i = 0; i < data.columnInfo.length; i += 1) {
            const column = data.columnInfo[i];
            const cell = row[i];
            record[column.columnName] = cell && cell.isNull === true ? { isNull: true } : (cell?.displayValue ?? cell ?? null);
        }

        return record;
    });

    const insertStatements = buildInsertStatements({
        tableInfo,
        columnInfo: data.columnInfo,
        rows,
        addIdentityColumns: allowIdentity,
        allowInsertPerRow: allowMultipleInsert,
        batchSize,
        includeColumnComments,
        formatValueFn: formatValue,
    });

    return PostProcessing([...insertStatements], tableInfo.qualifiedName, vscode.workspace.getConfiguration('LzScripts'));
}

function getValue(displayValue, colinfo) {
    return formatValue(displayValue, colinfo);
}

function extractTableInfo(sql) {
    const info = parseTableInfo(sql);
    if (!info) {
        return [];
    }

    return [{
        database: info.database,
        schema: info.schema,
        table: info.table,
        full: info.qualifiedName,
    }];
}

module.exports = {
    runForInsert,
    extractTableInfo,
    getValue,
};




