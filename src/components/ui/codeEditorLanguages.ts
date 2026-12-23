import { css } from "@codemirror/lang-css";
import { html } from "@codemirror/lang-html";
import { javascript } from "@codemirror/lang-javascript";
import { json } from "@codemirror/lang-json";
import { xml } from "@codemirror/lang-xml";
import type { CodeLanguage } from "./CodeEditor";

export function languageExtension(language: CodeLanguage) {
  switch (language) {
    case "json":
      return json();
    case "xml":
      return xml();
    case "css":
      return css();
    case "html":
      return html();
    case "typescript":
      return javascript({ jsx: true, typescript: true });
    case "javascript":
      return javascript({ jsx: true });
  }
}
