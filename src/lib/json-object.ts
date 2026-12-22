export type JsonObject = Record<string, unknown>;

/** Json fields arrive as an encoded string from some backends and as an object from others. */
export function parseJsonObject(value: unknown): JsonObject {
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as JsonObject) : {};
    } catch {
      return {};
    }
  }
  return value && typeof value === "object" && !Array.isArray(value) ? (value as JsonObject) : {};
}
