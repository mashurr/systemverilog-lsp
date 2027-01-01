const net = require('node:net');
const { spawn } = require('node:child_process');

/** What this side understands, as the protocol asks for in its greeting. */
const EVENTS = ['waveforms_loaded', 'goto_declaration'];

/**
 * Talks to a waveform viewer with the Waveform Control Protocol: JSON messages that end with a
 * zero byte. The viewer is started with a port and connects to it.
 */
class Waveform {
    constructor(output, settings) {
        this.output = output;
        this.settings = settings || (() => require('vscode').workspace.getConfiguration('verilogLsp').get('waveformViewer'));
        this.prefix = '';
        this.onShow = () => {};
    }
    send(message) {
        this.socket.write(`${JSON.stringify(message)}\0`);
    }
    receive(text) {
        let message;
        try {
            message = JSON.parse(text);
        } catch {
            this.output.appendLine(`Waveform viewer sent something unreadable: ${text.slice(0, 200)}`);
            return;
        }
        if (message.type === 'error') this.output.appendLine(`Waveform viewer: ${message.message || message.error}`);
        if (message.event === 'goto_declaration' && message.variable) this.onShow(message.variable);
    }
    /** Starts the viewer unless it is running, and waits until it has connected. */
    connect() {
        if (this.connection) return this.connection;
        this.connection = new Promise((resolve, reject) => {
            const [program, ...args] = String(this.settings()).split(/\s+/).filter(Boolean);
            this.server = net.createServer((socket) => {
                this.socket = socket;
                let rest = '';
                socket.setEncoding('utf8');
                socket.on('data', (data) => {
                    const messages = (rest + data).split('\0');
                    rest = messages.pop();
                    for (const text of messages) {
                        // Commands have to wait for the greeting of the viewer.
                        if (text.includes('"greeting"')) resolve();
                        else if (text.trim()) this.receive(text);
                    }
                });
                socket.on('error', () => this.close());
                socket.on('close', () => this.close());
                this.send({ type: 'greeting', version: '0', commands: EVENTS });
            });
            this.server.on('error', reject);
            this.server.listen(0, '127.0.0.1', () => {
                const { port } = this.server.address();
                this.viewer = spawn(program, args.map((arg) => arg.replace('{port}', String(port))), { stdio: 'ignore' });
                this.viewer.on('error', (error) => reject(new Error(`Could not start ${program}: ${error.message}`)));
                this.viewer.on('exit', () => {
                    reject(new Error(`${program} ended before it connected`));
                    this.close();
                });
            });
            this.timer = setTimeout(() => reject(new Error(`${program} did not connect`)), 20000);
        });
        this.connection.then(() => clearTimeout(this.timer), () => this.close());
        return this.connection;
    }
    async run(command) {
        try {
            await this.connect();
            this.send({ type: 'command', ...command });
        } catch (error) {
            this.output.appendLine(error.message);
            require('vscode').window.showErrorMessage(`${error.message}. Check the setting "Verilog Lsp: Waveform Viewer".`);
        }
    }
    load(source) {
        return this.run({ command: 'load', source });
    }
    add(path, recursive) {
        const item = this.prefix ? `${this.prefix}.${path}` : path;
        return this.run({ command: 'add_items', items: [item], recursive });
    }
    /** Forgets the connection. The viewer stays open, as it belongs to the user. */
    close() {
        clearTimeout(this.timer);
        this.socket?.destroy();
        this.server?.close();
        this.socket = undefined;
        this.server = undefined;
        this.connection = undefined;
    }
    dispose() {
        this.close();
    }
}

module.exports = { Waveform };
