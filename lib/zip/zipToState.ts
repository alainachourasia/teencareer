import { ZIP_RANGES } from "@/data/zip-ranges";
import { lookupZip, type ZipResult } from "./lookup";

/** Looks up the state for a ZIP code using the bundled table. Nothing is sent anywhere. */
export function zipToState(input: string): ZipResult {
  return lookupZip(input, ZIP_RANGES);
}
