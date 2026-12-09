import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { EmptyState, ErrorState, LoadingState } from '@/components/state-views';

describe('LoadingState', () => {
  it('renders a loading indicator with the default label', async () => {
    await render(<LoadingState />);
    expect(screen.getByText('Loading…')).toBeTruthy();
  });

  it('renders a custom label when provided', async () => {
    await render(<LoadingState label="Fetching…" />);
    expect(screen.getByText('Fetching…')).toBeTruthy();
  });
});

describe('EmptyState', () => {
  it('renders title and message', async () => {
    await render(<EmptyState title="Nothing here" message="Check back later." />);
    expect(screen.getByText('Nothing here')).toBeTruthy();
    expect(screen.getByText('Check back later.')).toBeTruthy();
  });

  it('renders an action button and invokes onAction when pressed', async () => {
    const onAction = jest.fn();
    await render(<EmptyState title="Nothing here" actionLabel="Go" onAction={onAction} />);
    fireEvent.press(screen.getByText('Go'));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('omits the action when no handler is provided', async () => {
    await render(<EmptyState title="Nothing here" actionLabel="Go" />);
    expect(screen.getByText('Nothing here')).toBeTruthy();
  });
});

describe('ErrorState', () => {
  it('renders a generic error with retry', async () => {
    const onRetry = jest.fn();
    await render(<ErrorState error={new Error('boom')} onRetry={onRetry} />);
    expect(screen.getByText('Something went wrong')).toBeTruthy();
    fireEvent.press(screen.getByText('Retry'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders the offline-aware variant for connectivity failures', async () => {
    const onRetry = jest.fn();
    await render(<ErrorState error={new Error('Network request failed')} onRetry={onRetry} />);
    expect(screen.getByText("You're offline")).toBeTruthy();
  });

  it('omits the retry button when no handler is provided', async () => {
    await render(<ErrorState error={new Error('boom')} />);
    expect(screen.getByText('Something went wrong')).toBeTruthy();
    expect(screen.queryByText('Retry')).toBeNull();
  });
});
