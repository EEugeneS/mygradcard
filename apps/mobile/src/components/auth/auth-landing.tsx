import { Pressable, StyleSheet, View } from 'react-native';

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
      <View style={styles.bgOrbTop} />
      <View style={styles.bgOrbBottom} />

      <ThemedView style={styles.heroCard}>
        <ThemedText style={styles.badge}>fundraising</ThemedText>
        <ThemedText style={styles.heroTitle}>Create Your Account</ThemedText>

        {!userPresent && (
          <>
            <ThemedText style={styles.heroSubtitle}>
              Join us and create your first announcement campaign.
            </ThemedText>

            <Pressable style={styles.primaryCtaButton} onPress={onOpenSignupModal}>
              <ThemedText style={styles.primaryCtaButtonText}>Create Account</ThemedText>
            </Pressable>

            <ThemedView style={styles.separatorRowLanding}>
              <ThemedView style={styles.separatorLineLanding} />
              <ThemedText style={styles.separatorText}>or</ThemedText>
              <ThemedView style={styles.separatorLineLanding} />
            </ThemedView>

            <Pressable style={styles.secondaryCtaButton} onPress={onOpenLoginModal}>
              <ThemedText style={styles.secondaryCtaButtonText}>Already have an account? Log in</ThemedText>
            </Pressable>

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
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  heroContainer: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingBottom: 24,
    backgroundColor: '#f5f7ff',
  },
  bgOrbTop: {
    position: 'absolute',
    top: 40,
    right: -40,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(99, 102, 241, 0.13)',
  },
  bgOrbBottom: {
    position: 'absolute',
    bottom: -30,
    left: -30,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(79, 70, 229, 0.08)',
  },
  heroCard: {
    width: '100%',
    maxWidth: 520,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 24,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#111827',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  badge: {
    color: '#4338ca',
    backgroundColor: '#eef2ff',
    overflow: 'hidden',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    fontWeight: '800',
    marginBottom: 14,
    alignSelf: 'center',
    textTransform: 'lowercase',
    letterSpacing: 0.2,
  },
  heroTitle: {
    textAlign: 'center',
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '800',
    color: '#111827',
    marginTop: 2,
  },
  heroSubtitle: {
    marginTop: 12,
    color: '#4b5563',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
  primaryCtaButton: {
    marginTop: 20,
    borderRadius: 12,
    paddingVertical: 13,
    backgroundColor: '#4f46e5',
    alignItems: 'center',
  },
  primaryCtaButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 16,
  },
  secondaryCtaButton: {
    marginTop: 2,
    borderWidth: 1,
    borderColor: '#4f46e5',
    borderRadius: 12,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    alignItems: 'center',
  },
  secondaryCtaButtonText: {
    color: '#4f46e5',
    fontWeight: '700',
    fontSize: 16,
  },
  separatorRowLanding: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 14,
  },
  separatorLineLanding: {
    flex: 1,
    height: 1,
    backgroundColor: '#d8ddd6',
  },
  separatorText: {
    color: '#9ca3af',
    fontWeight: '600',
    fontSize: 12,
  },
  legalTextLanding: {
    marginTop: 18,
    color: '#6b7280',
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    width: '94%',
  },
});
