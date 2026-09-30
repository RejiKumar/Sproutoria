import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { AnswerButton } from '@/game-ui/AnswerButton';

const LONG_OPTION =
  'A very long answer that has to wrap onto several lines inside its answer cell without pushing the row past the screen edge';

function flatStyle(value: unknown): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const visit = (node: unknown) => {
    if (Array.isArray(node)) {
      node.forEach(visit);
    } else if (node && typeof node === 'object') {
      Object.assign(out, node as Record<string, unknown>);
    }
  };
  visit(value);
  return out;
}

function labelEl() {
  const el = screen.getByText(LONG_OPTION);
  const style = flatStyle(el.props.style);
  return { el, style };
}

describe('AnswerButton', () => {
  it('renders a short option with its badge, full label, and button semantics', async () => {
    const onPress = jest.fn();
    await render(<AnswerButton label="Red" index={0} onPress={onPress} testID="opt-red" />);
    expect(screen.getByRole('button', { name: 'Red' })).toBeTruthy();
    expect(screen.getByText('Red')).toBeTruthy();
    expect(screen.getByText('A')).toBeTruthy();
    fireEvent.press(screen.getByTestId('opt-red'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders a long multi-line option in full, with no truncation props and a shrinkable label', async () => {
    await render(<AnswerButton label={LONG_OPTION} index={1} testID="opt-long" />);

    const { el, style } = labelEl();
    expect(el).toBeTruthy();
    expect(el.props.numberOfLines).toBeUndefined();
    expect(el.props.ellipsizeMode).toBeUndefined();
    expect(style.flex).toBe(1);
    expect(style.minWidth).toBe(0);
    expect(style.flexShrink).toBe(1);

    const wrap = flatStyle(screen.getByTestId('opt-long').props.style);
    expect(wrap.minWidth).toBe(0);
    expect(wrap.flexShrink).toBe(1);
  });

  it('renders a long option among several options without clipping any label', async () => {
    await render(
      <>
        <AnswerButton label="Even less" index={0} testID="opt-short" />
        <AnswerButton label={LONG_OPTION} index={1} testID="opt-long-sibling" />
        <AnswerButton label="Never" index={2} testID="opt-tiny" />
      </>,
    );

    for (const text of ['Even less', LONG_OPTION, 'Never']) {
      const option = screen.getByText(text);
      expect(option).toBeTruthy();
      expect(option.props.numberOfLines).toBeUndefined();
    }
    expect(screen.getByTestId('opt-short')).toBeTruthy();
    expect(screen.getByTestId('opt-long-sibling')).toBeTruthy();
    expect(screen.getByTestId('opt-tiny')).toBeTruthy();
  });
});
