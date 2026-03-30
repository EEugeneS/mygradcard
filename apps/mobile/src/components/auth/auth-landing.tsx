import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

type Props = {
  userPresent: boolean;
  firstName: string;
  onOpenLoginModal: () => void;
  onOpenSignupModal: () => void;
};

export function AuthLanding({
  userPresent,
  firstName,
  onOpenLoginModal,
  onOpenSignupModal,
}: Props) {
  return (
    <ThemedView style={styles.heroContainer}>
      <ThemedText style={styles.badge}>fundraising</ThemedText>
      <ThemedText style={styles.heroTitle}>Welcome</ThemedText>

      {!userPresent && (
        <>
          <ThemedText style={styles.heroSubtitle}>Sign in to xxx or start fundraising.</ThemedText>

          <Pressable style={styles.secondaryCtaButton} onPress={onOpenLoginModal}>
            <ThemedText style={styles.secondaryCtaButtonText}>Log in</ThemedText>
          </Pressable>

          <ThemedView style={styles.separatorRowLanding}>
            <ThemedView style={styles.separatorLineLanding} />
            <ThemedText style={styles.separatorText}>or</ThemedText>
            <ThemedView style={styles.separatorLineLanding} />
          </ThemedView>

          <Pressable onPress={onOpenSignupModal}>
            <ThemedText style={styles.createLink}>Create an account</ThemedText>
          </Pressable>

          <ThemedView style={styles.landingSpacer} />

          <ThemedText style={styles.legalTextLanding}>
            By continuing to use xxx, you agree to the xxx terms and privacy policy.
          </ThemedText>
        </>
      )}

      {userPresent && (
        <ThemedText style={styles.heroSubtitle}>
          {firstName ? `Welcome back, ${firstName}.` : 'Welcome back.'}
        </ThemedText>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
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
  separatorText: {
    color: '#6f7880',
    fontWeight: '600',
    fontSize: 12,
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
});
