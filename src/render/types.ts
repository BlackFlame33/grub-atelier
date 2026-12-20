/** Assets emitted by a theme renderer for one resolution. */
export interface RenderedTheme {
  /** Full-frame opaque PNG (RGB or RGBA). */
  background: Buffer;
  /** Theme-relative filename -> PNG bytes. */
  assets: Map<string, Buffer>;
}
