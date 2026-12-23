/** Pretty-print an XML string with two-space indentation. Returns the input unchanged if it isn't valid XML. */
export function formatXml(raw: string): string {
  try {
    const document = new DOMParser().parseFromString(raw, "application/xml");
    if (document.querySelector("parsererror")) return raw;

    let level = 0;
    return new XMLSerializer()
      .serializeToString(document)
      .replace(/(>)(<)(\/*)/g, "$1\n$2$3")
      .split("\n")
      .map((line) => {
        const trimmed = line.trim();
        if (trimmed.startsWith("</")) level -= 1;
        const formatted = `${"  ".repeat(Math.max(level, 0))}${trimmed}`;
        if (
          trimmed.startsWith("<") &&
          !trimmed.startsWith("</") &&
          !trimmed.startsWith("<?") &&
          !trimmed.endsWith("/>") &&
          !/<\/[^>]+>$/.test(trimmed)
        ) {
          level += 1;
        }
        return formatted;
      })
      .join("\n");
  } catch {
    return raw;
  }
}
