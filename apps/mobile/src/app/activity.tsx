import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { InviteFriendsButton } from '@/components/invite-friends-button';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { getPaymentsByOwnerId } from '@/services/payment';
import { getStripePayoutStatus, startStripePayoutOnboarding } from '@/services/payout';
import { createUserProfile, getUserProfile } from '@/services/user';
import type { PayoutStatusResponse } from '@/services/payout';
import type { PaymentRecord } from '@/types/payment';
import type { UserProfile } from '@/types/user';

const DONATIONS_PAGE_SIZE = 12;

function mergePayoutStatus(profile: UserProfile, status: PayoutStatusResponse): UserProfile {
  return {
    ...profile,
    stripeAccountId: status.stripeAccountId || profile.stripeAccountId || '',
    stripeChargesEnabled: status.chargesEnabled,
    stripePayoutsEnabled: status.payoutsEnabled,
    stripeDetailsSubmitted: status.detailsSubmitted,
    stripeRequirementsCurrentlyDue: status.requirementsCurrentlyDue,
    stripeRequirementsEventuallyDue: status.requirementsEventuallyDue,
    stripeAccountUpdatedAt: status.updatedAt || profile.stripeAccountUpdatedAt,
  };
}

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
  const [payoutBusy, setPayoutBusy] = useState(false);

  const applyPayoutStatus = (status: PayoutStatusResponse) => {
    setUserProfile((prev) => (prev ? mergePayoutStatus(prev, status) : prev));
  };

  const refreshPayoutStatus = async (options: { quiet?: boolean } = {}) => {
    if (!user) {
      return;
    }

    try {
      if (!options.quiet) {
        setPayoutBusy(true);
      }
      const idToken = await user.getIdToken();
      const status = await getStripePayoutStatus(idToken);
      applyPayoutStatus(status);
    } catch (error) {
      if (!options.quiet) {
        setErrorMessage(error instanceof Error ? error.message : 'Failed to refresh payout status.');
      }
    } finally {
      if (!options.quiet) {
        setPayoutBusy(false);
      }
    }
  };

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

      if (resolvedProfile?.stripeAccountId) {
        try {
          const idToken = await user.getIdToken();
          const payoutStatus = await getStripePayoutStatus(idToken);
          resolvedProfile = mergePayoutStatus(resolvedProfile, payoutStatus);
        } catch {
          // Keep the locally stored payout state if Stripe status refresh fails.
        }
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

  const onStartPayoutSetup = async () => {
    if (!user) {
      return;
    }

    try {
      setPayoutBusy(true);
      setErrorMessage(null);
      const idToken = await user.getIdToken();
      const returnUrl =
        Platform.OS === 'web' && typeof window !== 'undefined'
          ? window.location.href
          : Linking.createURL('/activity');
      const { url } = await startStripePayoutOnboarding({
        idToken,
        returnUrl,
        refreshUrl: returnUrl,
      });

      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.location.assign(url);
        return;
      }

      await WebBrowser.openBrowserAsync(url);
      await refreshPayoutStatus({ quiet: true });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to start Stripe payout setup.');
    } finally {
      setPayoutBusy(false);
    }
  };

  const payoutEnabled = !!userProfile?.stripePayoutsEnabled && !!userProfile?.stripeDetailsSubmitted;
  const payoutStarted = !!userProfile?.stripeAccountId;
  const payoutNeedsInfo = payoutStarted && !payoutEnabled;
  const payoutRequirementCount = userProfile?.stripeRequirementsCurrentlyDue?.length ?? 0;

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
            <View style={styles.headerActions}>
              <InviteFriendsButton uid={user.uid} />
              {loading ? <ActivityIndicator size="small" color="#4f46e5" /> : null}
            </View>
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
              {payoutStarted ? (
                <Pressable onPress={() => void refreshPayoutStatus()} disabled={payoutBusy}>
                  <ThemedText style={styles.editLink}>Refresh</ThemedText>
                </Pressable>
              ) : null}
            </View>

            <ThemedText style={styles.payoutHelpText}>
              Stripe securely collects your bank, tax, and identity details. We never store bank information.
            </ThemedText>

            <View
              style={[
                styles.payoutInfoBox,
                payoutEnabled ? styles.payoutInfoBoxEnabled : payoutNeedsInfo ? styles.payoutInfoBoxPending : null,
              ]}
            >
              <ThemedText style={styles.payoutInfoText}>
                {payoutEnabled
                  ? 'Payouts enabled'
                  : payoutNeedsInfo
                    ? payoutRequirementCount > 0
                      ? `Stripe needs ${payoutRequirementCount} more item${payoutRequirementCount === 1 ? '' : 's'}`
                      : 'Stripe setup in progress'
                    : 'No payout method configured yet'}
              </ThemedText>
            </View>

            {!payoutEnabled ? (
              <Pressable
                style={[styles.payoutButton, payoutBusy && styles.payoutButtonDisabled]}
                onPress={onStartPayoutSetup}
                disabled={payoutBusy}
              >
                {payoutBusy ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <ThemedText style={styles.payoutButtonText}>
                    {payoutStarted ? 'Continue Stripe Setup' : 'Set Up Payouts with Stripe'}
                  </ThemedText>
                )}
              </Pressable>
            ) : null}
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
    gap: 12,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
  payoutInfoBoxEnabled: {
    backgroundColor: '#dcfce7',
  },
  payoutInfoBoxPending: {
    backgroundColor: '#fef3c7',
  },
  payoutInfoText: {
    color: '#4b5563',
    fontSize: 15,
    lineHeight: 20,
  },
  payoutButton: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: '#4f46e5',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  payoutButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  payoutButtonText: {
    color: '#ffffff',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '800',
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
