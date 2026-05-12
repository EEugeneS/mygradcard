import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { getPaymentsByOwnerId } from '@/services/payment';
import { createUserProfile, getUserProfile } from '@/services/user';
import type { PaymentRecord } from '@/types/payment';
import type { UserProfile } from '@/types/user';

const DONATIONS_PAGE_SIZE = 12;

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

function parseDate(value: string | undefined): number {
  if (!value) {
    return 0;
  }

  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : 0;
}

function formatDonationDateTime(value: string): string {
  const ms = parseDate(value);
  if (!ms) {
    return 'Unknown time';
  }

  const date = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(ms));
  const time = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(ms));

  return `${date} at ${time}`;
}

export default function ActivityScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [visibleDonationsCount, setVisibleDonationsCount] = useState(DONATIONS_PAGE_SIZE);

  const loadActivityData = async () => {
    if (!user) {
      setPayments([]);
      setUserProfile(null);
      return;
    }

    try {
      setLoading(true);
      setErrorMessage(null);

      const [paymentRecords, profile] = await Promise.all([
        getPaymentsByOwnerId(user.uid),
        getUserProfile(user.uid),
      ]);

      let resolvedProfile = profile;

      if (!resolvedProfile && user.email) {
        resolvedProfile = await createUserProfile({
          uid: user.uid,
          email: user.email,
          acceptedTerms: false,
        });
      }

      setPayments(paymentRecords);
      setUserProfile(resolvedProfile);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to load activity metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadActivityData();
  }, [user]);

  const successfulPayments = useMemo(
    () => payments.filter((payment) => payment.status === 'succeeded').sort((a, b) => parseDate(b.createdAt) - parseDate(a.createdAt)),
    [payments]
  );

  const totalRaised = useMemo(
    () => successfulPayments.reduce((sum, payment) => sum + payment.amount, 0),
    [successfulPayments]
  );

  const successfulPaymentCount = successfulPayments.length;

  useEffect(() => {
    setVisibleDonationsCount(DONATIONS_PAGE_SIZE);
  }, [successfulPayments.length]);

  const recentDonations = useMemo(
    () => successfulPayments.slice(0, visibleDonationsCount),
    [successfulPayments, visibleDonationsCount]
  );

  const hasMoreDonations = recentDonations.length < successfulPayments.length;

  const onLoadMoreDonations = () => {
    setVisibleDonationsCount((prev) => Math.min(prev + DONATIONS_PAGE_SIZE, successfulPayments.length));
  };

  if (!user) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <ThemedView style={styles.centerBox}>
            <ThemedText style={styles.title}>Activity</ThemedText>
            <ThemedText style={styles.subtitle}>
              Sign in from the Campaign tab to view donations and payouts.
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
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.headerRow}>
            <ThemedText style={styles.title}>Activity</ThemedText>
            {loading ? <ActivityIndicator size="small" color="#4f46e5" /> : null}
          </View>
          <ThemedText style={styles.subtitle}>Track your donations and manage payouts</ThemedText>

          {errorMessage ? <ThemedText style={styles.errorText}>{errorMessage}</ThemedText> : null}

          <View style={styles.statsRow}>
            <ThemedView style={[styles.metricCard, styles.metricCardGreen]}>
              <MaterialCommunityIcons name="currency-usd" size={30} color="#ccffde" />
              <ThemedText style={styles.metricValue}>{formatUsd(totalRaised)}</ThemedText>
              <ThemedText style={styles.metricLabel}>Total Raised</ThemedText>
            </ThemedView>
            <ThemedView style={[styles.metricCard, styles.metricCardPurple]}>
              <MaterialCommunityIcons name="trending-up" size={24} color="#dcd9ff" />
              <ThemedText style={styles.metricValue}>{successfulPaymentCount}</ThemedText>
              <ThemedText style={styles.metricLabel}>Donors</ThemedText>
            </ThemedView>
          </View>

          <ThemedView style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionTitleRow}>
                <MaterialCommunityIcons name="credit-card-outline" size={17} color="#5a4fff" />
                <ThemedText style={styles.sectionTitle}>Payout Details</ThemedText>
              </View>
              <ThemedText style={styles.editLink}>Edit</ThemedText>
            </View>

            <ThemedText style={styles.payoutHelpText}>
              Add the account where you want to receive payouts later.
            </ThemedText>

            <View style={styles.payoutInfoBox}>
              <ThemedText style={styles.payoutInfoText}>
                No payout method configured yet
              </ThemedText>
            </View>
          </ThemedView>

          <ThemedView style={styles.sectionCard}>
            <View style={styles.sectionTitleRow}>
              <MaterialCommunityIcons name="calendar-month-outline" size={17} color="#5a4fff" />
              <ThemedText style={styles.sectionTitle}>Recent Donations</ThemedText>
            </View>

            {recentDonations.length === 0 ? (
              <ThemedText style={styles.emptyStateText}>No successful donations yet.</ThemedText>
            ) : (
              <View style={styles.donationsList}>
                {recentDonations.map((payment) => (
                  <View key={payment.id} style={styles.donationRow}>
                    <View style={styles.donationLeft}>
                      <ThemedText style={styles.donationName} numberOfLines={1}>
                        {payment.donorName?.trim() || 'Anonymous'}
                      </ThemedText>
                      <ThemedText style={styles.donationTime}>{formatDonationDateTime(payment.createdAt)}</ThemedText>
                    </View>
                    <ThemedText style={styles.donationAmount}>{formatUsd(payment.amount)}</ThemedText>
                  </View>
                ))}

                {hasMoreDonations ? (
                  <Pressable style={styles.loadMoreButton} onPress={onLoadMoreDonations}>
                    <ThemedText style={styles.loadMoreButtonText}>Load more</ThemedText>
                  </Pressable>
                ) : null}
              </View>
            )}
          </ThemedView>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#efedf7',
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
  },
  content: {
    gap: Spacing.three,
    paddingBottom: 120,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  title: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    color: '#111827',
  },
  subtitle: {
    color: '#4b5563',
    fontSize: 15,
    lineHeight: 20,
    width: '100%',
    flexShrink: 1,
    textAlign: 'left',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.one,
  },
  errorText: {
    color: '#ba1a1a',
    fontSize: 14,
    lineHeight: 18,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  metricCard: {
    flex: 1,
    borderRadius: 14,
    minHeight: 108,
    paddingHorizontal: 14,
    paddingVertical: 12,
    justifyContent: 'space-between',
  },
  metricCardGreen: {
    backgroundColor: '#06b646',
  },
  metricCardPurple: {
    backgroundColor: '#5f55f5',
  },
  metricValue: {
    color: '#ffffff',
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '800',
  },
  metricLabel: {
    color: '#eef2ff',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
  sectionCard: {
    borderRadius: 14,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12,
    shadowColor: '#111827',
    shadowOpacity: 0.07,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    color: '#111827',
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
  },
  payoutHelpText: {
    color: '#4b5563',
    fontSize: 14,
    lineHeight: 19,
  },
  editLink: {
    color: '#5a4fff',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '600',
  },
  payoutInfoBox: {
    borderRadius: 10,
    backgroundColor: '#edf0f8',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  payoutInfoText: {
    color: '#4b5563',
    fontSize: 15,
    lineHeight: 20,
  },
  donationsList: {
    gap: 8,
  },
  donationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  donationLeft: {
    flex: 1,
    paddingRight: 10,
    gap: 2,
  },
  donationName: {
    color: '#1f2937',
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  donationTime: {
    color: '#6b7280',
    fontSize: 14,
    lineHeight: 18,
  },
  donationAmount: {
    color: '#08a53e',
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
  },
  emptyStateText: {
    color: '#6b7280',
    fontSize: 15,
    lineHeight: 20,
  },
  loadMoreButton: {
    marginTop: 2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#d3d7e2',
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  loadMoreButtonText: {
    color: '#4f46e5',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  primaryButton: {
    borderRadius: 999,
    backgroundColor: '#1f6a42',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 8,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
