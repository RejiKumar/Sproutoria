export interface ContentPackMeta {
  version: string;
  packName: string;
  locale: string;
}

export interface ChallengeDefinition {
  id: string;
  kind: string;
}

export interface ContentPack {
  meta: ContentPackMeta;
  challenges: ChallengeDefinition[];
}
