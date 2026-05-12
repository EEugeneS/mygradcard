import React from 'react';
import { Share } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';

import HomeScreen from '@/app/index';
import { useAuth } from '@/hooks/use-auth';
import {
  attachCardMedia,
  createCardDraft,
  getMyCards,
  publishCard,
  recordCardShare,
  reserveShareSlug,
} from '@/services/card';
import { uploadCardMedia } from '@/services/storage';
import { getUserProfile, updateUserProfile } from '@/services/user';

jest.mock('@/hooks/use-auth', () => ({
  useAuth: jest.fn(),
}));

jest.mock('@/services/auth', () => ({
  loginWithEmail: jest.fn(),
  signUpWithEmail: jest.fn(),
}));

jest.mock('@/services/user', () => ({
  createUserProfile: jest.fn(),
  getUserProfile: jest.fn(),
  updateUserProfile: jest.fn(),
}));

jest.mock('@/services/card', () => ({
  attachCardMedia: jest.fn(),
  createCardDraft: jest.fn(),
  deleteCard: jest.fn(),
  getCardById: jest.fn(),
  getMyCards: jest.fn(),
  publishCard: jest.fn(),
  recordCardEmailShare: jest.fn(),
  recordCardShare: jest.fn(),
  reserveShareSlug: jest.fn(),
  updateCardContent: jest.fn(),
  updateCardDraftContent: jest.fn(),
}));

jest.mock('@/services/storage', () => ({
  uploadCardMedia: jest.fn(),
  uploadProfileImage: jest.fn(),
}));

jest.mock('@/services/email', () => ({
  sendCampaignEmails: jest.fn(),
}));

jest.mock('expo-image', () => ({
  Image: 'Image',
}));

jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));

const mockUseAuth = useAuth as jest.Mock;
const mockGetUserProfile = getUserProfile as jest.Mock;
const mockUpdateUserProfile = updateUserProfile as jest.Mock;
const mockCreateCardDraft = createCardDraft as jest.Mock;
const mockAttachCardMedia = attachCardMedia as jest.Mock;
const mockReserveShareSlug = reserveShareSlug as jest.Mock;
const mockPublishCard = publishCard as jest.Mock;
const mockGetMyCards = getMyCards as jest.Mock;
const mockRecordCardShare = recordCardShare as jest.Mock;
const mockUploadCardMedia = uploadCardMedia as jest.Mock;
const mockRequestPermission = ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock;
const mockLaunchLibrary = ImagePicker.launchImageLibraryAsync as jest.Mock;

const baseDraft = {
  id: 'card-1',
  ownerUid: 'uid-1',
  title: 'Creator Name Announcement',
  message: "Hi, I'm Creator Name from UCI. Thanks for your support!",
  mediaType: 'image',
  mediaUrl: '',
  mediaPath: '',
  shareSlug: '',
  shareCount: 0,
  messageShareCount: 0,
  emailShareCount: 0,
  status: 'draft',
  createdAt: { toDate: () => new Date('2026-01-01') },
  updatedAt: { toDate: () => new Date('2026-01-01') },
  publishedAt: null,
};

const attachedDraft = {
  ...baseDraft,
  mediaUrl: 'https://cdn.example.com/card.jpg',
  mediaPath: 'users/uid-1/cards/card-1/media.jpg',
};

const baseActive = {
  ...attachedDraft,
  id: 'card-active-1',
  shareSlug: 'active-slug-1',
  status: 'active',
  publishedAt: { toDate: () => new Date('2026-01-02') },
};

describe('Card campaign integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockUseAuth.mockReturnValue({
      user: { uid: 'uid-1', email: 'creator@example.com', getIdToken: jest.fn() },
      loading: false,
      logout: jest.fn(),
    });

    mockGetUserProfile.mockResolvedValue({
      name: 'Creator Name',
      school: 'UCI',
      onboardingCompleted: true,
      onboardingCardCompleted: true,
    });
    mockUpdateUserProfile.mockResolvedValue(undefined);
    mockGetMyCards.mockResolvedValue([]);
    mockCreateCardDraft.mockResolvedValue(baseDraft);
    mockUploadCardMedia.mockResolvedValue('https://cdn.example.com/card.jpg');
    mockAttachCardMedia.mockResolvedValue(attachedDraft);
    mockReserveShareSlug.mockResolvedValue('slug-123');
    mockPublishCard.mockResolvedValue({
      ...attachedDraft,
      status: 'active',
      shareSlug: 'slug-123',
      publishedAt: { toDate: () => new Date('2026-01-02') },
    });
    mockRecordCardShare.mockResolvedValue(undefined);

    mockRequestPermission.mockResolvedValue({ granted: true });
    mockLaunchLibrary.mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file:///tmp/card.jpg', type: 'image' }],
    });

    jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' });
  });

  it('creates an onboarding card from the campaign dashboard fallback', async () => {
    render(<HomeScreen />);

    fireEvent.press(await screen.findByText('Create your campaign card'));
    fireEvent.press(await screen.findByText('ADD PHOTO'));

    await waitFor(() => {
      expect(mockLaunchLibrary).toHaveBeenCalled();
    });

    fireEvent.press(screen.getByText('Continue'));

    await waitFor(() => {
      expect(mockCreateCardDraft).toHaveBeenCalledWith({
        ownerUid: 'uid-1',
        title: 'Creator Name Announcement',
        message: "Hi, I'm Creator Name from My School. Thanks for your support!",
      });
    });

    expect(mockUploadCardMedia).toHaveBeenCalledWith({
      uid: 'uid-1',
      cardId: 'card-1',
      mediaUri: 'file:///tmp/card.jpg',
    });
    expect(mockAttachCardMedia).toHaveBeenCalledWith({
      cardId: 'card-1',
      mediaType: 'image',
      mediaUrl: 'https://cdn.example.com/card.jpg',
      mediaPath: 'users/uid-1/cards/card-1/media.jpg',
    });
    expect(mockReserveShareSlug).toHaveBeenCalledWith({ cardId: 'card-1', ownerUid: 'uid-1' });
    expect(mockPublishCard).toHaveBeenCalledWith({ cardId: 'card-1', shareSlug: 'slug-123' });
    expect(mockUpdateUserProfile).toHaveBeenCalledWith({
      uid: 'uid-1',
      name: 'Creator Name',
      school: 'My School',
      onboardingCompleted: false,
      onboardingCardCompleted: true,
      onboardingCardId: 'card-1',
      onboardingStep: 4,
    });
  });

  it('records text-message shares and refreshes the dashboard count', async () => {
    mockGetMyCards.mockResolvedValueOnce([baseActive]).mockResolvedValueOnce([
      {
        ...baseActive,
        messageShareCount: 1,
        shareCount: 1,
      },
    ]);

    render(<HomeScreen />);

    fireEvent.press(await screen.findByText('Send Text Message'));

    await waitFor(() => {
      expect(Share.share).toHaveBeenCalledWith({
        message: expect.stringContaining('/card/active-slug-1'),
      });
      expect(mockRecordCardShare).toHaveBeenCalledWith('card-active-1');
    });

    expect(await screen.findByText('1')).toBeTruthy();
    expect(screen.getByText('Messages Sent')).toBeTruthy();
  });

  it('does not record a share when the native share sheet is dismissed', async () => {
    (Share.share as jest.Mock).mockResolvedValueOnce({ action: 'dismissedAction' });
    mockGetMyCards.mockResolvedValue([baseActive]);

    render(<HomeScreen />);

    fireEvent.press(await screen.findByText('Send Text Message'));

    await waitFor(() => {
      expect(Share.share).toHaveBeenCalled();
    });

    expect(mockRecordCardShare).not.toHaveBeenCalled();
  });
});
