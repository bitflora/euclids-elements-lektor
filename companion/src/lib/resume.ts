// Returning to where the reader left off.
import { BOOKS } from "../content/books";
import { getItem } from "./corpus";
import { parseHash, type Route } from "./router";
import { lastPosition } from "./store";
import { getSection, workByKey } from "./works";

/** Whether a route leads to a text that exists, and so is worth remembering as a reading position. */
export function isReadable(r: Route): boolean {
  if (r.page === "item") return !!getItem(r.id)?.prop;
  if (r.page === "principles") return BOOKS.some((b) => b.roman === r.book && b.available) && (!r.select || !!getItem(r.select));
  if (r.page === "work") return workByKey(r.work).sequence.has(r.part) && (!r.select || !!getSection(r.select));
  return false;
}

/**
 * Opened with no address: take up the last reading position. Call before the first render, so that
 * the page, its scroll offset and the table of contents all start there. "#/" is the home page,
 * asked for by name, and is left alone.
 */
export function resumeReading() {
  if (location.hash) return;
  const pos = lastPosition();
  if (pos && isReadable(parseHash(pos.hash))) history.replaceState(null, "", pos.hash);
}
