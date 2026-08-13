import { toErrorMessage } from "@/lib/errors";

export type ActionResult<T = undefined> = { success: true; data: T } | { error: string };

/**
 * Server Actions can only return plain, JSON-serializable data to the
 * client — Prisma `Decimal` and other non-plain objects throw at the RSC
 * boundary. A round-trip through JSON converts Decimal/Date via their
 * `toJSON()` (both stringify to strings), matching what actually reaches
 * the client at runtime.
 */
type JsonSafe<T> = T extends Date
  ? string
  : T extends { toJSON(): infer J }
    ? J
    : T extends (infer U)[]
      ? JsonSafe<U>[]
      : T extends object
        ? { [K in keyof T]: JsonSafe<T[K]> }
        : T;

function toJsonSafe<T>(value: T): JsonSafe<T> {
  return (value === undefined ? value : JSON.parse(JSON.stringify(value))) as JsonSafe<T>;
}

/** Runs a service call and normalizes thrown AppErrors into a user-safe message, for use inside "use server" action functions. */
export async function runAction<T>(fn: () => Promise<T>): Promise<ActionResult<JsonSafe<T>>> {
  try {
    const data = await fn();
    return { success: true, data: toJsonSafe(data) };
  } catch (error) {
    return { error: toErrorMessage(error) };
  }
}
