import { CURRENCIES, type Currency, isCurrency } from "./currencies";

/** Returns a copy of `items` with the item at `from` moved to index `to`. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items];
  if (from < 0 || from >= next.length || to < 0 || to >= next.length) return next;
  const [item] = next.splice(from, 1) as [T];
  next.splice(to, 0, item);
  return next;
}

/**
 * Turns a saved list order back into a full, valid one: unknown codes and
 * duplicates are dropped, and currencies added to the app since the order was
 * saved are appended in the default order, so the list always shows them all.
 */
export function normalizeOrder(saved: unknown): Currency[] {
  const known = Array.isArray(saved)
    ? saved.filter((code): code is Currency => typeof code === "string" && isCurrency(code))
    : [];
  const unique = [...new Set(known)];
  return [...unique, ...CURRENCIES.filter((code) => !unique.includes(code))];
}
