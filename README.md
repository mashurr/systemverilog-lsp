# SystemVerilog IntelliSense

Verilog and SystemVerilog language support that understands your whole project: live errors, go to definition, hover and completion.

![SystemVerilog IntelliSense in action: hover, go to definition, completion and a live error](images/demo.gif)

## Features

- **Live errors** as you type, including unsaved files and headers, and checks for latches, missing `case` values and undriven signals.
- **Go to definition** across files for modules, interfaces, packages, ports, parameters, signals, struct members, functions, macros and `` `include `` files.
- **Find references, rename and highlight** in the whole project. Rename refuses when it could break code.
- **Hover** shows the declaration, its type, evaluated widths and parameter values, where a signal is driven, and what a macro expands to.
- **Instances** of the design in the Explorer. Choose one to see its types and values.
- **Trace signals** through the design with the call hierarchy: what drives a signal, and what it drives.
- **Completion** for keywords, declarations, package and struct members, instance ports and parameters, macros, system tasks and include paths.
- **Hints** with the names of ports and arguments passed by position.
- **Syntax coloring, outline and folding** that keep working while code is incomplete. Unused names and code that is not compiled are faded.
- **Waveforms**: open a waveform in a viewer, add signals to it, and jump back to the source.
- **No setup needed**: open a folder and its files and includes are found automatically.
- **Responsive on large designs**: edits are checked within milliseconds, and idle memory is small.
- **Everything included**: no compiler or other tools to install.

## Commands

All commands start with **SystemVerilog IntelliSense** in the command palette.

| Command | What it does |
| --- | --- |
| Find Instance or Signal | Searches the design by parts of a path, such as `fifo data` |
| Select File Lists, Select Top Modules | Change `.svls.toml` for you |
| Create Configuration | Writes the include folders that were found to `.svls.toml` |
| Expand Macros | Shows the file next to a version without macros |
| Open Waveform, Add to Waveform | Use the viewer from the setting `verilogLsp.waveformViewer`. The default is [Surfer](https://surfer-project.org), which has to be installed. |
| Restart | Restarts the language server |

## Project Configuration

For designs that need a specific source order, include paths, defines or a top module, add `.svls.toml` at the workspace root:

```toml
files = ["rtl/types.sv", "rtl/top.sv"]
filelists = ["rtl.f"]
include_dirs = ["rtl/include"]
top_modules = ["top"]
exclude = ["generated/**"]
warnings = "default"

[defines]
SYNTHESIS = "1"
```

- Paths are relative to the workspace root. `files` and `filelists` replace automatic discovery; `exclude` only filters it.
- File lists support source paths, `-f`, `-F`, `+incdir+`, `+define+`, `--top`, `-I`, `-D`, `-v`, `-y`, `+libext+` and environment variables. Options for other tools are skipped.
- `warnings = "all"` shows every warning instead of the ones that usually matter.
- An existing `.svls.toml` from the svls linter works as is; its include paths and defines are used.

## Requirements

- VS Code 1.90 or later on Linux (x64 or ARM64), macOS (Intel or Apple Silicon) or Windows x64.

## Known Issues

- Without a file list, only the open files and the files connected to them are analyzed, so the Instances view shows that part of the design. Add `files` or `filelists` to see all of it.
- Names built by complex macros may have no definition or hover.
- Rename does not change code that a condition leaves out.
- Signature help is not available yet.

Report issues on [GitHub](https://github.com/mashurr/systemverilog-lsp/issues).

## Release Notes

See [CHANGELOG.md](CHANGELOG.md).
