import { useState } from 'react';
import { Redirect } from 'expo-router';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import { Field } from '@/shared/ui/Field';
import { Button } from '@/shared/ui/Button';
import { Notice } from '@/shared/ui/Operational';
import { demoAccount } from '@/services/mock/authFixtures';
import { useSession } from './SessionProvider';
import { entryDestination } from './model';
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
    <Page title="FieldOps" subtitle="Technician mobile app">
      <Text variant="section">Sign in</Text>
      <Text>Access your assigned field work.</Text>
      <Notice>
        Mock authentication · session lasts until sign-out or app restart.
      </Notice>
      <Field
        label="Email"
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
      {error && <Text accessibilityRole="alert">{error}</Text>}
      <Button label="Sign in" busy={busy} onPress={() => void submit()} />
      <Text variant="metadata">
        Demo account: {demoAccount.email}
        {'\n'}Password: {demoAccount.password}
      </Text>
    </Page>
  );
}
