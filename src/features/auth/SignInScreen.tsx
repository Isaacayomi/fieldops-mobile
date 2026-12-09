import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Redirect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Brand } from '@/shared/brand/Brand';
import { Text } from '@/shared/ui/Text';
import { colors, spacing } from '@/shared/theme/tokens';
import { useSession } from './SessionProvider';
import { entryDestination } from './model';

type InputIconName = 'user' | 'building' | 'mail' | 'lock';

function InputIcon({ name }: { name: InputIconName }) {
  const color = colors.inkSecondary;
  return (
    <Svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {name === 'user' ? (
        <>
          <Path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
          <Circle cx={12} cy={7} r={4} />
        </>
      ) : name === 'building' ? (
        <>
          <Rect x={4} y={3} width={16} height={18} rx={2} />
          <Path d="M9 7h1 M14 7h1 M9 11h1 M14 11h1 M9 15h1 M14 15h1 M10 21v-3h4v3" />
        </>
      ) : name === 'mail' ? (
        <>
          <Rect x={3} y={5} width={18} height={14} rx={2} />
          <Path d="m3 7 9 6 9-6" />
        </>
      ) : (
        <>
          <Rect x={5} y={11} width={14} height={10} rx={2} />
          <Path d="M8 11V7a4 4 0 1 1 8 0v4" />
        </>
      )}
    </Svg>
  );
}

function EyeIcon({ open }: { open: boolean }) {
  return (
    <Svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke={colors.inkMuted}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {open ? (
        <>
          <Path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
          <Circle cx={12} cy={12} r={3} />
        </>
      ) : (
        <>
          <Path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
          <Path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.4 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
          <Path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3.6 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
          <Path d="M2 2l20 20" />
        </>
      )}
    </Svg>
  );
}

function PillField({
  icon,
  placeholder,
  value,
  onChangeText,
  secureTextEntry,
  keyboardType,
  autoCapitalize = 'none',
  autoComplete,
  editable = true,
  rightSlot,
  onSubmitEditing,
}: {
  icon: InputIconName;
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  secureTextEntry?: boolean | undefined;
  keyboardType?: 'default' | 'email-address' | undefined;
  autoCapitalize?: 'none' | 'words' | undefined;
  autoComplete?:
    | 'email'
    | 'password'
    | 'new-password'
    | 'given-name'
    | 'family-name'
    | 'organization'
    | undefined;
  editable?: boolean | undefined;
  rightSlot?: ReactNode | undefined;
  onSubmitEditing?: (() => void) | undefined;
}) {
  return (
    <View style={styles.pillInput}>
      <View style={styles.pillIcon}>
        <InputIcon name={icon} />
      </View>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.inkMuted}
        secureTextEntry={Boolean(secureTextEntry)}
        keyboardType={keyboardType ?? 'default'}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        autoComplete={autoComplete}
        editable={editable}
        onSubmitEditing={onSubmitEditing}
        style={styles.textInput}
      />
      {rightSlot}
    </View>
  );
}

export function SignInScreen() {
  const { signIn, signUp, session } = useSession();
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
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
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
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

  const toggleMode = () => {
    setMode(isSignUp ? 'sign-in' : 'sign-up');
    setError('');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          automaticallyAdjustKeyboardInsets
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            {!isSignUp && <Brand iconSize={36} showWordmark={false} />}
            <Text variant="title" style={styles.heading}>
              {isSignUp ? 'Register' : 'Welcome Back'}
            </Text>
            <Text variant="metadata" style={styles.subtitle}>
              {isSignUp ? 'Create your new account' : 'Sign in to your account'}
            </Text>
          </View>

          <View style={styles.form}>
            {isSignUp && (
              <>
                <View style={styles.rowFields}>
                  <View style={styles.halfField}>
                    <PillField
                      icon="user"
                      placeholder="First name"
                      value={firstName}
                      onChangeText={setFirstName}
                      autoCapitalize="words"
                      autoComplete="given-name"
                      editable={!busy}
                    />
                  </View>
                  <View style={styles.halfField}>
                    <PillField
                      icon="user"
                      placeholder="Last name"
                      value={lastName}
                      onChangeText={setLastName}
                      autoCapitalize="words"
                      autoComplete="family-name"
                      editable={!busy}
                    />
                  </View>
                </View>

                <PillField
                  icon="building"
                  placeholder="Organization name"
                  value={organizationName}
                  onChangeText={setOrganizationName}
                  autoCapitalize="words"
                  autoComplete="organization"
                  editable={!busy}
                />
              </>
            )}

            <PillField
              icon="mail"
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoComplete="email"
              editable={!busy}
            />

            <PillField
              icon="lock"
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoComplete={isSignUp ? 'new-password' : 'password'}
              editable={!busy}
              onSubmitEditing={!isSignUp ? () => void submit() : undefined}
              rightSlot={
                <Pressable
                  onPress={() => setShowPassword((v) => !v)}
                  accessibilityLabel={
                    showPassword ? 'Hide password' : 'Show password'
                  }
                  hitSlop={8}
                  style={styles.eyeButton}
                >
                  <EyeIcon open={showPassword} />
                </Pressable>
              }
            />

            {isSignUp && (
              <PillField
                icon="lock"
                placeholder="Confirm Password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showPassword}
                autoComplete="new-password"
                editable={!busy}
                onSubmitEditing={() => void submit()}
              />
            )}

            {!isSignUp ? (
              <View style={styles.metaRow}>
                <Pressable
                  onPress={() => setRememberMe((v) => !v)}
                  style={styles.rememberRow}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: rememberMe }}
                >
                  <View
                    style={[
                      styles.checkbox,
                      rememberMe && styles.checkboxChecked,
                    ]}
                  >
                    {rememberMe && <Text style={styles.checkmark}>✓</Text>}
                  </View>
                  <Text variant="metadata" style={styles.rememberText}>
                    Remember me
                  </Text>
                </Pressable>
                <Text variant="metadata" style={styles.forgotText}>
                  Need access? Contact admin
                </Text>
              </View>
            ) : (
              <Text variant="metadata" style={styles.legalText}>
                By signing up you agree to our{' '}
                <Text variant="metadata" style={styles.legalStrong}>
                  Terms of use
                </Text>{' '}
                and{' '}
                <Text variant="metadata" style={styles.legalStrong}>
                  Privacy notice
                </Text>
              </Text>
            )}

            {error ? (
              <Text
                accessibilityRole="alert"
                variant="metadata"
                style={styles.errorText}
              >
                {error}
              </Text>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isSignUp ? 'Sign Up' : 'Login'}
              disabled={busy}
              onPress={() => void submit()}
              style={({ pressed }) => [
                styles.ctaButton,
                (busy || pressed) && styles.ctaButtonPressed,
              ]}
            >
              {busy ? (
                <ActivityIndicator color={colors.surface} />
              ) : (
                <Text variant="label" style={styles.ctaLabel}>
                  {isSignUp ? 'Sign Up' : 'Login'}
                </Text>
              )}
            </Pressable>
          </View>

          <View style={styles.footer}>
            <Text variant="metadata" style={styles.footerText}>
              {isSignUp
                ? 'Already have an account? '
                : "Don't have an account? "}
            </Text>
            <Pressable onPress={toggleMode} disabled={busy} hitSlop={8}>
              <Text variant="metadata" style={styles.footerLink}>
                {isSignUp ? 'Login' : 'Sign Up'}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    gap: spacing.xl,
  },
  hero: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  heading: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    color: colors.ink,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    color: colors.inkMuted,
    fontSize: 14,
    textAlign: 'center',
  },
  form: {
    gap: spacing.md,
  },
  rowFields: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  halfField: {
    flex: 1,
  },
  pillInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceRaised,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 50,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  pillIcon: {
    width: 20,
    alignItems: 'center',
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    color: colors.ink,
    paddingVertical: spacing.sm,
  },
  eyeButton: {
    padding: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: -spacing.xs,
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  checkboxChecked: {
    backgroundColor: colors.cobalt,
    borderColor: colors.cobalt,
  },
  checkmark: {
    color: colors.surface,
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 13,
  },
  rememberText: {
    color: colors.inkSecondary,
    fontSize: 13,
  },
  forgotText: {
    color: colors.cobalt,
    fontSize: 12.5,
    fontWeight: '600',
  },
  legalText: {
    color: colors.inkMuted,
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
  },
  legalStrong: {
    color: colors.ink,
    fontWeight: '600',
    fontSize: 12.5,
  },
  errorText: {
    color: colors.danger,
    textAlign: 'center',
    fontSize: 13,
  },
  ctaButton: {
    backgroundColor: colors.cobalt,
    borderRadius: 999,
    minHeight: 50,
    marginTop: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  ctaButtonPressed: {
    opacity: 0.85,
  },
  ctaLabel: {
    color: colors.surface,
    fontSize: 15.5,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    color: colors.inkMuted,
    fontSize: 13.5,
  },
  footerLink: {
    color: colors.cobalt,
    fontWeight: '700',
    fontSize: 13.5,
  },
});
