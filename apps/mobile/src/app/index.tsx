import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { loginWithEmail, signUpWithEmail } from '@/services/auth';
import { createUserProfile, getUserProfile, updateUserProfile } from '@/services/user';

type AuthStage = 'signup' | 'login' | null;

export default function HomeScreen() {
  const { user, loading: authLoading, logout } = useAuth();
  const { height } = useWindowDimensions();

  const [authStage, setAuthStage] = useState<AuthStage>(null);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [signupFirstName, setSignupFirstName] = useState('');
  const [signupLastName, setSignupLastName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [profileName, setProfileName] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);
  const authPanelMaxHeight = Math.min(Math.max(height * 0.82, 460), 760);
  const modalScrollKey = authStage ?? 'none';

  useEffect(() => {
    const loadProfile = async () => {
      if (!user) {
        setProfileName('');
        setProfileLoading(false);
        return;
      }

      setProfileLoading(true);

      try {
        const profile = await getUserProfile(user.uid);
        setProfileName(profile?.name ?? '');
        setAuthStage(null);
        setErrorMessage(null);
      } catch {
        setProfileName('');
      } finally {
        setProfileLoading(false);
      }
    };

    void loadProfile();
  }, [user]);

  const firstName = useMemo(() => {
    if (profileLoading) {
      return '';
    }

    const trimmed = profileName.trim();
    if (!trimmed) {
      return user?.email?.split('@')[0] ?? 'User';
    }
    return trimmed.split(' ')[0];
  }, [profileLoading, profileName, user?.email]);

  const openLoginModal = () => {
    setErrorMessage(null);
    setLoginPassword('');
    setAuthStage('login');
  };

  const openSignupModal = () => {
    setErrorMessage(null);
    setSignupFirstName('');
    setSignupLastName('');
    setSignupPassword('');
    setAuthStage('signup');
  };

  const closeAuthModal = () => {
    if (busy) {
      return;
    }
    setErrorMessage(null);
    setAuthStage(null);
  };

  const onCreateAccount = async () => {
    try {
      setBusy(true);
      setErrorMessage(null);

      const email = signupEmail.trim();
      const password = signupPassword;
      const fullName = `${signupFirstName.trim()} ${signupLastName.trim()}`.trim();

      if (!email || !password || !signupFirstName.trim() || !signupLastName.trim()) {
        setErrorMessage('Please complete all fields.');
        return;
      }

      const authResult = await signUpWithEmail(email, password);
      await createUserProfile({
        uid: authResult.user.uid,
        email,
        acceptedTerms: true,
      });

      if (fullName) {
        // Store first+last name in the existing single `name` field for now.
        await updateUserProfile({
          uid: authResult.user.uid,
          name: fullName,
          school: '',
        });
      }

      setAuthStage(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to create account.');
    } finally {
      setBusy(false);
    }
  };

  const onLogin = async () => {
    try {
      setBusy(true);
      setErrorMessage(null);

      await loginWithEmail(loginEmail.trim(), loginPassword);
      setAuthStage(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to sign in.');
    } finally {
      setBusy(false);
    }
  };

  const onSignOut = async () => {
    try {
      await logout();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to sign out.');
    }
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {authLoading && (
          <ThemedView style={styles.loadingState}>
            <ActivityIndicator size="large" color="#1f6a42" />
            <ThemedText style={styles.loadingText}>Checking your session...</ThemedText>
          </ThemedView>
        )}

        {!authLoading && (
          <>

        <ThemedView style={styles.heroContainer}>
          <ThemedText style={styles.badge}>fundraising</ThemedText>
          <ThemedText style={styles.heroTitle}>
            Welcome
          </ThemedText>

          {!user && (
            <>
              <ThemedText style={styles.heroSubtitle}>Sign in to xxx or start fundraising.</ThemedText>

              <Pressable style={styles.secondaryCtaButton} onPress={openLoginModal}>
                <ThemedText style={styles.secondaryCtaButtonText}>Log in</ThemedText>
              </Pressable>

              <ThemedView style={styles.separatorRowLanding}>
                <ThemedView style={styles.separatorLineLanding} />
                <ThemedText style={styles.separatorText}>or</ThemedText>
                <ThemedView style={styles.separatorLineLanding} />
              </ThemedView>

              <Pressable onPress={openSignupModal}>
                <ThemedText style={styles.createLink}>Create an account</ThemedText>
              </Pressable>

              <ThemedView style={styles.landingSpacer} />

              <ThemedText style={styles.legalTextLanding}>
                By continuing to use xxx, you agree to the xxx terms and privacy policy.
              </ThemedText>
            </>
          )}

          {user && (
            <ThemedText style={styles.heroSubtitle}>
              {firstName ? `Welcome back, ${firstName}.` : 'Welcome back.'}
            </ThemedText>
          )}
        </ThemedView>
        </>
        )}

        <Modal
          visible={authStage !== null}
          transparent
          animationType="slide"
          onRequestClose={closeAuthModal}>
          <ThemedView style={styles.modalBackdrop}>
            <Pressable style={styles.modalBackdropTouch} onPress={closeAuthModal} />
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              keyboardVerticalOffset={12}
              style={styles.authPanelWrap}>
              <ScrollView
                key={modalScrollKey}
                style={styles.authPanelScrollView}
                contentContainerStyle={styles.authPanelScroll}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}>
                <ThemedView style={[styles.authPanel, { maxHeight: authPanelMaxHeight }]}>
                  <Pressable style={styles.closeButton} onPress={closeAuthModal}>
                    <ThemedText style={styles.closeButtonText}>×</ThemedText>
                  </Pressable>

                  {authStage === 'login' && (
                    <>
                      <ThemedText style={styles.authTitle}>Welcome</ThemedText>
                      <ThemedText style={styles.authSubtitle}>
                        Sign in to GoFundMe or sign up to continue.
                      </ThemedText>

                      <Pressable disabled style={[styles.socialButton, styles.socialDisabled]}>
                        <ThemedText style={styles.socialText}>Continue with Google</ThemedText>
                      </Pressable>
                      <Pressable disabled style={[styles.socialButton, styles.socialDisabled]}>
                        <ThemedText style={styles.socialText}>Continue with Apple</ThemedText>
                      </Pressable>

                      <ThemedView style={styles.separatorRow}>
                        <ThemedView style={styles.separatorLine} />
                        <ThemedText style={styles.separatorText}>or</ThemedText>
                        <ThemedView style={styles.separatorLine} />
                      </ThemedView>

                      <TextInput
                        value={loginEmail}
                        onChangeText={setLoginEmail}
                        placeholder="Email Address"
                        autoCapitalize="none"
                        keyboardType="email-address"
                        style={styles.input}
                      />
                      <TextInput
                        value={loginPassword}
                        onChangeText={setLoginPassword}
                        placeholder="Password"
                        secureTextEntry
                        style={styles.input}
                      />

                      <Pressable
                        style={[styles.primaryButton, busy && styles.primaryButtonDisabled]}
                        onPress={() => void onLogin()}
                        disabled={busy}>
                        {busy ? (
                          <ActivityIndicator color="#ffffff" />
                        ) : (
                          <ThemedText style={styles.primaryButtonText}>Log in</ThemedText>
                        )}
                      </Pressable>

                      <Pressable onPress={openSignupModal}>
                        <ThemedText style={styles.switchLink}>Create an account</ThemedText>
                      </Pressable>
                    </>
                  )}

                {authStage === 'signup' && (
                  <>
                    <ThemedText style={styles.authTitle}>Create an account</ThemedText>
                    <Pressable
                      onPress={() => {
                        setLoginEmail(signupEmail.trim());
                        setLoginPassword('');
                        setErrorMessage(null);
                        setAuthStage('login');
                      }}>
                      <ThemedText style={styles.switchLink}>Already have an account? Sign in</ThemedText>
                    </Pressable>

                    <TextInput
                      value={signupFirstName}
                      onChangeText={setSignupFirstName}
                      placeholder="First Name"
                      style={styles.input}
                    />
                    <TextInput
                      value={signupLastName}
                      onChangeText={setSignupLastName}
                      placeholder="Last Name"
                      style={styles.input}
                    />
                    <TextInput
                      value={signupEmail}
                      onChangeText={setSignupEmail}
                      placeholder="Email Address"
                      autoCapitalize="none"
                      keyboardType="email-address"
                      style={styles.input}
                    />
                    <TextInput
                      value={signupPassword}
                      onChangeText={setSignupPassword}
                      placeholder="Password"
                      secureTextEntry
                      style={styles.input}
                    />

                    <ThemedView style={styles.passwordHintBox}>
                      <ThemedText style={styles.passwordHintText}>
                        Password must be at least 6 characters.
                      </ThemedText>
                    </ThemedView>

                    <ThemedText style={styles.legalText}>
                      By signing up, you agree to Terms of Service and Privacy Policy.
                    </ThemedText>

                    <Pressable
                      style={[styles.primaryButton, busy && styles.primaryButtonDisabled]}
                      onPress={() => void onCreateAccount()}
                      disabled={busy}>
                      {busy ? (
                        <ActivityIndicator color="#ffffff" />
                      ) : (
                        <ThemedText style={styles.primaryButtonText}>Sign up</ThemedText>
                      )}
                    </Pressable>
                  </>
                )}

                {errorMessage && <ThemedText style={styles.errorText}>{errorMessage}</ThemedText>}
              </ThemedView>
            </ScrollView>
            </KeyboardAvoidingView>
          </ThemedView>
        </Modal>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f2ef',
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
  },
  loadingState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    color: '#666a70',
    fontSize: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.four,
  },
  brand: {
    fontSize: 24,
    fontWeight: '900',
    color: '#0e8f3b',
  },
  signInButton: {
    borderWidth: 1,
    borderColor: '#1f6a4255',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#ffffff',
  },
  signInButtonText: {
    color: '#1f6a42',
    fontWeight: '700',
  },
  userPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#1f6a4233',
    backgroundColor: '#ffffff',
  },
  userPillText: {
    color: '#1f6a42',
    fontWeight: '700',
  },
  userPillAction: {
    color: '#333333',
    fontWeight: '600',
    fontSize: 12,
  },
  heroContainer: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingBottom: 24,
  },
  badge: {
    color: '#1f6a42',
    backgroundColor: '#c8f087',
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    fontWeight: '700',
    marginBottom: 12,
  },
  heroTitle: {
    textAlign: 'center',
    fontSize: 48,
    lineHeight: 52,
    fontWeight: '900',
    color: '#191b1f',
    marginTop: 6,
  },
  heroSubtitle: {
    marginTop: 20,
    color: '#6f7880',
    fontSize: 18,
    textAlign: 'center',
    lineHeight: 26,
  },
  secondaryCtaButton: {
    marginTop: 24,
    borderWidth: 1,
    borderColor: '#b9bfc4',
    borderRadius: 999,
    paddingVertical: 14,
    width: '92%',
    backgroundColor: '#ffffff',
    alignItems: 'center',
  },
  secondaryCtaButtonText: {
    color: '#1d1f22',
    fontWeight: '800',
    fontSize: 20,
  },
  separatorRowLanding: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 24,
    width: '92%',
  },
  separatorLineLanding: {
    flex: 1,
    height: 1,
    backgroundColor: '#d8ddd6',
  },
  createLink: {
    marginTop: 24,
    fontSize: 20,
    color: '#5d646b',
    textDecorationLine: 'underline',
    textAlign: 'center',
  },
  landingSpacer: {
    flex: 1,
    minHeight: 24,
  },
  legalTextLanding: {
    marginTop: 12,
    color: '#6f7880',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    width: '88%',
  },
  authPanelWrap: {
    justifyContent: 'flex-end',
    width: '100%',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.34)',
    justifyContent: 'flex-end',
  },
  modalBackdropTouch: {
    flex: 1,
  },
  authPanelScrollView: {
    width: '100%',
  },
  authPanelScroll: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    paddingBottom: 20,
    paddingTop: 10,
  },
  authPanel: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 20,
    paddingTop: 14,
    gap: 9,
    minHeight: 430,
  },
  closeButton: {
    alignSelf: 'flex-end',
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    color: '#202327',
    fontSize: 34,
    lineHeight: 34,
    fontWeight: '400',
  },
  authTitle: {
    fontSize: 38,
    lineHeight: 42,
    fontWeight: '800',
    color: '#181b1f',
    textAlign: 'center',
  },
  authSubtitle: {
    color: '#555e66',
    marginBottom: 6,
    textAlign: 'center',
    fontSize: 16,
    lineHeight: 24,
  },
  socialButton: {
    borderWidth: 1,
    borderColor: '#d8ddd6',
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  socialDisabled: {
    opacity: 0.6,
  },
  socialText: {
    color: '#5a636b',
    fontWeight: '700',
    fontSize: 17,
  },
  separatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
    marginBottom: 2,
  },
  separatorLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#d8ddd6',
  },
  separatorText: {
    color: '#6f7880',
    fontWeight: '600',
    fontSize: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d8ddd6',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#ffffff',
  },
  passwordHintBox: {
    borderRadius: 10,
    backgroundColor: '#ebf2fb',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  passwordHintText: {
    color: '#4d5965',
    fontSize: 13,
  },
  primaryButton: {
    backgroundColor: '#1f6a42',
    borderRadius: 999,
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 4,
  },
  primaryButtonDisabled: {
    opacity: 0.65,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 18,
  },
  legalText: {
    color: '#6f7880',
    fontSize: 12,
    lineHeight: 18,
  },
  switchLink: {
    color: '#1f6a42',
    fontSize: 13,
    fontWeight: '700',
    textDecorationLine: 'underline',
    marginTop: 4,
  },
  errorText: {
    color: '#ba1a1a',
    fontWeight: '600',
    marginTop: 2,
  },
});
