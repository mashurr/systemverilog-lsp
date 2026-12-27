# Changelog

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
