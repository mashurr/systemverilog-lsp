# Changelog

## 0.4.0

New:

- Find references, rename, highlight, and search for modules, packages, types and functions in the workspace.
- **Instances** view with the whole design. Choose an instance to see its types and values in hover.
- Hover shows where a signal is driven, and the call hierarchy follows signals back and forward through ports.
- Go to definition and hover work on port and parameter names in connections, struct and interface members, and macros. Hover on a macro shows what it expands to.
- Suggestions for struct members, macros, system tasks and `'{...}` patterns.
- Hints with the names of values passed by position, and links on includes.
- Open files are checked for latches, `case` values that are missing or never reached, and undriven signals. Unused names and code left out by a condition are faded.
- Commands to expand macros, select file lists and top modules, create a configuration, and open a waveform in a viewer such as Surfer.
- File lists can use `--top`, `-I`, `-D`, `-v`, `-y`, `+libext+` and environment variables.
- Comment toggling, bracket matching and automatic indentation.

Faster and smaller:

- Errors, go to definition and hover react within a few milliseconds while you type, also in large designs.
- A folder without a file list is ready much sooner: only the open files, what they use, and what uses them are analyzed. Search, references and rename still cover the whole folder, also above 1,000 files.
- After opening a file, its errors and definitions are there before the rest of a large design is read.
- Much less memory, and most of it is given back while you are not editing.
- Large designs use far less processor time while you type. Errors in other files appear after a short pause, or at once when you save.

Fixed:

- Include files are found without any setup.
- Files outside the chosen top module get errors and navigation too.
- Errors in open files are no longer missing when other files of the project have many.
- Changes to unrelated files, such as logs, no longer start a new analysis.
- Fewer unnecessary warnings. Set `warnings = "all"` in `.svls.toml` to see all of them.

## 0.3.0

- Go to definition and hover work on names written as `package::name` or `class::name`, and on both names in a range such as `[MSB:LSB]`.
- Suggestions for ports, parameters and package members appear as soon as you type `.` or `::`; before, they only showed after a pause.
- Port suggestions list only the ports of the module being connected.
- Faster: colors appear about five times sooner after opening a file, very large files stay responsive while you type, and go to definition is ready sooner on big projects.
- Smaller: the installed extension takes about a third of the space.
- Very long expressions and deeply nested code no longer stop the language server.
- More of the code is colored, such as comments in macro definitions and dimensions after custom types.

## 0.2.0

- New language server with live project-wide errors, go to definition, hover and completion.
- Syntax coloring, outline and folding for Verilog and SystemVerilog.
- Optional `.svls.toml` for source order, file lists, include paths, defines and top modules; existing svls linter settings are picked up.
- Errors appear first on large designs while navigation finishes in the background, and very large workspaces without a file list are analyzed one folder at a time.
- `.svh` files are recognized, and **SystemVerilog IntelliSense: Restart** restarts the server.
- Renamed to SystemVerilog IntelliSense with a new icon; existing installs update normally.

## 0.1.1

- Syntax error diagnostics.
