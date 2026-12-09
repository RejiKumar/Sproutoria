import type { AssetDefinition, CharacterDefinition, ContentPack } from '@/data/model/content';

/** Meta-resolve: find a content asset by its declared id. */
export function findAsset(pack: ContentPack, assetId: string | undefined): AssetDefinition | null {
  if (!assetId) {
    return null;
  }
  return pack.assets.find((asset) => asset.id === assetId) ?? null;
}

/**
 * Resolves the Rive asset for a character, if any. Non-`riv` assets, unknown
 * ids, and empty paths resolve to null so callers fall back to the emblem.
 */
export function resolveCharacterAsset(
  character: CharacterDefinition,
  pack: ContentPack,
): AssetDefinition | null {
  const asset = findAsset(pack, character.assetId);
  if (!asset || asset.kind !== 'riv' || !asset.path || asset.path.trim().length === 0) {
    return null;
  }
  return asset;
}
