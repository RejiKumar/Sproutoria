import { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { avatarMeta } from '@/child';
import {
  APP_START_MS,
  childSummary,
  recommendationsFor,
  weeklyActivity,
  worldProgressFor,
  type ChildIdentity,
} from '@/dashboard';
import type { ContentPack } from '@/data/model/content';
import { AvatarBadge } from '@/design-system/AvatarBadge';
import { Card } from '@/design-system/Card';
import { Text } from '@/design-system/Text';
import type { ProgressionState } from '@/progression/types';
import { emptyProgression } from '@/progression';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const BAR_MAX_HEIGHT = 48;
const BAR_MIN_HEIGHT = 4;

export interface ParentDashboardProps {
  profiles: ChildIdentity[];
  progressByChild: Record<string, ProgressionState>;
  pack: ContentPack | null;
  now?: number;
}

function Section({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <Card id={title}>
      <View style={styles.sectionBody}>
        <Text variant="label" color="textMuted">
          {title}
        </Text>
        {children}
      </View>
    </Card>
  );
}

function SectionLine({ children }: PropsWithChildren) {
  return (
    <Text variant="body" style={styles.line}>
      {children}
    </Text>
  );
}

function barHeight(sessions: number, peak: number): number {
  if (peak === 0 || sessions === 0) {
    return BAR_MIN_HEIGHT;
  }
  return Math.max(BAR_MIN_HEIGHT, Math.round((sessions / peak) * BAR_MAX_HEIGHT));
}

export function ParentDashboard({ profiles, progressByChild, pack, now }: ParentDashboardProps) {
  if (!pack) {
    return null;
  }

  if (profiles.length === 0) {
    return (
      <Card id="dashboard-empty">
        <SectionLine>No child profiles yet.</SectionLine>
        <Text variant="caption" color="textMuted">
          Add a child profile to see their learning dashboard.
        </Text>
      </Card>
    );
  }

  return (
    <View style={styles.list}>
      {profiles.map((child) => {
        const progress = progressByChild[child.childId] ?? emptyProgression();
        const summary = childSummary(pack, child, progress);
        const weekly = weeklyActivity(progress, now ?? APP_START_MS);
        const recommendations = recommendationsFor(pack, progress);
        const world = worldProgressFor(pack, progress);
        const meta = avatarMeta(child.avatarId);

        return (
          <Card key={child.childId} id={`dashboard-${child.childId}`}>
            <View style={styles.childHeader}>
              <AvatarBadge emoji={meta.initial} id={child.childId} size={40} />
              <View style={styles.childHeaderInfo}>
                <Text variant="heading">{child.nickname}</Text>
                <Text variant="caption" color="textMuted">
                  {meta.label} · {child.ageBand} age band
                </Text>
              </View>
            </View>

            <View style={styles.totals}>
              <Text variant="body" color="textMuted">
                {summary.sessions} sessions · {summary.plays} plays
              </Text>
              <Text variant="body" color="textMuted">
                {summary.totalXp} XP · {summary.totalStars} stars
              </Text>
            </View>

            <Section title="Activity">
              {summary.recentSessions.length === 0 ? (
                <Text variant="caption" color="textMuted">
                  No activity yet.
                </Text>
              ) : (
                summary.recentSessions.map((session, index) => (
                  <SectionLine key={`${session.gameId}-${session.completedAt}-${index}`}>
                    {`${session.gameName} — ${session.stars} stars · ${session.xp} XP`}
                  </SectionLine>
                ))
              )}
            </Section>

            <Section title="Skills practiced">
              {summary.skills.length === 0 ? (
                <Text variant="caption" color="textMuted">
                  No skills practiced yet.
                </Text>
              ) : (
                summary.skills.map((skill) => (
                  <SectionLine key={skill.skillId}>
                    {`${skill.name} — ${skill.plays} plays · ${Math.round(skill.accuracy * 100)}%`}
                  </SectionLine>
                ))
              )}
            </Section>

            <Section title="Games">
              {summary.games.map((game) => (
                <SectionLine key={game.gameId}>
                  {`${game.name} — ${game.plays} plays · best ${game.bestStars} stars · ${game.completedLevels} of ${game.totalLevels} levels`}
                </SectionLine>
              ))}
            </Section>

            <Section title="Trends">
              <View style={styles.bars}>
                {weekly.days.map((day, index) => (
                  <View key={`${day.label}-${index}`} style={styles.barCol}>
                    <View
                      style={[styles.bar, { height: barHeight(day.sessions, weekly.peakSessions) }]}
                    />
                    <Text variant="caption" color="textMuted" style={styles.barLabel}>
                      {day.label}
                    </Text>
                  </View>
                ))}
              </View>
              <Text variant="caption" color="textMuted">
                {weekly.days.reduce((total, day) => total + day.sessions, 0)} sessions in the last 7
                days
              </Text>
            </Section>

            <Section title="Recommendations">
              {recommendations.length === 0 ? (
                <Text variant="caption" color="textMuted">
                  Staying strong — every game played, every skill practiced, every level complete.
                </Text>
              ) : (
                recommendations.map((recommendation) => (
                  <View key={recommendation.key} style={styles.recommendation}>
                    <Text variant="body" style={styles.line}>
                      {recommendation.title}
                    </Text>
                    <Text variant="caption" color="textMuted">
                      {recommendation.detail}
                    </Text>
                  </View>
                ))
              )}
            </Section>

            <Section title="World progress">
              {world.worlds.map((entry) => (
                <SectionLine key={entry.worldId}>
                  {`${entry.worldName} — ${entry.placedCount} of ${entry.totalCount} items placed`}
                </SectionLine>
              ))}
              <Text variant="caption" color="textMuted">
                collected {world.collectedRewards} of {world.totalRewards} rewards
              </Text>
            </Section>
          </Card>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.lg },
  childHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  childHeaderInfo: { flex: 1, gap: spacing.xxs },
  totals: { gap: spacing.xxs },
  sectionBody: { gap: spacing.xxs, width: '100%' },
  line: { lineHeight: 20 },
  recommendation: { gap: spacing.xxs },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  barCol: { alignItems: 'center', gap: spacing.xxs },
  bar: {
    width: 20,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  barLabel: { fontSize: 10 },
});
