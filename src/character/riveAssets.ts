/**
 * Metro requires build-time literal `require(...)` calls, so bundled Rive
 * resources are declared in a static registry keyed by the content asset
 * `path`. Adding a `.riv` file is a one-line entry here; until one exists the
 * sprite renders the emblem fallback.
 */
const RIVE_ASSET_REGISTRY: Record<string, number> = {};

export function resolveRiveResource(path: string | undefined): number | null {
  if (!path) {
    return null;
  }
  return RIVE_ASSET_REGISTRY[path] ?? null;
}
