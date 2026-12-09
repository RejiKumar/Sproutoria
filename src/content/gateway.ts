import { doc, getDoc, getFirestore } from '@react-native-firebase/firestore';

import { validateContentDocument, type ContentDocument } from './publish';

export interface ContentGateway {
  readContentDocument(channel: string): Promise<ContentDocument | null>;
}

export function createFirestoreContentGateway(): ContentGateway {
  return {
    async readContentDocument(channel) {
      const snapshot = await getDoc(doc(getFirestore(), 'content', `pack-${channel}`));
      if (!snapshot.exists) {
        return null;
      }
      const result = validateContentDocument(snapshot.data());
      return result.ok ? result.document : null;
    },
  };
}
