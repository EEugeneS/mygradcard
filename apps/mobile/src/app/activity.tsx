import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { getMyCards } from '@/services/card';
import { getPaymentsByCardIds } from '@/services/payment';
import type { Card, CardStatus } from '@/types/card';
import type { PaymentRecord } from '@/types/payment';

type ActivityStatusFilter = 'all' | 'active' | 'paused' | 'archived';

type CardMetrics = {
  successfulPaymentCount: number;
  gross: number;
  fees: number;
  net: number;
};

const VARIABLE_FEE_RATE = 0.029;
const FIXED_FEE = 0.3;

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

function estimatePaymentFee(amount: number): number {
  return Math.max(0, amount * VARIABLE_FEE_RATE + FIXED_FEE);
}

function getCardTitle(card: Card): string {
  const title = card.title.trim();
  return title || 'Untitled campaign';
}

function parseDate(value: string | undefined): number {
  if (!value) {
    return 0;
  }

  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : 0;
}

function formatDateTime(value: string): string {
  const ms = parseDate(value);
  if (!ms) {
    return 'Unknown time';
  }

  return new Date(ms).toLocaleString();
}

function getStatusLabel(status: CardStatus): string {
  if (status === 'active') return 'Active';
  if (status === 'paused') return 'Paused';
  if (status === 'archived') return 'Archived';
  return 'Draft';
}

export default function ActivityScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<ActivityStatusFilter>('all');
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);

  const loadActivityData = async () => {
    if (!user) {
      setCards([]);
      setPayments([]);
      setSelectedCardId(null);
      return;
    }

    try {
      setLoading(true);
      setErrorMessage(null);

      const myCards = await getMyCards(user.uid);
      const analyzableCards = myCards.filter((card) => card.status !== 'draft');
      setCards(analyzableCards);

      const cardIds = analyzableCards.map((card) => card.id);
      const paymentRecords = await getPaymentsByCardIds(cardIds);
      setPayments(paymentRecords);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to load activity metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadActivityData();
  }, [user]);

  const cardMetricsById = useMemo(() => {
    return payments.reduce<Record<string, CardMetrics>>((acc, payment) => {
      if (payment.status !== 'succeeded') {
        return acc;
      }

      const current = acc[payment.cardId] ?? {
        successfulPaymentCount: 0,
        gross: 0,
        fees: 0,
        net: 0,
      };

      const fee = estimatePaymentFee(payment.amount);
      current.successfulPaymentCount += 1;
      current.gross += payment.amount;
      current.fees += fee;
      current.net += payment.amount - fee;
      acc[payment.cardId] = current;

      return acc;
    }, {});
  }, [payments]);

  const filteredCards = useMemo(() => {
    if (statusFilter === 'all') {
      return cards;
    }

    return cards.filter((card) => card.status === statusFilter);
  }, [cards, statusFilter]);

  useEffect(() => {
    if (filteredCards.length === 0) {
      setSelectedCardId(null);
      return;
    }

    const found = filteredCards.find((card) => card.id === selectedCardId);
    if (!found) {
      setSelectedCardId(filteredCards[0].id);
    }
  }, [filteredCards, selectedCardId]);

  const summary = useMemo(() => {
    return filteredCards.reduce(
      (acc, card) => {
        const metrics = cardMetricsById[card.id];
        if (!metrics) {
          return acc;
        }

        acc.successfulPaymentCount += metrics.successfulPaymentCount;
        acc.gross += metrics.gross;
        acc.fees += metrics.fees;
        acc.net += metrics.net;
        return acc;
      },
      {
        successfulPaymentCount: 0,
        gross: 0,
        fees: 0,
        net: 0,
      }
    );
  }, [cardMetricsById, filteredCards]);

  const selectedCard = useMemo(
    () => filteredCards.find((card) => card.id === selectedCardId) ?? null,
    [filteredCards, selectedCardId]
  );

  const selectedCardMetrics = useMemo(() => {
    if (!selectedCard) {
      return null;
    }

    return (
      cardMetricsById[selectedCard.id] ?? {
        successfulPaymentCount: 0,
        gross: 0,
        fees: 0,
        net: 0,
      }
    );
  }, [cardMetricsById, selectedCard]);

  const selectedCardPayments = useMemo(() => {
    if (!selectedCard) {
      return [];
    }

    return payments
      .filter((payment) => payment.cardId === selectedCard.id && payment.status === 'succeeded')
      .sort((a, b) => parseDate(b.createdAt) - parseDate(a.createdAt))
      .slice(0, 5);
  }, [payments, selectedCard]);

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
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.headerRow}>
            <View>
              <ThemedText style={styles.title}>Activity</ThemedText>
              <ThemedText style={styles.subtitle}>Revenue analytics for your campaigns.</ThemedText>
            </View>
            <Pressable style={styles.refreshButton} onPress={() => void loadActivityData()} disabled={loading}>
              {loading ? (
                <ActivityIndicator size="small" color="#1f6a42" />
              ) : (
                <ThemedText style={styles.refreshButtonText}>Refresh</ThemedText>
              )}
            </Pressable>
          </View>

          {errorMessage ? <ThemedText style={styles.errorText}>{errorMessage}</ThemedText> : null}

          <View style={styles.statsGrid}>
            <ThemedView style={styles.statCard}>
              <ThemedText style={styles.statLabel}>Successful payments</ThemedText>
              <ThemedText style={styles.statValue}>{summary.successfulPaymentCount}</ThemedText>
            </ThemedView>
            <ThemedView style={styles.statCard}>
              <ThemedText style={styles.statLabel}>Gross</ThemedText>
              <ThemedText style={styles.statValue}>{formatUsd(summary.gross)}</ThemedText>
            </ThemedView>
            <ThemedView style={styles.statCard}>
              <ThemedText style={styles.statLabel}>Fees (estimated)</ThemedText>
              <ThemedText style={styles.statValue}>{formatUsd(summary.fees)}</ThemedText>
            </ThemedView>
            <ThemedView style={styles.statCard}>
              <ThemedText style={styles.statLabel}>Net</ThemedText>
              <ThemedText style={styles.statValue}>{formatUsd(summary.net)}</ThemedText>
            </ThemedView>
          </View>

          <ThemedText style={styles.sectionLabel}>Status filter</ThemedText>
          <View style={styles.filterRow}>
            {(['all', 'active', 'paused', 'archived'] as ActivityStatusFilter[]).map((status) => {
              const selected = statusFilter === status;
              return (
                <Pressable
                  key={status}
                  style={[styles.filterChip, selected ? styles.filterChipSelected : null]}
                  onPress={() => setStatusFilter(status)}>
                  <ThemedText style={[styles.filterChipText, selected ? styles.filterChipTextSelected : null]}>
                    {status === 'all' ? 'All' : status[0].toUpperCase() + status.slice(1)}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>

          <ThemedText style={styles.sectionLabel}>Campaign cards</ThemedText>
          {filteredCards.length === 0 ? (
            <ThemedView style={styles.emptyStateCard}>
              <ThemedText style={styles.emptyStateText}>
                No cards found for this filter. Publish or restore a card from Fundraising first.
              </ThemedText>
            </ThemedView>
          ) : (
            <View style={styles.cardList}>
              {filteredCards.map((card) => {
                const metrics =
                  cardMetricsById[card.id] ??
                  ({
                    successfulPaymentCount: 0,
                    gross: 0,
                    fees: 0,
                    net: 0,
                  } as CardMetrics);
                const selected = selectedCardId === card.id;

                return (
                  <Pressable
                    key={card.id}
                    style={[styles.campaignCard, selected ? styles.campaignCardSelected : null]}
                    onPress={() => setSelectedCardId(card.id)}>
                    <View style={styles.campaignHeaderRow}>
                      <ThemedText style={styles.campaignTitle} numberOfLines={2}>
                        {getCardTitle(card)}
                      </ThemedText>
                      <ThemedText style={styles.statusPill}>{getStatusLabel(card.status)}</ThemedText>
                    </View>
                    <ThemedText style={styles.campaignMeta}>
                      Payments: {metrics.successfulPaymentCount} | Net: {formatUsd(metrics.net)}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          )}

          <ThemedText style={styles.sectionLabel}>Card details</ThemedText>
          {selectedCard && selectedCardMetrics ? (
            <ThemedView style={styles.detailCard}>
              <ThemedText style={styles.detailTitle}>{getCardTitle(selectedCard)}</ThemedText>
              <ThemedText style={styles.detailSubTitle}>Successful payments: {selectedCardMetrics.successfulPaymentCount}</ThemedText>
              <ThemedText style={styles.detailSubTitle}>Gross: {formatUsd(selectedCardMetrics.gross)}</ThemedText>
              <ThemedText style={styles.detailSubTitle}>Fees (estimated): {formatUsd(selectedCardMetrics.fees)}</ThemedText>
              <ThemedText style={styles.detailSubTitle}>Net: {formatUsd(selectedCardMetrics.net)}</ThemedText>
              <ThemedText style={styles.detailSubTitle}>Shares tracked: {selectedCard.shareCount}</ThemedText>

              <ThemedText style={styles.recentHeader}>Recent successful payments</ThemedText>
              {selectedCardPayments.length === 0 ? (
                <ThemedText style={styles.hint}>No successful payments yet.</ThemedText>
              ) : (
                selectedCardPayments.map((payment) => (
                  <View key={payment.id} style={styles.transactionRow}>
                    <View style={styles.transactionLeft}>
                      <ThemedText style={styles.transactionDonor} numberOfLines={1}>
                        {payment.donorName || 'Anonymous donor'}
                      </ThemedText>
                      <ThemedText style={styles.transactionTime}>{formatDateTime(payment.createdAt)}</ThemedText>
                    </View>
                    <ThemedText style={styles.transactionAmount}>{formatUsd(payment.amount)}</ThemedText>
                  </View>
                ))
              )}

              <Pressable style={styles.primaryButton} onPress={() => router.push('/')}>
                <ThemedText style={styles.primaryButtonText}>Share more links from Fundraising</ThemedText>
              </Pressable>
            </ThemedView>
          ) : (
            <ThemedView style={styles.emptyStateCard}>
              <ThemedText style={styles.emptyStateText}>Select a campaign card to view detailed metrics.</ThemedText>
            </ThemedView>
          )}
        </ScrollView>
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
  content: {
    gap: Spacing.three,
    paddingBottom: 40,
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.two,
  },
  refreshButton: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#c4ccc5',
    backgroundColor: '#ffffff',
    paddingHorizontal: 14,
    paddingVertical: 8,
    minWidth: 84,
    alignItems: 'center',
  },
  refreshButtonText: {
    color: '#1f6a42',
    fontWeight: '700',
    fontSize: 13,
  },
  errorText: {
    color: '#b3261e',
    fontSize: 13,
    lineHeight: 18,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  statCard: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#d8ddd6',
    backgroundColor: '#ffffff',
    padding: Spacing.three,
    gap: 6,
    width: '48%',
  },
  statLabel: {
    fontSize: 12,
    lineHeight: 16,
    textTransform: 'uppercase',
    color: '#667069',
    fontWeight: '700',
  },
  statValue: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '900',
    color: '#1d2320',
  },
  sectionLabel: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '800',
    color: '#1e2528',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  filterChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#c4cbc6',
    backgroundColor: '#ffffff',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  filterChipSelected: {
    borderColor: '#1f6a42',
    backgroundColor: '#edf7ef',
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#5a6361',
  },
  filterChipTextSelected: {
    color: '#1f6a42',
  },
  cardList: {
    gap: Spacing.two,
  },
  campaignCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#d6dbd6',
    backgroundColor: '#ffffff',
    padding: 12,
    gap: 8,
  },
  campaignCardSelected: {
    borderColor: '#1f6a42',
    backgroundColor: '#f3faf5',
  },
  campaignHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  campaignTitle: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '800',
    color: '#20242a',
  },
  statusPill: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '800',
    color: '#37584a',
    borderRadius: 999,
    backgroundColor: '#e6f2eb',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  campaignMeta: {
    color: '#5f6872',
    fontSize: 13,
    lineHeight: 18,
  },
  detailCard: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#d8ddd6',
    backgroundColor: '#ffffff',
    padding: Spacing.three,
    gap: 8,
  },
  detailTitle: {
    fontSize: 18,
    lineHeight: 25,
    fontWeight: '800',
    color: '#1a1f24',
  },
  detailSubTitle: {
    color: '#4f5862',
    fontSize: 14,
    lineHeight: 20,
  },
  recentHeader: {
    marginTop: 4,
    width: '100%',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
    color: '#26303a',
  },
  hint: {
    color: '#69717a',
    fontSize: 14,
    lineHeight: 20,
    width: '100%',
    flexShrink: 1,
  },
  transactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#edf1ed',
    paddingTop: 8,
  },
  transactionLeft: {
    flex: 1,
    paddingRight: 10,
    gap: 2,
  },
  transactionDonor: {
    color: '#1f252b',
    fontSize: 14,
    fontWeight: '700',
  },
  transactionTime: {
    color: '#7a838d',
    fontSize: 12,
  },
  transactionAmount: {
    color: '#1f6a42',
    fontSize: 14,
    fontWeight: '800',
  },
  emptyStateCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#d8ddd6',
    backgroundColor: '#ffffff',
    padding: Spacing.three,
  },
  emptyStateText: {
    color: '#69717a',
    fontSize: 14,
    lineHeight: 20,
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
});