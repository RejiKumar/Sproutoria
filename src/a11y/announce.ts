import { AccessibilityInfo } from 'react-native';

export type AnnouncementKind = 'info' | 'success' | 'error';

export interface Announcer {
  announce(message: string, kind: AnnouncementKind): void;
}

const defaultAnnouncer: Announcer = {
  announce(message) {
    AccessibilityInfo.announceForAccessibility(message);
  },
};

let activeAnnouncer: Announcer = defaultAnnouncer;

export function setAnnouncerForTesting(announcer: Announcer | null): void {
  activeAnnouncer = announcer ?? defaultAnnouncer;
}

export function announce(message: string, kind: AnnouncementKind = 'info'): void {
  activeAnnouncer.announce(message, kind);
}

export function feedbackAnnouncement(correct: boolean): string {
  return correct ? 'Nice one. Well done.' : 'Not quite. Keep going.';
}

export function rewardAnnouncement(rewardNames: string[]): string {
  if (rewardNames.length === 0) {
    return '';
  }
  return `You earned ${rewardNames.join(', ')}.`;
}
