import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

export type AuthStage = 'signup' | 'login' | null;

type Props = {
  stage: AuthStage;
  busy: boolean;
  errorMessage: string | null;
  modalScrollKey: string;
  authPanelMaxHeight: number;
  loginEmail: string;
  loginPassword: string;
  signupFirstName: string;
  signupLastName: string;
  signupEmail: string;
  signupPassword: string;
  onClose: () => void;
  onOpenSignup: () => void;
  onSwitchToLoginFromSignup: () => void;
  onLogin: () => void;
  onCreateAccount: () => void;
  setLoginEmail: (value: string) => void;
  setLoginPassword: (value: string) => void;
  setSignupFirstName: (value: string) => void;
  setSignupLastName: (value: string) => void;
  setSignupEmail: (value: string) => void;
  setSignupPassword: (value: string) => void;
};

export function AuthModal({
  stage,
  busy,
  errorMessage,
  modalScrollKey,
  authPanelMaxHeight,
  loginEmail,
  loginPassword,
  signupFirstName,
  signupLastName,
  signupEmail,
  signupPassword,
  onClose,
  onOpenSignup,
  onSwitchToLoginFromSignup,
  onLogin,
  onCreateAccount,
  setLoginEmail,
  setLoginPassword,
  setSignupFirstName,
  setSignupLastName,
  setSignupEmail,
  setSignupPassword,
}: Props) {
  return (
    <Modal visible={stage !== null} transparent animationType="slide" onRequestClose={onClose}>
      <ThemedView style={styles.modalBackdrop}>
        <Pressable style={styles.modalBackdropTouch} onPress={onClose} />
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
              <Pressable style={styles.closeButton} onPress={onClose}>
                <ThemedText style={styles.closeButtonText}>×</ThemedText>
              </Pressable>

              {stage === 'login' && (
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
                    onPress={onLogin}
                    disabled={busy}>
                    {busy ? (
                      <ActivityIndicator color="#ffffff" />
                    ) : (
                      <ThemedText style={styles.primaryButtonText}>Log in</ThemedText>
                    )}
                  </Pressable>

                  <Pressable onPress={onOpenSignup}>
                    <ThemedText style={styles.switchLink}>Create an account</ThemedText>
                  </Pressable>
                </>
              )}

              {stage === 'signup' && (
                <>
                  <ThemedText style={styles.authTitle}>Create an account</ThemedText>
                  <Pressable onPress={onSwitchToLoginFromSignup}>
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
                    onPress={onCreateAccount}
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
  );
}

const styles = StyleSheet.create({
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
