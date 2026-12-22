import { useState } from "react";

/**
 * The value, or the last non-null one it had. A dialog closes by setting its subject to null, but keeps showing it
 * while it animates out instead of flashing empty.
 */
export function useLastNonNull<T>(value: T | null): T | null {
  const [last, setLast] = useState(value);
  if (value !== null && value !== last) setLast(value);
  return value ?? last;
}
