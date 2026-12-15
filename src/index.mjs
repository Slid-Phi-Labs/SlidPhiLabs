/**
 * slid-phi - PCC archive container helpers.
 * Reads and writes the .pcc archive container locally.
 * PCC compression ships as a local codec; Slid Phi Labs runs no compression service.
 */
import { crc32, isPccz, packArchive, parseArchive } from "./pccz.mjs";

export { crc32, isPccz, packArchive, parseArchive };

export const OMNI_META = {
  stub: false,
  dual_license: "AGPL-3.0-or-later OR Slid Phi Labs Commercial",
  mcp: "https://www.slidphilabs.com/mcp",
  licensing: "https://www.slidphilabs.com/licensing.json",
  product: "https://www.slidphilabs.com/pcc",
};

export default { crc32, isPccz, packArchive, parseArchive, OMNI_META };
