const vscode = require('vscode');

const EXTENSION_ID = 'lz-scripts';

async function getMssqlApi() {
  const extension = vscode.extensions.getExtension('ms-mssql.mssql');
  if (!extension) {
    vscode.window.showErrorMessage('vscode-mssql extension not found');
    return null;
  }

  if (!extension.isActive) {
    await extension.activate();
  }

  return extension.exports;
}

async function getActiveConnectionId() {
  const mssqlApi = await getMssqlApi();
  if (!mssqlApi) {
    return null;
  }

  return mssqlApi.connectionSharing.getActiveEditorConnectionId(EXTENSION_ID);
}

async function connectToActiveEditor() {
  const mssqlApi = await getMssqlApi();
  if (!mssqlApi) {
    return null;
  }

  const connectionId = await getActiveConnectionId();
  if (!connectionId) {
    vscode.window.showErrorMessage('No active connection found');
    return null;
  }

  return mssqlApi.connectionSharing.connect(EXTENSION_ID, connectionId);
}

async function runSqlQuery(queryText, db2use, connectionUri) {
  const mssqlApi = await getMssqlApi();
  if (!mssqlApi) {
    return null;
  }

  const queryTextWithDb = db2use ? `USE [${db2use}]; ${queryText}` : queryText;
  if (!queryTextWithDb) {
    vscode.window.showErrorMessage('No query text provided');
    return null;
  }

  return mssqlApi.connectionSharing.executeSimpleQuery(connectionUri, queryTextWithDb);
}

module.exports = {
  EXTENSION_ID,
  getMssqlApi,
  getActiveConnectionId,
  connectToActiveEditor,
  runSqlQuery,
};
