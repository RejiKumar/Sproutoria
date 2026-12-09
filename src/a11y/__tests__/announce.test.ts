import { afterEach, describe, expect, it, jest } from '@jest/globals';

import {
  announce,
  feedbackAnnouncement,
  rewardAnnouncement,
  setAnnouncerForTesting,
} from '@/a11y/announce';

describe('announceForAccessibility seam', () => {
  afterEach(() => {
    setAnnouncerForTesting(null);
  });

  it('routes announcements to the injected announcer', () => {
    const announcer = { announce: jest.fn() };
    setAnnouncerForTesting(announcer);
    announce('Hello child', 'info');
    expect(announcer.announce).toHaveBeenCalledWith('Hello child', 'info');
  });

  it('passes feedback kinds through', () => {
    const announcer = { announce: jest.fn() };
    setAnnouncerForTesting(announcer);
    announce('Nice one', 'success');
    announce('Keep going', 'error');
    expect(announcer.announce).toHaveBeenCalledWith('Nice one', 'success');
    expect(announcer.announce).toHaveBeenCalledWith('Keep going', 'error');
  });

  it('resets to the native announcer after the test seam is cleared', () => {
    const announcer = { announce: jest.fn() };
    setAnnouncerForTesting(announcer);
    setAnnouncerForTesting(null);
    expect(() => announce('phew', 'info')).not.toThrow();
  });
});

describe('announcement copy', () => {
  it('builds feedback copy for correct answers', () => {
    expect(feedbackAnnouncement(true)).toBe('Nice one. Well done.');
  });

  it('builds feedback copy for incorrect answers', () => {
    expect(feedbackAnnouncement(false)).toBe('Not quite. Keep going.');
  });

  it('joins earned rewards into a reward announcement', () => {
    expect(rewardAnnouncement(['Sticker', 'Buddy'])).toBe('You earned Sticker, Buddy.');
  });

  it('returns empty copy when nothing was earned', () => {
    expect(rewardAnnouncement([])).toBe('');
  });
});
