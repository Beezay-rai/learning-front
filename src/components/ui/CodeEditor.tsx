"use client";

import dynamic from "next/dynamic";
import type { ReactCodeMirrorProps } from "@uiw/react-codemirror";
import { CircularProgress } from "@mui/material";

export type CodeLanguage = "json" | "xml" | "javascript" | "typescript" | "css" | "html";
export type CodeTheme = "vscodeDark" | "oneDark";

export interface CodeEditorProps
  extends Omit<ReactCodeMirrorProps, "extensions" | "theme"> {
  /** Syntax highlighting; omit for plain text. */
  language?: CodeLanguage;
  /** Dark theme; omit for the default light theme. */
  theme?: CodeTheme;
}

/**
 * CodeMirror editor loaded on demand: the editor core, language packs and themes
 * are all in one lazy chunk, so pages that use it don't ship them in first-load JS.
 */
const CodeEditor = dynamic<CodeEditorProps>(
  async () => {
    const [{ default: CodeMirror }, langs, themes] = await Promise.all([
      import("@uiw/react-codemirror"),
      import("./codeEditorLanguages"),
      import("./codeEditorThemes"),
    ]);
    function LoadedCodeEditor({ language, theme, ...props }: CodeEditorProps) {
      return (
        <CodeMirror
          {...props}
          extensions={language ? [langs.languageExtension(language)] : []}
          theme={theme ? themes.themes[theme] : "light"}
        />
      );
    }
    return LoadedCodeEditor;
  },
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center p-4">
        <CircularProgress size={20} />
      </div>
    ),
  },
);

export default CodeEditor;
