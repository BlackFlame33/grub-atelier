export const BLOCKED_ART_SHA256: Set<string>;
export function checkPublicCandidate(
  name: string,
  data: Uint8Array | Buffer,
): string[];
export function auditPublicTree(root: string): Promise<{
  ok: boolean;
  scanned: number;
  allowedRaster: number;
  issues: { name: string; problems: string[] }[];
}>;
