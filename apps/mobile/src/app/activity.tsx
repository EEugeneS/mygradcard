import { Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';

export default function ActivityScreen() {
  const { user } = useAuth();
  const router = useRouter();

  if (!user) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <ThemedView style={styles.centerBox}>
            <ThemedText style={styles.title}>Activity</ThemedText>
            <ThemedText style={styles.subtitle}>
              Sign in from the Fundraising tab to view earnings and payment activity.
            </ThemedText>
            <Pressable style={styles.primaryButton} onPress={() => router.push('/')}>
              <ThemedText style={styles.primaryButtonText}>Go to Sign in</ThemedText>
            </Pressable>
          </ThemedView>
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedText style={styles.title}>Activity</ThemedText>
        <ThemedText style={styles.subtitle}>Incoming donations and payout summary will appear here.</ThemedText>

        <ThemedView style={styles.card}>
          <ThemedText style={styles.cardTitle}>Today</ThemedText>
          <ThemedText style={styles.metric}>$0.00</ThemedText>
          <ThemedText style={styles.hint}>No payments received yet.</ThemedText>
        </ThemedView>

        <ThemedView style={styles.card}>
          <ThemedText style={styles.cardTitle}>Recent activity</ThemedText>
          <ThemedText style={styles.hint}>Payment timeline will be shown after Stripe webhook integration.</ThemedText>
        </ThemedView>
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
    gap: Spacing.three,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  title: {
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '800',
    color: '#191b1f',
  },
  subtitle: {
    color: '#666d75',
    fontSize: 16,
    lineHeight: 24,
    width: '100%',
    flexShrink: 1,
    textAlign: 'left',
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#d8ddd6',
    backgroundColor: '#ffffff',
    padding: Spacing.three,
    gap: Spacing.two,
  },
  cardTitle: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '700',
    color: '#202329',
    width: '100%',
    flexShrink: 1,
  },
  metric: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
    color: '#1f6a42',
    width: '100%',
    flexShrink: 1,
  },
  hint: {
    color: '#69717a',
    fontSize: 14,
    lineHeight: 20,
    width: '100%',
    flexShrink: 1,
  },
  primaryButton: {
    borderRadius: 999,
    backgroundColor: '#1f6a42',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },
});