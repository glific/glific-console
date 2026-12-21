/**
 * Matches a file against an `accept` list the way the native picker does: exact MIME types, wildcards (`image/*`) and
 * extensions (`.svg`). An empty list accepts anything. A dropped file skips the picker, so it's checked here too.
 */
export function acceptsFile(file: Pick<File, "name" | "type">, accept: string): boolean {
  const tokens = accept
    .split(",")
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
  if (tokens.length === 0) return true;
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  return tokens.some((token) => {
    if (token.startsWith(".")) return name.endsWith(token);
    if (token.endsWith("/*")) return type.startsWith(token.slice(0, -1));
    return type === token;
  });
}
