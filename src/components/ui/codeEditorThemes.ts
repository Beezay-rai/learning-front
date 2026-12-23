import { oneDark } from "@codemirror/theme-one-dark";
import { vscodeDark } from "@uiw/codemirror-theme-vscode";
import type { CodeTheme } from "./CodeEditor";

export const themes: Record<CodeTheme, typeof oneDark> = { oneDark, vscodeDark };
