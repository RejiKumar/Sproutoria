import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { Text } from '@/design-system/Text';
import {
  CategoryCircle,
  GlowCard,
  LevelDots,
  LevelStrip,
  ProgressBar,
  ProgressRing,
  SkillPill,
  StarRow,
  gameGlyph,
  skillColor,
  skillLabel,
} from '@/game-ui';
import { ReduceMotionContext } from '@/motion/reduce-motion';

describe('game-ui primitives', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('maps game kinds to deterministic glyphs and skill labels', () => {
    expect(gameGlyph('monster-count')).toBe('🔢');
    expect(gameGlyph('unknown-kind')).toBe('🎮');
    expect(skillLabel(['skill-numeracy'])).toBe('Math');
    expect(skillColor(['skill-science'])).toBe('#58C98D');
  });

  it('renders a glowing card and fires onPress', async () => {
    const onPress = jest.fn();
    await render(
      <GlowCard tone="#FFC24B" onPress={onPress} testID="glow-card">
        <Text>hello card</Text>
      </GlowCard>,
    );
    expect(screen.getByText('hello card')).toBeTruthy();
    fireEvent.press(screen.getByTestId('glow-card'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders progress bars with an accessibility value', async () => {
    await render(<ProgressBar progress={0.5} testID="bar" />);
    const bar = screen.getByTestId('bar');
    expect(bar.props.accessibilityValue).toEqual({ min: 0, max: 100, now: 50 });
  });

  it('renders a progress ring label inside the canvas wrapper', async () => {
    await render(
      <ProgressRing progress={0.75} testID="ring">
        <></>
      </ProgressRing>,
    );
    const ring = screen.getByTestId('ring');
    expect(ring.props.accessibilityValue).toEqual({ min: 0, max: 100, now: 75 });
  });

  it('renders stars and level dots that reflect counts', async () => {
    const { rerender } = await render(<StarRow count={2} testID="stars" />);
    expect(screen.getByTestId('stars').props.children).toHaveLength(3);
    await rerender(<LevelDots unlocked={1} total={3} testID="dots" />);
    expect(screen.getByTestId('dots').props.children).toHaveLength(3);
  });

  it('renders skill pills and category circles', async () => {
    await render(<CategoryCircle label="Games" emoji="🎮" color="#FF7A90" testID="cat-games" />);
    expect(screen.getByText('Games')).toBeTruthy();
    await render(<SkillPill skill="reading" testID="pill" />);
    expect(screen.getByText(/Reading/)).toBeTruthy();
  });

  it('stays static under reduce motion for the ring', async () => {
    await render(
      <ReduceMotionContext.Provider value={true}>
        <ProgressRing progress={0.4} testID="ring-reduced" />
      </ReduceMotionContext.Provider>,
    );
    expect(screen.getByTestId('ring-reduced')).toBeTruthy();
  });

  it('clamps progress values into range', async () => {
    const { rerender } = await render(<ProgressBar progress={1.4} testID="clamped" />);
    expect(screen.getByTestId('clamped').props.accessibilityValue.now).toBe(100);
    await rerender(<ProgressBar progress={-0.2} testID="clamped" />);
    expect(screen.getByTestId('clamped').props.accessibilityValue.now).toBe(0);
  });

  it('renders a Candy-Crush-style strip of numbered levels', async () => {
    await render(<LevelStrip total={5} unlocked={3} testID="strip" />);
    expect(screen.getByTestId('strip').props.children).toHaveLength(5);
    expect(screen.getByText('1')).toBeTruthy();
    expect(screen.getByText('5')).toBeTruthy();
  });

  it('shows earned stars on level chips and includes them in the label', async () => {
    const onSelect = jest.fn();
    const view = await render(
      <LevelStrip total={3} unlocked={2} stars={[2, 0, 1]} onSelect={onSelect} testID="strip" />,
    );
    expect(view.getByRole('button', { name: 'Level 1, 2 of 3 stars' })).toBeTruthy();
    expect(view.getAllByTestId('level-star')).toHaveLength(9);
    expect(view.queryByRole('button', { name: 'Level 3, 1 of 3 stars' })).toBeNull();
  });

  it('fires onSelect only for unlocked level chips', async () => {
    const onSelect = jest.fn();
    await render(
      <LevelStrip total={3} unlocked={2} current={1} onSelect={onSelect} testID="strip" />,
    );
    fireEvent.press(screen.getByLabelText('Level 1'));
    fireEvent.press(screen.getByLabelText('Level 2'));
    expect(screen.queryByLabelText('Level 3')).toBeNull();
    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(onSelect).toHaveBeenCalledWith(1);
    expect(onSelect).toHaveBeenCalledWith(2);
  });
});
