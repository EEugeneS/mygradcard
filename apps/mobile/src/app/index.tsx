import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthLanding } from '@/components/auth/auth-landing';
import { AuthModal, type AuthStage } from '@/components/auth/auth-modal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { loginWithEmail, signUpWithEmail } from '@/services/auth';
import { createUserProfile, getUserProfile, updateUserProfile } from '@/services/user';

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
          <AuthLanding
            userPresent={Boolean(user)}
            firstName={firstName}
            onOpenLoginModal={openLoginModal}
            onOpenSignupModal={openSignupModal}
          />
        )}

        <AuthModal
          stage={authStage}
          busy={busy}
          errorMessage={errorMessage}
          modalScrollKey={modalScrollKey}
          authPanelMaxHeight={authPanelMaxHeight}
          loginEmail={loginEmail}
          loginPassword={loginPassword}
          signupFirstName={signupFirstName}
          signupLastName={signupLastName}
          signupEmail={signupEmail}
          signupPassword={signupPassword}
          onClose={closeAuthModal}
          onOpenSignup={openSignupModal}
          onSwitchToLoginFromSignup={() => {
            setLoginEmail(signupEmail.trim());
            setLoginPassword('');
            setErrorMessage(null);
            setAuthStage('login');
          }}
          onLogin={() => void onLogin()}
          onCreateAccount={() => void onCreateAccount()}
          setLoginEmail={setLoginEmail}
          setLoginPassword={setLoginPassword}
          setSignupFirstName={setSignupFirstName}
          setSignupLastName={setSignupLastName}
          setSignupEmail={setSignupEmail}
          setSignupPassword={setSignupPassword}
        />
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
});
