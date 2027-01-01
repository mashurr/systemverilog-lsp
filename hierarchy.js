const vscode = require('vscode');
const { Waveform } = require('./waveform');

const ICONS = { instance: 'symbol-module', parameter: 'symbol-constant', port: 'symbol-interface', signal: 'symbol-variable' };

/** The instances of the design, as the server knows them. */
class Instances {
    constructor(request) {
        this.request = request;
        this.changed = new vscode.EventEmitter();
        this.onDidChangeTreeData = this.changed.event;
        this.parents = new Map();
    }
    refresh() {
        this.parents.clear();
        this.changed.fire();
    }
    async getChildren(parent) {
        const items = await this.request('systemverilog/hierarchy', { path: parent ? parent.path : '' }) || [];
        for (const item of items) this.parents.set(item.path, parent);
        return items;
    }
    getParent(item) {
        return this.parents.get(item.path);
    }
    getTreeItem(item) {
        const { None, Collapsed } = vscode.TreeItemCollapsibleState;
        const tree = new vscode.TreeItem(item.name, item.hasChildren ? Collapsed : None);
        tree.id = item.path;
        tree.description = item.detail;
        tree.tooltip = item.path;
        tree.contextValue = item.kind;
        tree.iconPath = new vscode.ThemeIcon(ICONS[item.kind]);
        tree.command = { command: 'verilogLsp.showInstance', title: 'Show', arguments: [item] };
        return tree;
    }
    /** Opens the levels above a path one by one, because the view only knows what it has shown. */
    async find(path) {
        let items = await this.getChildren();
        for (;;) {
            const next = items.find((i) => path === i.path || path.startsWith(`${i.path}.`));
            if (!next || next.path === path) return next;
            items = await this.getChildren(next);
        }
    }
}

async function open(location, options = {}) {
    if (!location) return;
    const { start, end } = location.range;
    const range = new vscode.Range(start.line, start.character, end.line, end.character);
    await vscode.window.showTextDocument(vscode.Uri.parse(location.uri), { selection: range, ...options });
}

/** Adds the instance view and the commands around it. */
function register(context, client, output) {
    const request = async (method, params) => {
        if (!client.isRunning()) return undefined;
        try {
            return await client.sendRequest(method, params);
        } catch (error) {
            output.appendLine(`${method}: ${error.message}`);
            return undefined;
        }
    };
    const instances = new Instances(request);
    const view = vscode.window.createTreeView('verilogLsp.instances', { treeDataProvider: instances });
    const waveform = new Waveform(output);
    const expanded = new vscode.EventEmitter();
    const expandedTexts = new Map();
    context.subscriptions.push(
        view, waveform, expanded,
        client.onNotification('systemverilog/analyzed', () => instances.refresh()),
        vscode.workspace.registerTextDocumentContentProvider('systemverilog-expanded', {
            onDidChange: expanded.event,
            provideTextDocumentContent: (uri) => expandedTexts.get(uri.toString()) ?? '',
        }),
    );

    const refreshLenses = () => {
        const feature = client.getFeature('textDocument/codeLens');
        for (const document of vscode.workspace.textDocuments) {
            feature?.getProvider(document)?.onDidChangeCodeLensEmitter.fire();
        }
    };
    const activate = async (path) => {
        const module = await request('systemverilog/activate', { path });
        refreshLenses();
        return module;
    };
    const reveal = async (path) => {
        const item = await instances.find(path);
        if (item) await view.reveal(item, { select: true, focus: false, expand: false });
    };
    const folder = () => {
        const editor = vscode.window.activeTextEditor;
        const own = editor && vscode.workspace.getWorkspaceFolder(editor.document.uri);
        return own || vscode.workspace.workspaceFolders?.[0];
    };
    const configure = async (changes) => {
        const root = folder();
        if (!root) return void vscode.window.showInformationMessage('Open a folder first.');
        const edit = await request('systemverilog/configure', { root: root.uri.toString(), ...changes });
        const config = vscode.Uri.joinPath(root.uri, '.svls.toml');
        if (edit) {
            await vscode.workspace.applyEdit(await client.protocol2CodeConverter.asWorkspaceEdit(edit));
            const document = await vscode.workspace.openTextDocument(config);
            await document.save();
            await vscode.window.showTextDocument(document);
        } else {
            vscode.window.showInformationMessage('The configuration already says this.');
        }
    };
    /** The full path of a tree item, or of the signal at the cursor in the active instance. */
    const signalPath = async (item) => {
        if (item?.path) return item.path;
        const editor = vscode.window.activeTextEditor;
        if (!editor) return undefined;
        const at = client.code2ProtocolConverter.asTextDocumentPositionParams(editor.document, editor.selection.active);
        return request('systemverilog/path', at);
    };
    const showPath = async (path) => {
        // A simulation can have levels around the design, which are left out one by one.
        const names = path.split('.');
        for (let skip = 0; skip < names.length; skip += 1) {
            const rest = names.slice(skip);
            const last = rest.pop();
            const items = await request('systemverilog/hierarchy', { path: rest.join('.') }) || [];
            const found = items.find((item) => item.name === last);
            if (found) {
                waveform.prefix = names.slice(0, skip).join('.');
                if (rest.length) await activate(rest.join('.'));
                return open(found.location);
            }
        }
        vscode.window.showInformationMessage(`${path} is not in the analyzed design.`);
    };
    waveform.onShow = showPath;

    const commands = {
        showInstance: async (item) => {
            const module = item.kind === 'instance' ? await activate(item.path) : undefined;
            if (item.kind !== 'instance') await activate(item.path.slice(0, item.path.lastIndexOf('.')));
            await open(module || item.location, { preserveFocus: true });
        },
        goToInstantiation: (item) => open(item.location),
        copyPath: (item) => vscode.env.clipboard.writeText(item.path),
        refreshInstances: () => instances.refresh(),
        selectInstance: async (module) => {
            const paths = module ? await request('systemverilog/instances', { module }) : undefined;
            if (!paths?.length) return vscode.commands.executeCommand('verilogLsp.findInstance');
            const path = await vscode.window.showQuickPick(paths, { placeHolder: `Show the values of this instance of ${module}` });
            if (!path) return undefined;
            await activate(path);
            return view.visible ? reveal(path) : undefined;
        },
        findInstance: () => {
            const pick = vscode.window.createQuickPick();
            pick.placeholder = 'Instance or signal, for example: fifo data';
            pick.matchOnDescription = true;
            let latest = 0;
            pick.onDidChangeValue(async (query) => {
                const id = latest += 1;
                pick.busy = true;
                const found = await request('systemverilog/search', { query }) || [];
                if (id !== latest) return;
                pick.busy = false;
                // The server has matched already, also parts that the editor would not accept.
                pick.items = found.filter(Boolean).map((item) => ({
                    label: `$(${ICONS[item.kind]}) ${item.path}`, description: item.detail, alwaysShow: true, item,
                }));
            });
            pick.onDidAccept(async () => {
                const chosen = pick.selectedItems[0]?.item;
                pick.hide();
                if (!chosen) return;
                await vscode.commands.executeCommand('verilogLsp.showInstance', chosen);
                await reveal(chosen.path);
            });
            pick.onDidHide(() => pick.dispose());
            pick.show();
        },
        expandMacros: async () => {
            const document = vscode.window.activeTextEditor?.document;
            if (!document) return;
            const text = await request('systemverilog/expand', { uri: document.uri.toString() });
            if (text === undefined) return;
            const uri = vscode.Uri.from({ scheme: 'systemverilog-expanded', path: document.uri.path });
            expandedTexts.set(uri.toString(), text);
            expanded.fire(uri);
            const name = document.uri.path.split('/').pop();
            await vscode.commands.executeCommand('vscode.diff', document.uri, uri, `${name} (macros expanded)`);
        },
        selectFileList: async () => {
            const files = await vscode.workspace.findFiles('**/*.{f,vc,flist}', '**/node_modules/**', 2000);
            if (!files.length) return void vscode.window.showInformationMessage('No file lists (*.f) were found.');
            const root = folder();
            const items = files.map((uri) => vscode.workspace.asRelativePath(uri, false)).sort();
            const chosen = await vscode.window.showQuickPick(items, { canPickMany: true, placeHolder: `File lists that describe the design in ${root?.name}` });
            if (chosen?.length) await configure({ filelists: chosen });
        },
        selectTop: async () => {
            const modules = await request('systemverilog/modules', {}) || [];
            const chosen = await vscode.window.showQuickPick(modules, { canPickMany: true, placeHolder: 'Top modules of the design' });
            if (chosen?.length) await configure({ tops: chosen });
        },
        createConfiguration: () => configure({ includes: true }),
        openWaveform: async () => {
            const filters = { Waveforms: ['vcd', 'fst', 'ghw'], 'All files': ['*'] };
            const files = await vscode.window.showOpenDialog({ canSelectMany: false, filters, openLabel: 'Open Waveform' });
            if (files?.length) await waveform.load(files[0].fsPath);
        },
        addToWaveform: async (item) => {
            const path = await signalPath(item);
            if (path) await waveform.add(path, item?.kind === 'instance');
            else vscode.window.showInformationMessage('There is no signal of the design here.');
        },
    };
    for (const [name, run] of Object.entries(commands)) {
        context.subscriptions.push(vscode.commands.registerCommand(`verilogLsp.${name}`, run));
    }
}

module.exports = { register };
