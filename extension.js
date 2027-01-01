const vscode = require('vscode');
const path = require('node:path');
const fs = require('node:fs');
const { LanguageClient, ErrorAction, CloseAction } = require('vscode-languageclient/node');
const { register } = require('./hierarchy');

let client;
let restarting;

async function activate(context) {
    const output = vscode.window.createOutputChannel('SystemVerilog IntelliSense');
    const watcher = vscode.workspace.createFileSystemWatcher('**/*');
    context.subscriptions.push(output, watcher);
    const executable = context.asAbsolutePath(path.join('bin', process.platform === 'win32' ? 'sv-lsp.exe' : 'sv-lsp'));
    let failures = 0;
    client = new LanguageClient('systemverilogLsp', 'SystemVerilog IntelliSense',
        { command: executable, args: [], options: { env: process.env } }, {
            documentSelector: [
                { scheme: 'file', language: 'verilog' },
                { scheme: 'file', language: 'systemverilog' },
            ],
            outputChannel: output,
            initializationOptions: { selectInstance: true },
            synchronize: { fileEvents: watcher },
            errorHandler: {
                error: () => ({ action: ErrorAction.Shutdown }),
                closed: () => {
                    failures += 1;
                    if (failures <= 3) return { action: CloseAction.Restart };
                    output.appendLine('Server stopped repeatedly. Run SystemVerilog IntelliSense: Restart after checking this output.');
                    vscode.window.showErrorMessage('SystemVerilog IntelliSense stopped repeatedly. See the SystemVerilog IntelliSense output channel.');
                    return { action: CloseAction.DoNotRestart };
                },
            },
        });
    async function start() {
        try {
            await fs.promises.access(executable, process.platform === 'win32' ? fs.constants.F_OK : fs.constants.X_OK);
            await client.start();
        } catch (error) {
            output.appendLine(`Could not launch ${executable}: ${error.stack || error.message}`);
            vscode.window.showErrorMessage(`SystemVerilog IntelliSense could not start. Reinstall the extension for ${process.platform}-${process.arch} and check the SystemVerilog IntelliSense output channel.`);
        }
    }
    context.subscriptions.push(vscode.commands.registerCommand('verilogLsp.restart', async () => {
        if (restarting) return restarting;
        restarting = (async () => {
            try { await client.stop(); failures = 0; await start(); }
            catch (error) { output.appendLine(error.stack || error.message); }
            finally { restarting = undefined; }
        })();
        return restarting;
    }));
    register(context, client, output);
    vscode.commands.executeCommand('setContext', 'verilogLsp.active', true);
    await start();
}
async function deactivate() {
    if (restarting) await restarting;
    if (client) await client.stop();
}
module.exports = { activate, deactivate };
