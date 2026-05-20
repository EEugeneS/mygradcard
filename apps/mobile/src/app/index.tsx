import { Image } from 'expo-image';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Platform,
  Pressable,
  Share,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthModal, type AuthStage } from '@/components/auth/auth-modal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { loginWithEmail, signUpWithEmail } from '@/services/auth';
import {
  attachCardMedia,
  createCardDraft,
  getCardById,
  getMyCards,
  publishCard,
  recordCardEmailShare,
  recordCardShare,
  reserveShareSlug,
  updateCardContent,
  updateCardDraftContent,
} from '@/services/card';
import { sendCampaignEmails } from '@/services/email';
import { uploadCardMedia, uploadProfileImage } from '@/services/storage';
import { createUserProfile, getUserProfile, updateUserProfile } from '@/services/user';
import { buildCardMediaPath } from '@/lib/card-helpers';
import { buildReferralCode, getReferralCodeFromUrl, getReferralSourceUrl } from '@/lib/referral';
import { buildShareEmailHtml, buildShareLink, buildShareMessage, buildShareText, buildShareTitle } from '@/lib/share';
import type { Card, CardMediaType } from '@/types/card';

function didCompleteShare(result: Awaited<ReturnType<typeof Share.share>> | undefined): boolean {
  return Platform.OS === 'web' || result?.action === Share.sharedAction;
}

function buildShareContent(shareLink: string, params: { name?: string; school?: string } = {}) {
  const message = buildShareMessage(shareLink, params);
  const text = buildShareText(params);
  const title = buildShareTitle(params);

  if (Platform.OS === 'web') {
    return {
      title,
      message: text,
      url: shareLink,
    };
  }

  if (Platform.OS === 'ios') {
    return {
      title,
      message: text,
      url: shareLink,
    };
  }

  return { message };
}

const ONBOARDING_RESTORE_KEY = 'mygradcard:onboarding-restore-active';

function isLocalRestorePreviewEnabled(): boolean {
  return (
    Platform.OS === 'web' &&
    process.env.NODE_ENV !== 'production' &&
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).has('previewRestore')
  );
}

function readOnboardingRestoreMarker(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  try {
    return window.localStorage.getItem(ONBOARDING_RESTORE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeOnboardingRestoreMarker(active: boolean) {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    if (active) {
      window.localStorage.setItem(ONBOARDING_RESTORE_KEY, '1');
    } else {
      window.localStorage.removeItem(ONBOARDING_RESTORE_KEY);
    }
  } catch {
    // Storage can be unavailable in private browsing or locked-down browsers.
  }
}

function toMillis(value: unknown): number {
  if (!value) {
    return 0;
  }

  if (typeof value === 'number') {
    return value;
  }

  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  if (typeof value === 'object' && value !== null) {
    const timestampLike = value as { toMillis?: () => number; seconds?: number };
    if (typeof timestampLike.toMillis === 'function') {
      return timestampLike.toMillis();
    }

    if (typeof timestampLike.seconds === 'number') {
      return timestampLike.seconds * 1000;
    }
  }

  return 0;
}

export default function HomeScreen() {
  const { user, loading: authLoading, logout } = useAuth();
  const { height } = useWindowDimensions();
  const [forceRestorePreview] = useState(isLocalRestorePreviewEnabled);
  const [onboardingRestoreExpected, setOnboardingRestoreExpected] = useState(
    () => forceRestorePreview || readOnboardingRestoreMarker()
  );

  const [authStage, setAuthStage] = useState<AuthStage | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [onboardingName, setOnboardingName] = useState('');
  const [onboardingSchool, setOnboardingSchool] = useState('');
  const [onboardingProfilePhotoUri, setOnboardingProfilePhotoUri] = useState('');
  const [onboardingCardImageUri, setOnboardingCardImageUri] = useState('');
  const [onboardingPlans, setOnboardingPlans] = useState('');
  const [onboardingCard, setOnboardingCard] = useState<Card | null>(null);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [profileName, setProfileName] = useState('');
  const [profileSchool, setProfileSchool] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileHydrated, setProfileHydrated] = useState(false);
  const [directAppEntryAfterLogin, setDirectAppEntryAfterLogin] = useState(false);
  const [capturedReferralCode, setCapturedReferralCode] = useState('');
  const [capturedReferralSourceUrl, setCapturedReferralSourceUrl] = useState('');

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
  const [campaignEmailModalVisible, setCampaignEmailModalVisible] = useState(false);
  const [campaignEmailInput, setCampaignEmailInput] = useState('');
  const [campaignEmailRecipients, setCampaignEmailRecipients] = useState<string[]>([]);
  const [campaignEmailInputFocused, setCampaignEmailInputFocused] = useState(false);
  const authPanelMaxHeight = Math.min(Math.max(height * 0.82, 460), 760);
  const modalScrollKey = authStage ?? 'none';

  useEffect(() => {
    if (forceRestorePreview) {
      setOnboardingRestoreExpected(true);
      return;
    }

    if (authLoading) {
      return;
    }

    if (!user) {
      writeOnboardingRestoreMarker(false);
      setOnboardingRestoreExpected(false);
      return;
    }

    if (authStage !== null) {
      writeOnboardingRestoreMarker(true);
      setOnboardingRestoreExpected(true);
      return;
    }

    if (profileHydrated) {
      writeOnboardingRestoreMarker(false);
      setOnboardingRestoreExpected(false);
    }
  }, [authLoading, authStage, forceRestorePreview, profileHydrated, user]);

  useEffect(() => {
    const captureReferral = (rawUrl: string) => {
      const referralCode = getReferralCodeFromUrl(rawUrl);
      if (!referralCode) {
        return;
      }

      setCapturedReferralCode(referralCode);
      setCapturedReferralSourceUrl(getReferralSourceUrl() || rawUrl);
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      captureReferral(window.location.href);
      return;
    }

    void Linking.getInitialURL().then((url) => {
      if (url) {
        captureReferral(url);
      }
    });
  }, []);

  const loadProfile = useCallback(async () => {
    if (authLoading) {
      setProfileHydrated(false);
      return;
    }

    if (!user) {
      setProfileName('');
      setProfileSchool('');
      setOnboardingCard(null);
      setDirectAppEntryAfterLogin(false);
      setAuthStage('signup');
      setProfileLoading(false);
      setProfileHydrated(true);
      return;
    }

    setProfileLoading(true);
    setProfileHydrated(false);

    try {
      let profile = await getUserProfile(user.uid);

      if (!profile && user.email) {
        const userReferralCode = buildReferralCode(user.uid);
        profile = await createUserProfile({
          uid: user.uid,
          email: user.email,
          acceptedTerms: false,
          ...(capturedReferralCode && capturedReferralCode !== userReferralCode
            ? {
                referredByAffiliateCode: capturedReferralCode,
                referralSourceUrl: capturedReferralSourceUrl,
              }
            : {}),
        });
      }

      setProfileName(profile?.name ?? '');
      setProfileSchool(profile?.school ?? '');

      if (profile?.onboardingCardId) {
        try {
          const savedOnboardingCard = await getCardById(profile.onboardingCardId);
          setOnboardingCard(savedOnboardingCard);
        } catch {
          setOnboardingCard(null);
        }
      } else {
        setOnboardingCard(null);
      }

      if (profile?.onboardingCompleted) {
        setAuthStage(null);
        return;
      }

      if (directAppEntryAfterLogin) {
        setAuthStage(null);
        return;
      }

      const onboardingStep = profile?.onboardingStep;

      if (onboardingStep === 5) {
        setAuthStage('emails');
      } else if (onboardingStep === 4) {
        setAuthStage('contacts');
      } else if (onboardingStep === 3) {
        setAuthStage('card');
      } else if (onboardingStep === 2) {
        setOnboardingName(profile?.name ?? '');
        setOnboardingSchool(profile?.school ?? '');
        setOnboardingProfilePhotoUri(profile?.photoUrl ?? '');
        setAuthStage('profile');
      } else if (!profile?.name?.trim() || !profile?.school?.trim()) {
        setOnboardingName(profile?.name ?? '');
        setOnboardingSchool(profile?.school ?? '');
        setOnboardingProfilePhotoUri(profile?.photoUrl ?? '');
        setAuthStage('profile');
      } else if (!profile?.onboardingCardCompleted) {
        setAuthStage('card');
      } else {
        setAuthStage(null);
      }

      setErrorMessage(null);
    } catch {
      setProfileName('');
      setProfileSchool('');
      if (user) {
        // If loading the profile failed but the user exists, proceed to
        // the main app rather than blocking onboarding. This keeps the
        // app resilient to transient profile read errors.
        setAuthStage(null);
      }
    } finally {
      setProfileLoading(false);
      setProfileHydrated(true);
    }
  }, [authLoading, capturedReferralCode, capturedReferralSourceUrl, directAppEntryAfterLogin, user]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (!user || typeof window === 'undefined' || typeof document === 'undefined') {
      return undefined;
    }

    const refreshOnResume = () => {
      if (document.visibilityState && document.visibilityState !== 'visible') {
        return;
      }

      if (authStage !== null || onboardingRestoreExpected) {
        void loadProfile();
      }
    };

    document.addEventListener('visibilitychange', refreshOnResume);
    window.addEventListener('pageshow', refreshOnResume);

    return () => {
      document.removeEventListener('visibilitychange', refreshOnResume);
      window.removeEventListener('pageshow', refreshOnResume);
    };
  }, [authStage, loadProfile, onboardingRestoreExpected, user]);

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

  const campaignCard = useMemo(() => {
    if (myCards.length === 0) {
      return null;
    }

    const sorted = [...myCards].sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
    const activeCard = sorted.find((card) => card.status === 'active');
    if (activeCard) {
      return activeCard;
    }

    const pausedCard = sorted.find((card) => card.status === 'paused');
    if (pausedCard) {
      return pausedCard;
    }

    const draftCard = sorted.find((card) => card.status === 'draft');
    if (draftCard) {
      return draftCard;
    }

    return sorted[0];
  }, [myCards]);

  const campaignLink = useMemo(() => {
    if (!campaignCard?.shareSlug) {
      return '';
    }

    return buildShareLink(campaignCard.shareSlug);
  }, [campaignCard?.shareSlug]);

  const campaignMessageCount = campaignCard?.messageShareCount ?? 0;
  const campaignEmailCount = campaignCard?.emailShareCount ?? 0;
  const onboardingMessageCount = onboardingCard?.messageShareCount ?? 0;
  const onboardingEmailCount = onboardingCard?.emailShareCount ?? 0;
  const normalizedCampaignEmailInput = campaignEmailInput.trim().toLowerCase();
  const isCampaignEmailValid = /^[^\s@]+@[^\s@]+$/.test(normalizedCampaignEmailInput);
  const canAddCampaignRecipient =
    isCampaignEmailValid &&
    !campaignEmailRecipients.includes(normalizedCampaignEmailInput) &&
    campaignEmailRecipients.length < 5;
  const sharingCurrent = campaignMessageCount + campaignEmailCount;
  const sharingGoalMax = sharingCurrent <= 20 ? 20 : Math.ceil(sharingCurrent / 20) * 20;
  const sharingProgress = sharingGoalMax > 0 ? Math.min(sharingCurrent / sharingGoalMax, 1) : 0;

  const openLoginModal = () => {
    setErrorMessage(null);
    setLoginPassword('');
    setAuthStage('login');
  };

  const openSignupModal = () => {
    setErrorMessage(null);
    setSignupEmail('');
    setSignupPassword('');
    setOnboardingProfilePhotoUri('');
    setOnboardingCardImageUri('');
    setOnboardingPlans('');
    setAuthStage('signup');
  };

  const closeAuthModal = () => {
    if (busy || authStage === 'profile' || authStage === 'card') {
      return;
    }
    setErrorMessage(null);
    setAuthStage('signup');
  };

  const onCreateAccount = async () => {
    try {
      setBusy(true);
      setErrorMessage(null);
      setDirectAppEntryAfterLogin(false);

      const email = signupEmail.trim();
      const password = signupPassword;

      if (!email || !password) {
        setErrorMessage('Please complete all fields.');
        return;
      }

      const authResult = await signUpWithEmail(email, password);
      const userReferralCode = buildReferralCode(authResult.user.uid);
      await createUserProfile({
        uid: authResult.user.uid,
        email,
        acceptedTerms: true,
        ...(capturedReferralCode && capturedReferralCode !== userReferralCode
          ? {
              referredByAffiliateCode: capturedReferralCode,
              referralSourceUrl: capturedReferralSourceUrl,
            }
          : {}),
      });

      await updateUserProfile({
        uid: authResult.user.uid,
        name: '',
        school: '',
        acceptedTerms: true,
        onboardingCompleted: false,
        onboardingCardCompleted: false,
        onboardingStep: 2,
      });

      setOnboardingName('');
      setOnboardingSchool('');
      setOnboardingProfilePhotoUri('');
      setOnboardingCardImageUri('');
      setOnboardingPlans('');
      setAuthStage('profile');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to create account.');
    } finally {
      setBusy(false);
    }
  };

  const onCompleteProfile = async () => {
    if (!user) {
      return;
    }

    try {
      setBusy(true);
      setErrorMessage(null);

      const name = onboardingName.trim();
      const school = onboardingSchool.trim();

      if (!name || !school) {
        setErrorMessage('Please complete your profile details.');
        return;
      }

      if (!onboardingProfilePhotoUri) {
        setErrorMessage('Please upload a profile image to continue.');
        return;
      }

      let photoUrl: string | undefined;
      if (onboardingProfilePhotoUri && !onboardingProfilePhotoUri.startsWith('http')) {
        photoUrl = await uploadProfileImage({
          uid: user.uid,
          imageUri: onboardingProfilePhotoUri,
        });
      } else if (onboardingProfilePhotoUri) {
        photoUrl = onboardingProfilePhotoUri;
      }

      const updated = await updateUserProfile({
        uid: user.uid,
        name,
        school,
        photoUrl,
        onboardingCompleted: false,
        onboardingCardCompleted: false,
        onboardingStep: 3,
      });

      setProfileName(updated.name || name);
      setProfileSchool(updated.school || school);
      setOnboardingProfilePhotoUri(updated.photoUrl || photoUrl || onboardingProfilePhotoUri);
      setAuthStage('card');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to complete profile setup.');
    } finally {
      setBusy(false);
    }
  };

  const onPickOnboardingCardImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission required', 'Please allow photo access to continue.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.9,
      allowsEditing: false,
    });

    if (result.canceled || !result.assets?.[0]?.uri) {
      return;
    }

    setOnboardingCardImageUri(result.assets[0].uri);
  };

  const onPickOnboardingProfilePhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission required', 'Please allow photo access to continue.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.9,
      allowsEditing: true,
      aspect: [1, 1],
    });

    if (result.canceled || !result.assets?.[0]?.uri) {
      return;
    }

    setOnboardingProfilePhotoUri(result.assets[0].uri);
  };

  const onCompleteOnboardingCard = async () => {
    if (!user) {
      return;
    }

    try {
      setBusy(true);
      setErrorMessage(null);

      if (!onboardingCardImageUri) {
        setErrorMessage('Please add a card photo to continue.');
        return;
      }

      const name = onboardingName.trim() || profileName.trim() || 'Student';
      const school = onboardingSchool.trim() || 'My School';
      const title = `${name} Announcement`;
      const message = onboardingPlans.trim() || `Hi, I'm ${name} from ${school}. Thanks for your support!`;

      let onboardingCardRecord: Card;

      if (onboardingCard?.id) {
        onboardingCardRecord = await updateCardContent({
          cardId: onboardingCard.id,
          title,
          message,
        });

        if (onboardingCardImageUri && !onboardingCardImageUri.startsWith('http')) {
          const mediaUrl = await uploadCardMedia({
            uid: user.uid,
            cardId: onboardingCardRecord.id,
            mediaUri: onboardingCardImageUri,
          });

          const mediaPath = buildCardMediaPath({
            uid: user.uid,
            cardId: onboardingCardRecord.id,
            mediaUri: onboardingCardImageUri,
            mediaType: 'image',
          });

          onboardingCardRecord = await attachCardMedia({
            cardId: onboardingCardRecord.id,
            mediaType: 'image',
            mediaUrl,
            mediaPath,
          });
        }
      } else {
        const draft = await createCardDraft({
          ownerUid: user.uid,
          title,
          message,
        });

        const mediaUrl = await uploadCardMedia({
          uid: user.uid,
          cardId: draft.id,
          mediaUri: onboardingCardImageUri,
        });

        const mediaPath = buildCardMediaPath({
          uid: user.uid,
          cardId: draft.id,
          mediaUri: onboardingCardImageUri,
          mediaType: 'image',
        });

        await attachCardMedia({
          cardId: draft.id,
          mediaType: 'image',
          mediaUrl,
          mediaPath,
        });

        const shareSlug = await reserveShareSlug({ cardId: draft.id, ownerUid: user.uid });

        onboardingCardRecord = await publishCard({ cardId: draft.id, shareSlug });
      }

      await updateUserProfile({
        uid: user.uid,
        name,
        school,
        onboardingCompleted: false,
        onboardingCardCompleted: true,
        onboardingCardId: onboardingCardRecord.id,
        onboardingStep: 4,
      });

      setOnboardingCard(onboardingCardRecord);
      setProfileName(name);
      setProfileSchool(school);
      setOnboardingCardImageUri(onboardingCardRecord.mediaUrl || onboardingCardImageUri);
      setAuthStage('contacts');
      await refreshCards();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to create onboarding card.');
    } finally {
      setBusy(false);
    }
  };

  const onCompleteContactsStep = async () => {
    if (!user) {
      return;
    }

    try {
      setBusy(true);
      setErrorMessage(null);

      await updateUserProfile({
        uid: user.uid,
        name: onboardingName.trim() || profileName.trim() || 'Student',
        school: onboardingSchool.trim() || 'My School',
        onboardingCompleted: false,
        onboardingCardCompleted: true,
        onboardingCardId: onboardingCard?.id,
        onboardingStep: 5,
      });

      setAuthStage('emails');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to continue onboarding.');
    } finally {
      setBusy(false);
    }
  };

  const onCompleteEmailsStep = async () => {
    if (!user) {
      return;
    }

    try {
      setBusy(true);
      setErrorMessage(null);

      await updateUserProfile({
        uid: user.uid,
        name: onboardingName.trim() || profileName.trim() || 'Student',
        school: onboardingSchool.trim() || 'My School',
        onboardingCompleted: true,
        onboardingCardCompleted: true,
        onboardingCardId: onboardingCard?.id,
        onboardingStep: 5,
      });

      setAuthStage(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to finish onboarding.');
    } finally {
      setBusy(false);
    }
  };

  const onLogin = async () => {
    try {
      setBusy(true);
      setErrorMessage(null);

      await loginWithEmail(loginEmail.trim(), loginPassword);
      setDirectAppEntryAfterLogin(true);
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
      setDirectAppEntryAfterLogin(false);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to sign out.');
    }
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

  const onCopyCampaignLink = async () => {
    if (!campaignLink) {
      return;
    }

    await Clipboard.setStringAsync(
      buildShareMessage(campaignLink, {
        name: profileName,
        school: profileSchool,
      })
    );
    Alert.alert('Copied', 'Your card message has been copied.');
  };

  const onPreviewCampaign = async () => {
    if (!campaignLink) {
      return;
    }

    await Linking.openURL(campaignLink);
  };

  const onSendCampaignMessage = async () => {
    if (!user || !campaignCard?.id || !campaignLink) {
      Alert.alert('Card unavailable', 'Please complete your campaign card first.');
      return;
    }

    try {
      setShareBusy(true);
      setCardError(null);

      const result = await Share.share(
        buildShareContent(campaignLink, {
          name: profileName,
          school: profileSchool,
        })
      );

      if (didCompleteShare(result)) {
        await recordCardShare(campaignCard.id);
        await refreshCards();
      }
    } catch (error) {
      setCardError(error instanceof Error ? error.message : 'Failed to open share sheet.');
    } finally {
      setShareBusy(false);
    }
  };

  const onShareOnboardingCard = async () => {
    if (!onboardingCard?.id || !onboardingCard.shareSlug) {
      setErrorMessage('Please complete the card first.');
      return;
    }

    try {
      setShareBusy(true);
      setErrorMessage(null);

      const result = await Share.share(
        buildShareContent(buildShareLink(onboardingCard.shareSlug), {
          name: onboardingName || profileName,
          school: onboardingSchool || profileSchool,
        })
      );

      if (didCompleteShare(result)) {
        await recordCardShare(onboardingCard.id);
        const updatedCard = await getCardById(onboardingCard.id);
        setOnboardingCard(updatedCard);
        await refreshCards();
      }
    } catch (error) {
      setCardError(error instanceof Error ? error.message : 'Failed to open share sheet.');
    } finally {
      setShareBusy(false);
    }
  };

  const onOpenCampaignEmailModal = () => {
    setCampaignEmailModalVisible(true);
  };

  const onCloseCampaignEmailModal = () => {
    setCampaignEmailModalVisible(false);
    setCampaignEmailInput('');
    setCampaignEmailRecipients([]);
    setCampaignEmailInputFocused(false);
  };

  const onAddCampaignRecipient = () => {
    if (!canAddCampaignRecipient) {
      return;
    }

    setCampaignEmailRecipients((prev) => [...prev, normalizedCampaignEmailInput]);
    setCampaignEmailInput('');
  };

  const onRemoveCampaignRecipient = (email: string) => {
    setCampaignEmailRecipients((prev) => prev.filter((item) => item !== email));
  };

  const onSendOnboardingEmails = async (recipients: string[]): Promise<boolean> => {
    if (!user || !onboardingCard?.id || !onboardingCard.shareSlug || recipients.length === 0) {
      setErrorMessage('Unable to send. Please complete your card first.');
      return false;
    }

    try {
      setBusy(true);
      setErrorMessage(null);

      const message = buildShareMessage(buildShareLink(onboardingCard.shareSlug), {
        name: onboardingName || profileName,
        school: onboardingSchool || profileSchool,
      });
      const html = buildShareEmailHtml(buildShareLink(onboardingCard.shareSlug), {
        name: onboardingName || profileName,
        school: onboardingSchool || profileSchool,
      });
      const subject = `${firstName} shared a card with you`;
      const idToken = await user.getIdToken();

      const res = await sendCampaignEmails({
        cardId: onboardingCard.id,
        idToken,
        recipients,
        subject,
        text: message,
        html,
      });

      if (!res.ok) {
        setErrorMessage(res.error || 'Failed to send emails.');
        return false;
      }

      await recordCardEmailShare(onboardingCard.id, recipients.length);

      const updatedCard = await getCardById(onboardingCard.id);
      setOnboardingCard(updatedCard);
      await refreshCards();
      return true;
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to send emails.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const onSendCampaignEmails = async () => {
    if (!user || !campaignCard?.id || !campaignLink || campaignEmailRecipients.length === 0) {
      Alert.alert('Unable to send', 'Make sure your card is ready and at least one recipient is added.');
      return;
    }

    try {
      setShareBusy(true);

      const message = buildShareMessage(campaignLink, {
        name: profileName,
        school: profileSchool,
      });
      const html = buildShareEmailHtml(campaignLink, {
        name: profileName,
        school: profileSchool,
      });
      const subject = `${firstName} shared a card with you`;
      const idToken = await user.getIdToken();

      const res = await sendCampaignEmails({
        cardId: campaignCard.id,
        idToken,
        recipients: campaignEmailRecipients,
        subject,
        text: message,
        html,
      });

      if (!res.ok) {
        Alert.alert('Send failed', res.error || 'Failed to send emails.');
        return;
      }

      await recordCardEmailShare(campaignCard.id, campaignEmailRecipients.length);

      await refreshCards();
      onCloseCampaignEmailModal();
      Alert.alert('Sent', `Sent to ${campaignEmailRecipients.length} people.`);
    } catch (error) {
      Alert.alert('Send failed', error instanceof Error ? error.message : 'Failed to send emails.');
    } finally {
      setShareBusy(false);
    }
  };

  const onBackToOnboardingCard = async () => {
    if (!user) {
      return;
    }

    try {
      setBusy(true);
      setErrorMessage(null);

      await updateUserProfile({
        uid: user.uid,
        name: onboardingName.trim() || profileName.trim() || 'Student',
        school: onboardingSchool.trim() || 'My School',
        onboardingCompleted: false,
        onboardingCardCompleted: true,
        onboardingCardId: onboardingCard?.id,
        onboardingStep: 3,
      });

      setAuthStage('card');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to go back to the card step.');
    } finally {
      setBusy(false);
    }
  };

  const restoringAuthFlow =
    forceRestorePreview || (onboardingRestoreExpected && (authLoading || profileLoading || !profileHydrated));
  const restoringMessage = authLoading ? 'Checking your session...' : 'Restoring your card setup...';

  return (
    <ThemedView style={[styles.container, (restoringAuthFlow || authStage !== null) && styles.containerAuthFlow]}>
      <SafeAreaView style={[styles.safeArea, (restoringAuthFlow || authStage !== null) && styles.safeAreaAuthFlow]}>
        {restoringAuthFlow && (
          <ThemedView style={styles.restoreState}>
            <ThemedView style={styles.restoreCard}>
              <View style={styles.restoreIconWrap}>
                <MaterialCommunityIcons name="card-account-details-star-outline" size={30} color="#4f46e5" />
              </View>
              <ThemedText style={styles.restoreTitle}>{restoringMessage}</ThemedText>
              <ThemedText style={styles.restoreSubtitle}>
                Hang tight while we bring you back to where you left off.
              </ThemedText>
              <ActivityIndicator size="small" color="#4f46e5" />
            </ThemedView>
          </ThemedView>
        )}

        {!restoringAuthFlow && authStage !== null && (
          <AuthModal
            stage={authStage ?? 'signup'}
            busy={busy || shareBusy}
            errorMessage={errorMessage}
            modalScrollKey={modalScrollKey}
            authPanelMaxHeight={authPanelMaxHeight}
            loginEmail={loginEmail}
            loginPassword={loginPassword}
            signupEmail={signupEmail}
            signupPassword={signupPassword}
            profileName={onboardingName}
            profileSchool={onboardingSchool}
            profilePhotoUri={onboardingProfilePhotoUri}
            onboardingCardImageUri={onboardingCardImageUri}
            onboardingPlans={onboardingPlans}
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
            onCompleteProfile={() => void onCompleteProfile()}
            onPickProfilePhoto={() => void onPickOnboardingProfilePhoto()}
            onPickOnboardingCardImage={() => void onPickOnboardingCardImage()}
            onCompleteCard={() => void onCompleteOnboardingCard()}
            onShareOnboardingCard={() => void onShareOnboardingCard()}
            onCompleteContactsStep={() => void onCompleteContactsStep()}
            onCompleteEmailsStep={() => void onCompleteEmailsStep()}
            onSendOnboardingEmails={onSendOnboardingEmails}
            onBackToProfile={() => setAuthStage('profile')}
            onBackToCard={() => void onBackToOnboardingCard()}
            setLoginEmail={setLoginEmail}
            setLoginPassword={setLoginPassword}
            setSignupEmail={setSignupEmail}
            setSignupPassword={setSignupPassword}
            setProfileName={setOnboardingName}
            setProfileSchool={setOnboardingSchool}
            setOnboardingPlans={setOnboardingPlans}
            campaignMessagesSent={onboardingMessageCount}
            onboardingEmailsSent={onboardingEmailCount}
          />
        )}

        {!restoringAuthFlow && user && authStage === null && (
          <>
            <ScrollView contentContainerStyle={styles.screenContent} showsVerticalScrollIndicator={false}>
              <View style={styles.campaignHeader}>
                <ThemedText style={styles.campaignTitle}>My Campaign</ThemedText>
                <ThemedText style={styles.campaignSubtitle}>Manage your graduation card and reach more people</ThemedText>
              </View>

              <ThemedView style={styles.cardPanel}>
                <View style={styles.cardPanelHeader}>
                  <ThemedText style={styles.cardPanelTitle}>Your Card</ThemedText>
                  <Pressable style={styles.previewLink} onPress={() => void onPreviewCampaign()} disabled={!campaignLink}>
                    <MaterialCommunityIcons name="eye-outline" size={15} color="#4f46e5" />
                    <ThemedText style={styles.previewLinkText}>Preview</ThemedText>
                  </Pressable>
                </View>

                <ThemedView style={styles.linkBox}>
                  <ThemedText style={styles.linkBoxLabel}>Share your card link:</ThemedText>
                  <View style={styles.linkRow}>
                    <View style={styles.linkFieldWrap}>
                      <ThemedText style={styles.linkFieldText} numberOfLines={1}>
                        {campaignLink || 'Your card link will appear here'}
                      </ThemedText>
                    </View>
                    <Pressable style={styles.copyButton} onPress={() => void onCopyCampaignLink()} disabled={!campaignLink}>
                      <MaterialCommunityIcons name="content-copy" size={14} color="#5d6470" />
                      <ThemedText style={styles.copyButtonText}>Copy</ThemedText>
                    </Pressable>
                  </View>
                </ThemedView>

                <View style={styles.statsRow}>
                  <ThemedView style={[styles.statCell, styles.statCellLeft]}>
                    <ThemedText style={styles.statCellValue}>{campaignMessageCount}</ThemedText>
                    <ThemedText style={styles.statCellLabel}>Messages Sent</ThemedText>
                  </ThemedView>
                  <ThemedView style={[styles.statCell, styles.statCellRight]}>
                    <ThemedText style={styles.statCellValue}>{campaignEmailCount}</ThemedText>
                    <ThemedText style={styles.statCellLabel}>Emails Sent</ThemedText>
                  </ThemedView>
                </View>
              </ThemedView>

              <ThemedView style={styles.spreadPanel}>
                <ThemedText style={styles.spreadTitle}>Spread the Word</ThemedText>
                <ThemedText style={styles.spreadSubtitle}>Send your card to more friends and family to increase donations</ThemedText>

                <ThemedView style={styles.goalCard}>
                  <View style={styles.goalHeader}>
                    <ThemedText style={styles.goalLabel}>Sharing Goal</ThemedText>
                    <ThemedText style={styles.goalCount}>{`${sharingCurrent}/${sharingGoalMax}`}</ThemedText>
                  </View>

                  <View style={styles.goalTrack}>
                    <LinearGradient
                      colors={['#6f67ff', '#b44cff']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={[styles.goalFill, { width: `${sharingProgress * 100}%` }]}
                    />
                  </View>
                </ThemedView>

                <Pressable
                  style={[styles.messageButton, (shareBusy || !campaignLink) && styles.buttonDisabled]}
                  onPress={() => void onSendCampaignMessage()}
                  disabled={shareBusy || !campaignLink}>
                  <View style={styles.actionButtonRow}>
                    <MaterialCommunityIcons name="message-outline" size={18} color="#ffffff" />
                    <ThemedText style={styles.messageButtonText}>Send Text Message</ThemedText>
                  </View>
                </Pressable>

                <Pressable style={styles.emailButton} onPress={onOpenCampaignEmailModal}>
                  <View style={styles.actionButtonRow}>
                    <MaterialCommunityIcons name="email-outline" size={18} color="#ffffff" />
                    <ThemedText style={styles.emailButtonText}>Send Email</ThemedText>
                  </View>
                </Pressable>
              </ThemedView>

              <LinearGradient
                colors={['#6f42f5', '#8a2be2']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.tipCard}>
                <View style={styles.tipHeaderRow}>
                  <MaterialCommunityIcons name="lightbulb-on-outline" size={18} color="#ffffff" />
                  <ThemedText style={styles.tipTitle}>Pro Tip</ThemedText>
                </View>
                <ThemedText style={styles.tipText}>
                  The more people you reach, the more support you will receive. Try sending to extended family, neighbors, and community groups.
                </ThemedText>
              </LinearGradient>

              {!campaignCard ? (
                <Pressable style={styles.createFallbackButton} onPress={() => setAuthStage('card')}>
                  <ThemedText style={styles.createFallbackButtonText}>Create your campaign card</ThemedText>
                </Pressable>
              ) : null}

              {cardError ? <ThemedText style={styles.errorText}>{cardError}</ThemedText> : null}
            </ScrollView>
          </>
        )}

        <Modal
          visible={campaignEmailModalVisible}
          transparent
          animationType="fade"
          onRequestClose={onCloseCampaignEmailModal}>
          <View style={styles.campaignEmailModalBackdrop}>
            <View style={styles.campaignEmailModalCard}>
              <View style={styles.campaignEmailModalHeader}>
                <ThemedText style={styles.campaignEmailModalTitle}>Send Email Invitations</ThemedText>
                <Pressable onPress={onCloseCampaignEmailModal} hitSlop={8}>
                  <MaterialCommunityIcons name="close" size={20} color="#9ca3af" />
                </Pressable>
              </View>

              <ThemedText style={styles.campaignEmailModalSubtitle}>Add email addresses and we'll send your card</ThemedText>

              <ThemedText style={styles.campaignEmailFieldLabel}>Email Addresses</ThemedText>
              <View style={styles.campaignEmailsInputRow}>
                <View
                  style={[
                    styles.campaignEmailsInputFocusRing,
                    campaignEmailInputFocused && styles.campaignEmailsInputFocusRingActive,
                  ]}>
                  <TextInput
                    value={campaignEmailInput}
                    onChangeText={setCampaignEmailInput}
                    onFocus={() => setCampaignEmailInputFocused(true)}
                    onBlur={() => setCampaignEmailInputFocused(false)}
                    placeholder="friend@email.com"
                    autoCapitalize="none"
                    keyboardType="email-address"
                    placeholderTextColor="#9ca3af"
                    style={styles.campaignEmailsInputField}
                  />
                </View>
                <Pressable
                  style={[
                    styles.campaignEmailsAddButton,
                    canAddCampaignRecipient && styles.campaignEmailsAddButtonEnabled,
                  ]}
                  onPress={onAddCampaignRecipient}
                  disabled={!canAddCampaignRecipient}>
                  <ThemedText style={styles.campaignEmailsAddButtonText}>Add</ThemedText>
                </Pressable>
              </View>

              {campaignEmailRecipients.length > 0 ? (
                <View style={styles.campaignEmailsRecipientsWrap}>
                  <ThemedText style={styles.campaignEmailsRecipientsTitle}>{`Recipients (${campaignEmailRecipients.length})`}</ThemedText>
                  <ScrollView style={styles.campaignEmailsRecipientsList} nestedScrollEnabled>
                    {campaignEmailRecipients.map((email) => (
                      <View key={email} style={styles.campaignEmailsRecipientItem}>
                        <MaterialCommunityIcons name="email-outline" size={16} color="#9333ea" />
                        <ThemedText style={styles.campaignEmailsRecipientText} numberOfLines={1}>
                          {email}
                        </ThemedText>
                        <Pressable onPress={() => onRemoveCampaignRecipient(email)}>
                          <ThemedText style={styles.campaignEmailsRecipientRemove}>✕</ThemedText>
                        </Pressable>
                      </View>
                    ))}
                  </ScrollView>
                </View>
              ) : null}

              <View style={styles.campaignEmailsHelpBox}>
                <ThemedText style={styles.campaignEmailsHelpText}>
                  <ThemedText style={styles.campaignEmailsHelpBold}>We'll send for you:</ThemedText> Once you submit, we'll send your custom card link to all the email addresses above.
                </ThemedText>
              </View>

              <Pressable
                testID="campaign-email-send-button"
                style={[
                  styles.campaignEmailsSendButton,
                  (campaignEmailRecipients.length === 0 || shareBusy) && styles.buttonDisabled,
                ]}
                disabled={campaignEmailRecipients.length === 0 || shareBusy}
                onPress={() => void onSendCampaignEmails()}>
                <View style={styles.actionButtonRow}>
                  <MaterialCommunityIcons name="email-outline" size={18} color="#ffffff" />
                  <ThemedText style={styles.campaignEmailsSendButtonText}>{`Send to ${campaignEmailRecipients.length} People`}</ThemedText>
                </View>
              </Pressable>
            </View>
          </View>
        </Modal>

      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#efedf7',
  },
  containerAuthFlow: {
    backgroundColor: '#efedf7',
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
  },
  safeAreaAuthFlow: {
    paddingHorizontal: 0,
    paddingTop: 0,
  },
  screenContent: {
    gap: Spacing.three,
    paddingBottom: 120,
  },
  restoreState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  restoreCard: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    borderRadius: 24,
    backgroundColor: '#ffffff',
    paddingHorizontal: 24,
    paddingVertical: 30,
    shadowColor: '#312e81',
    shadowOpacity: 0.1,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
    gap: 12,
  },
  restoreIconWrap: {
    height: 58,
    width: 58,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eef2ff',
  },
  restoreTitle: {
    color: '#111827',
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    textAlign: 'center',
  },
  restoreSubtitle: {
    color: '#4b5563',
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.one,
  },
  campaignHeader: {
    marginTop: Spacing.one,
    gap: 3,
  },
  campaignTitle: {
    color: '#111827',
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
  },
  campaignSubtitle: {
    color: '#4b5563',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '500',
  },
  cardPanel: {
    borderRadius: 18,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e7e8ef',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
    shadowColor: '#111827',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  cardPanelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardPanelTitle: {
    color: '#111827',
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
  },
  previewLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  previewLinkText: {
    color: '#4f46e5',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  linkBox: {
    borderRadius: 14,
    backgroundColor: '#f2effa',
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 8,
  },
  linkBoxLabel: {
    color: '#4b5563',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '500',
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  linkFieldWrap: {
    flex: 1,
    minHeight: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#d7d9e1',
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  linkFieldText: {
    color: '#1f2937',
    fontSize: 15,
    lineHeight: 20,
  },
  copyButton: {
    minHeight: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#d7d9e1',
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    flexDirection: 'row',
    gap: 6,
  },
  copyButtonText: {
    color: '#4b5563',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statCell: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  statCellLeft: {
    backgroundColor: '#e6e9f5',
  },
  statCellRight: {
    backgroundColor: '#efeaf6',
  },
  statCellValue: {
    color: '#4f46e5',
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
  },
  statCellLabel: {
    color: '#4b5563',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '500',
  },
  spreadPanel: {
    borderRadius: 18,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e7e8ef',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
    shadowColor: '#111827',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  spreadTitle: {
    color: '#111827',
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
  },
  spreadSubtitle: {
    color: '#4b5563',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '500',
  },
  goalCard: {
    borderRadius: 14,
    backgroundColor: '#f3f0fb',
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 10,
  },
  goalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  goalLabel: {
    color: '#4b5563',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '600',
  },
  goalCount: {
    color: '#4f46e5',
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
  },
  goalTrack: {
    height: 16,
    borderRadius: 999,
    backgroundColor: '#d9dbe3',
    overflow: 'hidden',
  },
  goalFill: {
    height: '100%',
    borderRadius: 999,
  },
  messageButton: {
    borderRadius: 14,
    paddingVertical: 14,
    backgroundColor: '#06b34d',
    alignItems: 'center',
  },
  messageButtonText: {
    color: '#ffffff',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
  },
  emailButton: {
    borderRadius: 14,
    paddingVertical: 14,
    backgroundColor: '#8b5cf6',
    alignItems: 'center',
  },
  emailButtonText: {
    color: '#ffffff',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
  },
  buttonDisabled: {
    opacity: 0.92,
  },
  actionButtonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  tipCard: {
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 10,
    shadowColor: '#3a1db3',
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
    overflow: 'hidden',
  },
  tipHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tipTitle: {
    color: '#ffffff',
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '800',
  },
  tipText: {
    color: '#f2f4ff',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '500',
  },
  createFallbackButton: {
    borderRadius: 14,
    backgroundColor: '#4f46e5',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
  },
  createFallbackButtonText: {
    color: '#ffffff',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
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
  campaignEmailModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  campaignEmailModalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 18,
    backgroundColor: '#ffffff',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingBottom: 16,
  },
  campaignEmailModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    backgroundColor: '#f3f4f6',
  },
  campaignEmailModalTitle: {
    color: '#111827',
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
  },
  campaignEmailModalSubtitle: {
    color: '#4b5563',
    fontSize: 14,
    lineHeight: 20,
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  campaignEmailFieldLabel: {
    marginTop: 12,
    marginBottom: 8,
    color: '#374151',
    fontWeight: '500',
    fontSize: 16,
    lineHeight: 20,
    paddingHorizontal: 18,
  },
  campaignEmailsInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
  },
  campaignEmailsInputFocusRing: {
    flex: 1,
    borderRadius: 14,
    padding: 2,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  campaignEmailsInputFocusRingActive: {
    borderColor: '#7c3aed',
  },
  campaignEmailsInputField: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    lineHeight: 20,
    color: '#111827',
    backgroundColor: '#ffffff',
  },
  campaignEmailsAddButton: {
    minWidth: 72,
    borderRadius: 12,
    backgroundColor: '#c5cad4',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  campaignEmailsAddButtonEnabled: {
    backgroundColor: '#7c3aed',
  },
  campaignEmailsAddButtonText: {
    color: '#ffffff',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
  },
  campaignEmailsRecipientsWrap: {
    gap: 8,
    paddingHorizontal: 18,
    marginTop: 8,
  },
  campaignEmailsRecipientsTitle: {
    color: '#374151',
    fontWeight: '700',
    fontSize: 14,
    lineHeight: 18,
  },
  campaignEmailsRecipientsList: {
    maxHeight: 140,
  },
  campaignEmailsRecipientItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 10,
    backgroundColor: '#f2ecf8',
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 6,
  },
  campaignEmailsRecipientText: {
    flex: 1,
    color: '#374151',
    fontSize: 14,
    lineHeight: 18,
  },
  campaignEmailsRecipientRemove: {
    color: '#9ca3af',
    fontSize: 16,
    lineHeight: 18,
    fontWeight: '700',
    paddingHorizontal: 4,
  },
  campaignEmailsHelpBox: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d9b8f7',
    backgroundColor: '#f6eeff',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginHorizontal: 18,
    marginTop: 10,
  },
  campaignEmailsHelpText: {
    color: '#5b2b96',
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '500',
  },
  campaignEmailsHelpBold: {
    color: '#5b21b6',
    fontWeight: '800',
  },
  campaignEmailsSendButton: {
    borderRadius: 12,
    backgroundColor: '#9333ea',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginHorizontal: 18,
    marginTop: 14,
  },
  campaignEmailsSendButtonText: {
    color: '#ffffff',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
  },
});
