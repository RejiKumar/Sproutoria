import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { DeleteAccount } from '@/account/DeleteAccountSection';
import {
  deleteParentAccount,
  RECENT_SIGN_IN_MS,
  type DeleteAccountDeps,
  type DeleteAccountResult,
} from '@/account/deleteAccount';

function makeDeps(overrides: Partial<DeleteAccountDeps> = {}) {
  const calls: string[] = [];
  const deps: DeleteAccountDeps = {
    currentParent: () => ({ uid: 'parent-1', lastSignInAt: 1_000_000 }),
    deleteCloudData: async (uid) => {
      calls.push(`cloud:${uid}`);
    },
    deleteSignIn: async () => {
      calls.push('sign-in');
    },
    eraseDevice: async () => {
      calls.push('device');
      return 'erased';
    },
    now: () => 1_000_000,
    ...overrides,
  };
  return { deps, calls };
}

describe('deleteParentAccount', () => {
  it('removes cloud data, then the sign-in, then device data', async () => {
    const { deps, calls } = makeDeps();
    await expect(deleteParentAccount(deps)).resolves.toBe('deleted');
    expect(calls).toEqual(['cloud:parent-1', 'sign-in', 'device']);
  });

  it('removes nothing when the sign-in is stale or missing', async () => {
    const stale = makeDeps({ now: () => 1_000_000 + RECENT_SIGN_IN_MS + 1 });
    await expect(deleteParentAccount(stale.deps)).resolves.toBe('sign-in-again');
    const none = makeDeps({ currentParent: () => null });
    await expect(deleteParentAccount(none.deps)).resolves.toBe('sign-in-again');
    expect([...stale.calls, ...none.calls]).toEqual([]);
  });

  it('keeps the account and device data when the cloud delete fails', async () => {
    const { deps, calls } = makeDeps({
      deleteCloudData: async () => {
        throw new Error('offline');
      },
    });
    await expect(deleteParentAccount(deps)).resolves.toBe('failed');
    expect(calls).toEqual([]);
  });

  it('says so when device data could not be cleared', async () => {
    const { deps } = makeDeps({ eraseDevice: async () => 'failed' });
    await expect(deleteParentAccount(deps)).resolves.toBe('deleted-local-remains');
  });
});

describe('DeleteAccount', () => {
  it('asks for confirmation before deleting', async () => {
    const remove = jest.fn(async (): Promise<DeleteAccountResult> => 'deleted');
    await render(<DeleteAccount remove={remove} />);
    await fireEvent.press(screen.getByLabelText('Delete my account'));
    expect(remove).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByLabelText('Yes, delete everything'));
    expect(remove).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('delete-account-message')).toHaveTextContent(/were deleted/);
  });
});
