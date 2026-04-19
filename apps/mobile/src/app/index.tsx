import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  Share,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthLanding } from '@/components/auth/auth-landing';
import { AuthModal, type AuthStage } from '@/components/auth/auth-modal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { loginWithEmail, signUpWithEmail } from '@/services/auth';
import {
  archiveCard,
  attachCardMedia,
  createCardDraft,
  deleteCard,
  getMyCards,
  pauseCard,
  publishCard,
  recordCardShare,
  reserveShareSlug,
  restoreArchivedCard,
  resumeCard,
  updateCardDraftContent,
} from '@/services/card';
import { uploadCardMedia } from '@/services/storage';
import { createUserProfile, getUserProfile, updateUserProfile } from '@/services/user';
import { buildCardMediaPath, formatCreatedTime, getCardTitle } from '@/lib/card-helpers';
import { buildShareLink, buildShareMessage } from '@/lib/share';
import type { Card, CardMediaType } from '@/types/card';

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

  const [cardTitle, setCardTitle] = useState('');
  const [cardMessage, setCardMessage] = useState('');
  const [pickedMediaUri, setPickedMediaUri] = useState<string>('');
  const [pickedMediaType, setPickedMediaType] = useState<CardMediaType>('image');
  const [draftCard, setDraftCard] = useState<Card | null>(null);
  const [lastUploadedMediaUri, setLastUploadedMediaUri] = useState('');
  const [myCards, setMyCards] = useState<Card[]>([]);
  const [cardBusy, setCardBusy] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);
  const [cardModalVisible, setCardModalVisible] = useState(false);
  const [cardStep, setCardStep] = useState<'content' | 'media'>('content');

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

  useEffect(() => {
    const loadMyCards = async () => {
      if (!user) {
        setMyCards([]);
        setDraftCard(null);
        return;
      }

      try {
        const cards = await getMyCards(user.uid);
        setMyCards(cards);
      } catch (error) {
        setCardError(error instanceof Error ? error.message : 'Failed to load cards.');
      }
    };

    void loadMyCards();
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

  const draftCards = useMemo(() => myCards.filter((card) => card.status === 'draft'), [myCards]);
  const activeCards = useMemo(() => myCards.filter((card) => card.status === 'active'), [myCards]);
  const pausedCards = useMemo(() => myCards.filter((card) => card.status === 'paused'), [myCards]);
  const archivedCards = useMemo(() => myCards.filter((card) => card.status === 'archived'), [myCards]);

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

  const onOpenCardModal = () => {
    onStartNewCard();
    setCardModalVisible(true);
    setCardStep('content');
    setCardError(null);
  };

  const onCloseCardModal = () => {
    if (cardBusy) {
      return;
    }
    setCardModalVisible(false);
  };

  const refreshCards = async () => {
    if (!user) return;

    const cards = await getMyCards(user.uid);
    setMyCards(cards);
  };

  const onPickMedia = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission required', 'Please allow photo/video access to continue.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      quality: 0.85,
      allowsEditing: false,
    });

    if (result.canceled || !result.assets?.[0]) {
      return;
    }

    const asset = result.assets[0];
    setPickedMediaUri(asset.uri);
    setPickedMediaType(asset.type === 'video' ? 'video' : 'image');
    setLastUploadedMediaUri('');
  };

  const ensureDraftCard = async (): Promise<Card> => {
    if (!user) {
      throw new Error('Please sign in first.');
    }

    if (!cardMessage.trim()) {
      throw new Error('Please enter your announcement message.');
    }

    if (draftCard?.id) {
      return updateCardDraftContent({
        cardId: draftCard.id,
        title: cardTitle,
        message: cardMessage,
      });
    }

    return createCardDraft({
      ownerUid: user.uid,
      title: cardTitle,
      message: cardMessage,
    });
  };

  const ensureMediaUploaded = async (card: Card): Promise<Card> => {
    if (!user) {
      throw new Error('Please sign in first.');
    }

    if (!pickedMediaUri) {
      return card;
    }

    if (pickedMediaUri === lastUploadedMediaUri && card.mediaUrl) {
      return card;
    }

    const mediaUrl = await uploadCardMedia({
      uid: user.uid,
      cardId: card.id,
      mediaUri: pickedMediaUri,
    });

    const mediaPath = buildCardMediaPath({
      uid: user.uid,
      cardId: card.id,
      mediaUri: pickedMediaUri,
      mediaType: pickedMediaType,
    });

    const updatedCard = await attachCardMedia({
      cardId: card.id,
      mediaType: pickedMediaType,
      mediaUrl,
      mediaPath,
    });

    setLastUploadedMediaUri(pickedMediaUri);
    return updatedCard;
  };

  const onSaveDraft = async () => {
    try {
      setCardBusy(true);
      setCardError(null);

      let card = await ensureDraftCard();
      card = await ensureMediaUploaded(card);
      setDraftCard(card);

      await refreshCards();
      setCardModalVisible(false);
    } catch (error) {
      setCardError(error instanceof Error ? error.message : 'Failed to save draft.');
    } finally {
      setCardBusy(false);
    }
  };

  const onPublishCard = async () => {
    try {
      if (!user) {
        throw new Error('Please sign in first.');
      }

      setCardBusy(true);
      setCardError(null);

      let card = await ensureDraftCard();
      card = await ensureMediaUploaded(card);

      if (!card.mediaUrl) {
        throw new Error('Please upload image or video before publishing.');
      }

      const slug = card.shareSlug || (await reserveShareSlug({ cardId: card.id, ownerUid: user.uid }));
      const activatedCard = await publishCard({ cardId: card.id, shareSlug: slug });

      setDraftCard(activatedCard);
      await refreshCards();
      setCardModalVisible(false);
    } catch (error) {
      setCardError(error instanceof Error ? error.message : 'Failed to publish card.');
    } finally {
      setCardBusy(false);
    }
  };

  const onStartNewCard = () => {
    setCardTitle('');
    setCardMessage('');
    setPickedMediaUri('');
    setPickedMediaType('image');
    setDraftCard(null);
    setLastUploadedMediaUri('');
    setCardError(null);
  };

  const onEditExistingCard = (card: Card) => {
    if (card.status !== 'draft') {
      Alert.alert('Read-only card', 'Only draft cards can be edited. Use the menu to manage this card status.');
      return;
    }

    setDraftCard(card);
    setCardTitle(card.title);
    setCardMessage(card.message);
    setPickedMediaUri(card.mediaUrl || '');
    setPickedMediaType(card.mediaType || 'image');
    setLastUploadedMediaUri(card.mediaUrl || '');
    setCardError(null);
    setCardStep('content');
    setCardModalVisible(true);
  };

  const onQuickPublishDraft = async (card: Card) => {
    try {
      if (!user) {
        throw new Error('Please sign in first.');
      }

      if (card.status !== 'draft') {
        return;
      }

      if (!card.mediaUrl || !card.mediaPath) {
        Alert.alert('Media required', 'Please add media before publishing this draft.');
        onEditExistingCard(card);
        setCardStep('media');
        return;
      }

      setCardBusy(true);
      setCardError(null);

      const slug = card.shareSlug || (await reserveShareSlug({ cardId: card.id, ownerUid: user.uid }));
      await publishCard({ cardId: card.id, shareSlug: slug });
      await refreshCards();
    } catch (error) {
      setCardError(error instanceof Error ? error.message : 'Failed to publish card.');
    } finally {
      setCardBusy(false);
    }
  };

  const runCardMutation = async (action: () => Promise<void>, fallbackError: string) => {
    try {
      setCardBusy(true);
      setCardError(null);
      await action();
      await refreshCards();
    } catch (error) {
      setCardError(error instanceof Error ? error.message : fallbackError);
    } finally {
      setCardBusy(false);
    }
  };

  const onPauseCard = (card: Card) => {
    void runCardMutation(async () => {
      await pauseCard(card.id);
    }, 'Failed to pause card.');
  };

  const onResumeCard = (card: Card) => {
    void runCardMutation(async () => {
      await resumeCard(card.id);
    }, 'Failed to resume card.');
  };

  const onArchiveCard = (card: Card) => {
    void runCardMutation(async () => {
      await archiveCard(card.id);
    }, 'Failed to archive card.');
  };

  const onRestoreArchivedCard = (card: Card) => {
    void runCardMutation(async () => {
      await restoreArchivedCard(card.id);
    }, 'Failed to restore card.');
  };

  const onDeleteCard = (card: Card) => {
    Alert.alert('Delete card permanently?', 'This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete permanently',
        style: 'destructive',
        onPress: () => {
          void runCardMutation(async () => {
            await deleteCard(card.id);

            if (draftCard?.id === card.id) {
              onStartNewCard();
            }
          }, 'Failed to delete card.');
        },
      },
    ]);
  };

  const onOpenCardActions = (card: Card) => {
    const shareLink = card.shareSlug ? buildShareLink(card.shareSlug) : '';
    const actions: Array<{ text: string; onPress?: () => void; style?: 'default' | 'cancel' | 'destructive' }> = [];

    if (card.status === 'draft') {
      actions.push({ text: 'Edit draft', onPress: () => onEditExistingCard(card) });
      actions.push({ text: 'Publish', onPress: () => void onQuickPublishDraft(card) });
      actions.push({ text: 'Archive', onPress: () => onArchiveCard(card) });
      actions.push({ text: 'Delete permanently', style: 'destructive', onPress: () => onDeleteCard(card) });
    }

    if (card.status === 'active') {
      actions.push({ text: 'Pause', onPress: () => onPauseCard(card) });
      if (shareLink) {
        actions.push({ text: 'Share', onPress: () => void onShareByLink(card.id, shareLink) });
      }
      actions.push({ text: 'Archive', onPress: () => onArchiveCard(card) });
    }

    if (card.status === 'paused') {
      actions.push({ text: 'Resume', onPress: () => onResumeCard(card) });
      actions.push({ text: 'Archive', onPress: () => onArchiveCard(card) });
    }

    if (card.status === 'archived') {
      actions.push({ text: 'Restore to paused', onPress: () => onRestoreArchivedCard(card) });
      actions.push({ text: 'Delete permanently', style: 'destructive', onPress: () => onDeleteCard(card) });
    }

    actions.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert(getCardTitle(card), 'Choose an action', actions);
  };

  const onContinueToMediaStep = async () => {
    try {
      setCardBusy(true);
      setCardError(null);
      const card = await ensureDraftCard();
      setDraftCard(card);
      setCardStep('media');
    } catch (error) {
      setCardError(error instanceof Error ? error.message : 'Please complete required info.');
    } finally {
      setCardBusy(false);
    }
  };

  const onShareByLink = async (cardId: string, link: string) => {
    if (!link.trim()) {
      return;
    }

    try {
      setShareBusy(true);
      setCardError(null);

      const message = buildShareMessage(link);
      const result = await Share.share({
        message,
      });

      // Only record the share if user actually completed the action (not dismissed)
      if (result.action === 'sharedAction') {
        await recordCardShare(cardId);
        // Refresh cards to display updated share count
        await refreshCards();
      }
    } catch (error) {
      setCardError(error instanceof Error ? error.message : 'Failed to open share sheet.');
    } finally {
      setShareBusy(false);
    }
  };

  const renderCardList = (cards: Card[], emptyText: string, options?: { allowPublish?: boolean; allowShare?: boolean }) => {
    if (cards.length === 0) {
      return <ThemedText style={styles.emptyText}>{emptyText}</ThemedText>;
    }

    return cards.map((card) => (
      <Pressable key={card.id} style={styles.projectCard} onPress={() => onEditExistingCard(card)}>
        <ThemedView style={styles.projectThumb}>
          {card.mediaUrl && card.mediaType === 'image' ? (
            <Image source={{ uri: card.mediaUrl }} style={styles.projectThumbImage} contentFit="cover" />
          ) : (
            <ThemedText style={styles.thumbFallback}>□</ThemedText>
          )}
        </ThemedView>

        <ThemedView style={styles.projectContent}>
          <ThemedText style={styles.projectTitle} numberOfLines={2}>
            {getCardTitle(card)}
          </ThemedText>
          <ThemedText style={styles.projectMeta}>{formatCreatedTime(card.createdAt)}</ThemedText>
          {options?.allowPublish ? (
            <View style={styles.inlineActionRow}>
              <Pressable
                style={styles.inlinePublishButton}
                onPress={() => void onQuickPublishDraft(card)}
                disabled={cardBusy}>
                <ThemedText style={styles.inlinePublishText}>Publish</ThemedText>
              </Pressable>
            </View>
          ) : null}
          {options?.allowShare && card.shareSlug ? (
            <View>
              <View style={styles.inlineActionRow}>
                <Pressable
                  style={styles.inlinePublishButton}
                  onPress={() => void onShareByLink(card.id, buildShareLink(card.shareSlug || ''))}
                  disabled={shareBusy}>
                  <ThemedText style={styles.inlinePublishText}>Share</ThemedText>
                </Pressable>
              </View>
              {card.shareCount > 0 ? (
                <ThemedText style={styles.shareCountText}>Shared {card.shareCount} time{card.shareCount !== 1 ? 's' : ''}</ThemedText>
              ) : null}
            </View>
          ) : null}
        </ThemedView>

        <Pressable style={styles.projectDotsTouch} onPress={() => onOpenCardActions(card)} disabled={cardBusy}>
          <ThemedText style={styles.projectDots}>⋮</ThemedText>
        </Pressable>
      </Pressable>
    ));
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

        {!authLoading && !user && (
          <AuthLanding
            userPresent={false}
            firstName={firstName}
            onOpenLoginModal={openLoginModal}
            onOpenSignupModal={openSignupModal}
          />
        )}

        {!authLoading && user && (
          <>
            <ScrollView contentContainerStyle={styles.screenContent} showsVerticalScrollIndicator={false}>
              <View style={styles.titleRow}>
                <ThemedText style={styles.pageTitle}>Fundraising</ThemedText>
              </View>

              <ThemedText style={styles.sectionHeader}>Drafts</ThemedText>
              <View style={styles.sectionList}>{renderCardList(draftCards, '', { allowPublish: true })}</View>

              <ThemedText style={[styles.sectionHeader, styles.sectionGap]}>Active</ThemedText>
              <View style={styles.sectionList}>{renderCardList(activeCards, '', { allowShare: true })}</View>

              <ThemedText style={[styles.sectionHeader, styles.sectionGap]}>Paused</ThemedText>
              <View style={styles.sectionList}>{renderCardList(pausedCards, '')}</View>

              <ThemedText style={[styles.sectionHeader, styles.sectionGap]}>Archived</ThemedText>
              <View style={styles.sectionList}>{renderCardList(archivedCards, '')}</View>
            </ScrollView>

            <ThemedView style={styles.bottomCtaWrap}>
              <Pressable style={styles.startButton} onPress={onOpenCardModal}>
                <ThemedText style={styles.startButtonText}>+ Start a Fundraising</ThemedText>
              </Pressable>
            </ThemedView>

            <Modal visible={cardModalVisible} transparent animationType="slide" onRequestClose={onCloseCardModal}>
              <ThemedView style={styles.modalBackdrop}>
                <Pressable style={styles.modalBackdropTouch} onPress={onCloseCardModal} />
                <ThemedView style={styles.sheet}>
                  <ThemedView style={styles.sheetHeader}>
                    <ThemedText style={styles.sheetTitle}>
                      {cardStep === 'content' ? 'Step 1: Details' : 'Step 2: Media'}
                    </ThemedText>
                    <Pressable onPress={onCloseCardModal} disabled={cardBusy}>
                      <ThemedText style={styles.signOutLink}>Close</ThemedText>
                    </Pressable>
                  </ThemedView>

                  {cardStep === 'content' ? (
                    <>
                      <TextInput
                        value={cardTitle}
                        onChangeText={setCardTitle}
                        placeholder="Fundraising title"
                        style={styles.input}
                      />
                      <TextInput
                        value={cardMessage}
                        onChangeText={setCardMessage}
                        placeholder="Tell people what you're fundraising for"
                        style={[styles.input, styles.messageInput]}
                        multiline
                        scrollEnabled
                        textAlignVertical="top"
                      />

                      {cardError ? <ThemedText style={styles.errorText}>{cardError}</ThemedText> : null}

                      <Pressable
                        style={styles.primaryActionButton}
                        onPress={() => void onContinueToMediaStep()}
                        disabled={cardBusy}>
                        {cardBusy ? (
                          <ActivityIndicator color="#ffffff" />
                        ) : (
                          <ThemedText style={styles.publishButtonText}>Continue</ThemedText>
                        )}
                      </Pressable>
                    </>
                  ) : (
                    <>
                      <Pressable style={styles.secondaryButton} onPress={() => void onPickMedia()}>
                        <ThemedText style={styles.secondaryButtonText}>
                          {pickedMediaUri ? 'Replace media' : 'Upload image or video'}
                        </ThemedText>
                      </Pressable>

                      {pickedMediaUri ? (
                        <ThemedView style={styles.previewBox}>
                          {pickedMediaType === 'image' ? (
                            <Image source={{ uri: pickedMediaUri }} style={styles.previewImage} contentFit="cover" />
                          ) : (
                            <ThemedView style={styles.videoPreviewFallback}>
                              <ThemedText style={styles.videoPreviewTitle}>Video selected</ThemedText>
                              <ThemedText style={styles.videoPreviewSub} numberOfLines={2}>
                                {pickedMediaUri}
                              </ThemedText>
                            </ThemedView>
                          )}
                        </ThemedView>
                      ) : (
                        <ThemedText style={styles.emptyText}>Add at least one image or video before publish.</ThemedText>
                      )}

                      {cardError ? <ThemedText style={styles.errorText}>{cardError}</ThemedText> : null}

                      <ThemedView style={styles.actionRow}>
                        <Pressable
                          style={[styles.draftButton, styles.actionButtonHalf]}
                          onPress={() => void onSaveDraft()}
                          disabled={cardBusy}>
                          {cardBusy ? (
                            <ActivityIndicator color="#1f6a42" />
                          ) : (
                            <ThemedText style={styles.draftButtonText}>Save draft</ThemedText>
                          )}
                        </Pressable>

                        <Pressable
                          style={[styles.publishButton, styles.actionButtonHalf]}
                          onPress={() => void onPublishCard()}
                          disabled={cardBusy || draftCard?.status === 'active'}>
                          {cardBusy ? (
                            <ActivityIndicator color="#ffffff" />
                          ) : (
                            <ThemedText style={styles.publishButtonText}>Publish</ThemedText>
                          )}
                        </Pressable>
                      </ThemedView>

                      <Pressable onPress={() => setCardStep('content')} disabled={cardBusy}>
                        <ThemedText style={styles.signOutLink}>Back to details</ThemedText>
                      </Pressable>
                    </>
                  )}
                </ThemedView>
              </ThemedView>
            </Modal>
          </>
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
  screenContent: {
    gap: Spacing.two,
    paddingBottom: 180,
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.one,
  },
  pageTitle: {
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '800',
    color: '#1a1e23',
  },
  signOutLink: {
    color: '#1f6a42',
    fontSize: 12,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  sectionHeader: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
    color: '#1f2328',
    marginTop: Spacing.one,
  },
  sectionGap: {
    marginTop: Spacing.three,
  },
  sectionList: {
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  projectCard: {
    borderWidth: 1,
    borderColor: '#bfc4bf',
    borderRadius: 16,
    backgroundColor: '#ffffff',
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  projectThumb: {
    width: 72,
    height: 72,
    borderRadius: 12,
    backgroundColor: '#e6e6e6',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  projectThumbImage: {
    width: '100%',
    height: '100%',
  },
  thumbFallback: {
    color: '#8e8e8e',
    fontSize: 22,
    fontWeight: '700',
  },
  projectContent: {
    flex: 1,
    gap: 2,
  },
  inlineActionRow: {
    marginTop: 6,
    flexDirection: 'row',
  },
  inlinePublishButton: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#1f6a42',
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#ffffff',
  },
  inlinePublishText: {
    color: '#1f6a42',
    fontSize: 12,
    fontWeight: '800',
  },
  projectTitle: {
    color: '#1d2126',
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '800',
  },
  projectMeta: {
    color: '#7a8188',
    fontSize: 13,
    lineHeight: 18,
  },
  projectDots: {
    color: '#757575',
    fontSize: 20,
    marginLeft: 6,
  },
  projectDotsTouch: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  emptyText: {
    color: '#717a82',
    fontSize: 14,
    lineHeight: 20,
  },
  bottomCtaWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 94,
    paddingHorizontal: Spacing.three,
    paddingTop: 6,
    paddingBottom: 6,
    backgroundColor: 'transparent',
  },
  startButton: {
    backgroundColor: '#1f6a42',
    borderRadius: 999,
    paddingVertical: 11,
    alignItems: 'center',
  },
  startButtonText: {
    color: '#baf266',
    fontWeight: '900',
    fontSize: 16,
    lineHeight: 20,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.34)',
    justifyContent: 'flex-end',
  },
  modalBackdropTouch: {
    flex: 1,
  },
  sheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 20,
    gap: 10,
    minHeight: 360,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  sheetTitle: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
    color: '#1f2328',
  },
  input: {
    borderWidth: 1,
    borderColor: '#d8ddd6',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    backgroundColor: '#ffffff',
  },
  messageInput: {
    minHeight: 96,
    maxHeight: 150,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#b8c0c8',
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#f8faf8',
  },
  secondaryButtonText: {
    color: '#1f2328',
    fontSize: 15,
    fontWeight: '700',
  },
  previewBox: {
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#dde2dc',
    minHeight: 180,
  },
  previewImage: {
    width: '100%',
    height: 180,
  },
  videoPreviewFallback: {
    padding: Spacing.three,
    backgroundColor: '#eff3f0',
    gap: 8,
  },
  videoPreviewTitle: {
    color: '#1f6a42',
    fontWeight: '800',
    fontSize: 16,
  },
  videoPreviewSub: {
    color: '#4e5760',
    fontSize: 12,
    lineHeight: 18,
  },
  actionRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  actionButtonHalf: {
    flex: 1,
  },
  draftButton: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#1f6a42',
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  draftButtonText: {
    color: '#1f6a42',
    fontWeight: '800',
    fontSize: 14,
  },
  publishButton: {
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#1f6a42',
  },
  primaryActionButton: {
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#1f6a42',
    marginTop: 6,
  },
  publishButtonText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 14,
  },
  shareCountText: {
    color: '#7a8188',
    fontSize: 12,
    lineHeight: 16,
    marginTop: 4,
  },
  errorText: {
    color: '#ba1a1a',
    fontWeight: '600',
  },
});
