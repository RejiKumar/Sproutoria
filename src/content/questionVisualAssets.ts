import { ImageSourcePropType } from 'react-native';

/**
 * Metro requires build-time literal `require(...)` calls, so question images
 * are declared in a static registry keyed by the content-pack `assetId`.
 * Question visuals fall back to an emoji when no entry exists here.
 */
export const QUESTION_VISUAL_ASSETS: Record<string, ImageSourcePropType> = {
  'asset-berries-3': require('../../assets/questions/berries-3.png'),
  'asset-monster-eye': require('../../assets/questions/monster-eye.png'),
  'asset-stars-3': require('../../assets/questions/stars-3.png'),
  'asset-stars-5': require('../../assets/questions/stars-5.png'),
  'asset-monsters-4': require('../../assets/questions/monsters-4.png'),
  'asset-horns-3': require('../../assets/questions/horns-3.png'),
  'asset-numbers-1-5': require('../../assets/questions/numbers-1-5.png'),
  'asset-shapes-csc': require('../../assets/questions/shapes-circle-square-circle.png'),
};

export function resolveQuestionVisual(assetId: string | undefined): ImageSourcePropType | null {
  if (!assetId) {
    return null;
  }
  return QUESTION_VISUAL_ASSETS[assetId] ?? null;
}
