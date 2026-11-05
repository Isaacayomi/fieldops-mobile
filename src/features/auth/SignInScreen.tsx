import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Redirect } from 'expo-router';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import { Field } from '@/shared/ui/Field';
import { Button } from '@/shared/ui/Button';
import { demoAccount } from '@/services/mock/authFixtures';
import { useSession } from './SessionProvider';
import { entryDestination } from './model';
import { AuthHeader } from './components/AuthHeader';
import { colors, spacing } from '@/shared/theme/tokens';

export function SignInScreen() {
  const { signIn, session } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (session) return <Redirect href={entryDestination(session)} />;

  const submit = async () => {
    if (busy) return;
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await signIn(email, password);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Unable to sign in. Try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page title="Sign in" header={<AuthHeader />}>
      {/* Credential form — no card wrapping, fields sit directly on the surface */}
      <View style={styles.form}>
        <Field
          label="Email address"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          autoComplete="email"
          editable={!busy}
        />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="current-password"
          editable={!busy}
          onSubmitEditing={() => void submit()}
        />
        {error ? (
          <Text
            accessibilityRole="alert"
            variant="metadata"
            style={{ color: colors.danger }}
          >
            {error}
          </Text>
        ) : null}
        <Button label="Sign in" busy={busy} onPress={() => void submit()} />
      </View>

      {/* Divider */}
      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text variant="label" style={styles.dividerText}>
          OR
        </Text>
        <View style={styles.dividerLine} />
      </View>

      <Button
        label="Use demo technician account"
        variant="secondary"
        onPress={() => {
          setEmail(demoAccount.email);
          setPassword(demoAccount.password);
        }}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: spacing.md,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginVertical: spacing.xs,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    color: colors.inkMuted,
    letterSpacing: 1,
  },
});
