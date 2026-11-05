import { useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import {
  Section,
  ActionRow,
  Metadata,
  StatePanel,
} from '@/shared/ui/Operational';
import { technicianService } from '@/services';
import { useResource } from '@/shared/hooks/useResource';
import { useSession, useWorkspace } from './SessionProvider';
import { useWorkspaceScope } from './useWorkspaceScope';
import { colors, spacing } from '@/shared/theme/tokens';

export function ProfileScreen() {
  const { session } = useSession();
  const member = useWorkspace();
  const scope = useWorkspaceScope();
  const { data, loading, error, retry } = useResource(
    useCallback(() => technicianService.getTechnician(scope), [scope]),
  );

  const initials = (session?.user.name ?? '')
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <Page title="Profile" tabScreen>
      {/* Profile header with avatar */}
      <View style={styles.profileHeader}>
        <View style={styles.avatar}>
          <Text variant="section" style={styles.avatarText}>
            {initials}
          </Text>
        </View>
        <View style={styles.profileInfo}>
          <Text variant="recordTitle" style={{ color: colors.ink }}>
            {session?.user.name}
          </Text>
          <Text variant="metadata" style={{ color: colors.inkSecondary }}>
            {session?.user.email}
          </Text>
          <Text variant="label" style={styles.roleLabel}>
            {member.role.toUpperCase()}
          </Text>
        </View>
      </View>

      <Section title="Technician information">
        {loading && <StatePanel title="Loading technician…" busy />}
        {error && (
          <StatePanel
            title="Technician information unavailable"
            message={error}
            onRetry={retry}
          />
        )}
        {data && (
          <>
            <Metadata label="Name" value={data.name} />
            <Metadata label="Technician ID" value={data.id} />
            <Metadata label="Role" value={member.role} />
          </>
        )}
        {!data && !loading && !error && (
          <StatePanel
            title="Technician record unavailable"
            message="Your signed-in identity remains available above."
          />
        )}
      </Section>

      <Section title="Organization">
        <Metadata label="Workspace" value={member.organizationName} />
        <Metadata label="Organization ID" value={member.organizationId} />
        <Metadata label="Timezone" value={member.timezone} />
        {(session?.memberships.length ?? 0) > 1 && (
          <ActionRow
            title="Switch workspace"
            onPress={() => router.push('/organizations')}
          />
        )}
      </Section>

      <Section title="Account">
        <ActionRow
          title="Settings"
          onPress={() => router.push('/settings')}
        />
        <ActionRow
          title="Offline / sync status"
          onPress={() => router.push('/sync-status')}
        />
      </Section>
    </Page>
  );
}

const styles = StyleSheet.create({
  profileHeader: {
    flexDirection: 'row',
    gap: spacing.lg,
    alignItems: 'center',
    paddingBottom: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: spacing.xs,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.accentSubtle,
    borderWidth: 2,
    borderColor: colors.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarText: {
    color: colors.accent,
    letterSpacing: 0.5,
  },
  profileInfo: {
    flex: 1,
    gap: spacing.xs,
  },
  roleLabel: {
    color: colors.inkMuted,
    letterSpacing: 0.8,
    marginTop: 2,
  },
});
