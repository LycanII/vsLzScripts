const vscode = require("vscode");
const { runForInsert } = require('./generalFuncs');
/**
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {

  //--> generate to clipboard
  context.subscriptions.push(
    vscode.commands.registerCommand("LzScripts.InsertToClip", async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showWarningMessage('LzScripts: No active SQL editor found.');
        return;
      }

      const selection = editor.selection;
      const text = editor.document.getText(selection).trim();
      if (!text) {
        vscode.window.showWarningMessage('LzScripts: Please select a SQL query first.');
        return;
      }

      await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification }, async (progress) => {
        progress.report({ message: 'Running Script!' });

        try {
          const res = await runForInsert(text);
          if (!res || res.length === 0) {
            return;
          }

          await vscode.env.clipboard.writeText(res.join('\n'));
          vscode.window.showInformationMessage('Script copied to Clipboard!');
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          vscode.window.showErrorMessage(message || 'Failed to generate insert script.');
        }
      });
    })
  );

  //--> generate to new Tab
  context.subscriptions.push(
    vscode.commands.registerCommand('LzScripts.InsertToNewTab', async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showWarningMessage('LzScripts: No active SQL editor found.');
        return;
      }

      const selection = editor.selection;
      const text = editor.document.getText(selection).trim();
      if (!text) {
        vscode.window.showWarningMessage('LzScripts: Please select a SQL query first.');
        return;
      }

      await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification }, async (progress) => {
        progress.report({ message: 'Running Script!' });

        try {
          const res = await runForInsert(text);
          if (!res || res.length === 0) {
            return;
          }

          const content = res.join('\n');
          const doc = await vscode.workspace.openTextDocument({ content, language: 'sql' });
          await vscode.window.showTextDocument(doc, { preview: false });
          vscode.window.showInformationMessage('Script copied to New Tab!');
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          vscode.window.showErrorMessage(message || 'Failed to open generated script.');
        }
      });
    })
  );
}


// This method is called when your extension is deactivated
function deactivate() {}

module.exports = {
  activate,
  deactivate,
};
