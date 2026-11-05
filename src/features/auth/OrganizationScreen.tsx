import { useState } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import { Button } from '@/shared/ui/Button';
import { Section } from '@/shared/ui/Operational';
import { useSession } from './SessionProvider';
import { AuthHeader } from './components/AuthHeader';
import { colors, radii, spacing } from '@/shared/theme/tokens';

export function OrganizationScreen() {
  const { session, selectOrganization, signOut } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const select = async (id: string) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await selectOrganization(id);
      router.replace('/today');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to select workspace.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page
      title="Select workspace"
      subtitle={session?.user.email ?? ''}
      header={<AuthHeader />}
    >
      <Section title="Your workspaces">
        {session?.memberships.length === 0 && (
          <View style={styles.emptyContainer}>
            <Text variant="body" style={{ color: colors.inkSecondary }}>
              No workspace memberships. Contact your organization owner.
            </Text>
          </View>
        )}
        {session?.memberships.map((m) => {
          const isActive = session.activeOrganizationId === m.organizationId;
          const initials = m.organizationName
            .split(' ')
            .map((n) => n[0])
            .slice(0, 2)
            .join('')
            .toUpperCase();

          return (
            <Pressable
              key={m.organizationId}
              accessibilityRole="button"
              accessibilityState={{
                disabled: busy,
                selected: isActive,
              }}
              disabled={busy}
              onPress={() => void select(m.organizationId)}
              style={({ pressed }) => [
                styles.orgRow,
                isActive && styles.orgRowActive,
                pressed && { backgroundColor: colors.pressed },
                busy && { opacity: 0.6 },
              ]}
            >
              <View
                style={[
                  styles.orgMonogram,
                  isActive && styles.orgMonogramActive,
                ]}
              >
                <Text
                  variant="label"
                  style={[
                    styles.orgMonogramText,
                    isActive && styles.orgMonogramTextActive,
                  ]}
                >
                  {initials}
                </Text>
              </View>
              <View style={styles.orgInfo}>
                <Text variant="control" style={styles.orgName}>
                  {m.organizationName}
                </Text>
                <Text variant="metadata" style={styles.orgRole}>
                  {m.role.toUpperCase()}
                  {isActive ? ' · CURRENT ACTIVE' : ''}
                </Text>
              </View>
              {isActive && (
                <View style={styles.activeDot} />
              )}
            </Pressable>
          );
        })}
      </Section>

      {busy && (
        <Text
          variant="metadata"
          style={{ color: colors.inkSecondary, textAlign: 'center' }}
          accessibilityLiveRegion="polite"
        >
          Opening workspace…
        </Text>
      )}

      {error ? (
        <Text
          accessibilityRole="alert"
          variant="metadata"
          style={{ color: colors.danger, textAlign: 'center' }}
        >
          {error}
        </Text>
      ) : null}

      <Button
        label="Sign out"
        variant="secondary"
        disabled={busy}
        onPress={() => void signOut()}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  emptyContainer: {
    padding: spacing.lg,
  },
  orgRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    minHeight: 56,
  },
  orgRowActive: {
    backgroundColor: colors.accentSubtle,
  },
  orgMonogram: {
    width: 36,
    height: 36,
    borderRadius: radii.label,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  orgMonogramActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  orgMonogramText: {
    color: colors.inkSecondary,
    fontWeight: '600',
  },
  orgMonogramTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  orgInfo: {
    flex: 1,
    gap: 2,
  },
  orgName: {
    color: colors.ink,
  },
  orgRole: {
    color: colors.inkMuted,
    letterSpacing: 0.5,
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
});
