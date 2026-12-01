import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Redirect } from 'expo-router';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import { Field } from '@/shared/ui/Field';
import { Button } from '@/shared/ui/Button';
import { useSession } from './SessionProvider';
import { entryDestination } from './model';
import { AuthHeader } from './components/AuthHeader';
import { colors, spacing } from '@/shared/theme/tokens';

export function SignInScreen() {
  const { signIn, signUp, session } = useSession();
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (session) return <Redirect href={entryDestination(session)} />;

  const isSignUp = mode === 'sign-up';

  const submit = async () => {
    if (busy) return;
    if (isSignUp) {
      if (
        !firstName.trim() ||
        !lastName.trim() ||
        !organizationName.trim() ||
        !email.trim() ||
        !password
      ) {
        setError('Fill in all required fields to create your account.');
        return;
      }
      if (password.length < 8) {
        setError('Use a password with at least 8 characters.');
        return;
      }
    } else if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      if (isSignUp) {
        await signUp({
          firstName,
          lastName,
          organizationName,
          email,
          password,
        });
      } else {
        await signIn(email, password);
      }
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : isSignUp
            ? 'Unable to create your account. Try again.'
            : 'Unable to sign in. Try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page
      title={isSignUp ? 'Create account' : 'Sign in'}
      header={<AuthHeader />}
    >
      <View style={styles.form}>
        {isSignUp && (
          <>
            <Field
              label="First name"
              value={firstName}
              onChangeText={setFirstName}
              autoCapitalize="words"
              autoComplete="given-name"
              editable={!busy}
            />
            <Field
              label="Last name"
              value={lastName}
              onChangeText={setLastName}
              autoCapitalize="words"
              autoComplete="family-name"
              editable={!busy}
            />
            <Field
              label="Organization name"
              value={organizationName}
              onChangeText={setOrganizationName}
              autoCapitalize="words"
              autoComplete="organization"
              editable={!busy}
            />
          </>
        )}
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
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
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
        <Button
          label={isSignUp ? 'Create account' : 'Sign in'}
          busy={busy}
          onPress={() => void submit()}
        />
      </View>

      <Button
        label={
          isSignUp
            ? 'Already have an account? Sign in'
            : 'Create an account'
        }
        variant="secondary"
        disabled={busy}
        onPress={() => {
          setMode(isSignUp ? 'sign-in' : 'sign-up');
          setError('');
        }}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: spacing.md,
  },
});
