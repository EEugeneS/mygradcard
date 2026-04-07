import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';

import { Share } from 'react-native';
import HomeScreen from '@/app/index';
import { useAuth } from '@/hooks/use-auth';
import {
  attachCardMedia,
  createCardDraft,
  getMyCards,
  publishCard,
  recordCardShare,
  reserveShareSlug,
  updateCardDraftContent,
} from '@/services/card';
import { uploadCardMedia } from '@/services/storage';
import { getUserProfile } from '@/services/user';

jest.mock('@/hooks/use-auth', () => ({
  useAuth: jest.fn(),
}));

jest.mock('@/services/auth', () => ({
  loginWithEmail: jest.fn(),
  signUpWithEmail: jest.fn(),
}));

jest.mock('@/services/user', () => ({
  getUserProfile: jest.fn(),
  createUserProfile: jest.fn(),
  updateUserProfile: jest.fn(),
}));

jest.mock('@/services/card', () => ({
  createCardDraft: jest.fn(),
  updateCardDraftContent: jest.fn(),
  attachCardMedia: jest.fn(),
  reserveShareSlug: jest.fn(),
  publishCard: jest.fn(),
  getMyCards: jest.fn(),
  deleteCard: jest.fn(),
  recordCardShare: jest.fn(),
}));

jest.mock('@/services/storage', () => ({
  uploadCardMedia: jest.fn(),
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
const mockCreateCardDraft = createCardDraft as jest.Mock;
const mockUpdateCardDraftContent = updateCardDraftContent as jest.Mock;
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
  title: 'Support Team',
  message: 'Help our team travel to finals',
  mediaType: 'image',
  mediaUrl: '',
  mediaPath: '',
  shareSlug: '',
  shareCount: 0,
  status: 'draft',
  createdAt: { toDate: () => new Date() },
  updatedAt: { toDate: () => new Date() },
  publishedAt: null,
};

const basePublished = {
  ...baseDraft,
  id: 'card-published-1',
  mediaUrl: 'https://cdn.example.com/card.jpg',
  mediaPath: 'users/uid-1/cards/card-published-1/media.jpg',
  shareSlug: 'published-slug-1',
  status: 'published',
  shareCount: 0,
  publishedAt: { toDate: () => new Date() },
};

describe('Card creation integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockUseAuth.mockReturnValue({
      user: { uid: 'uid-1', email: 'creator@example.com' },
      loading: false,
      logout: jest.fn(),
    });

    mockGetUserProfile.mockResolvedValue({ name: 'Creator Name' });
    mockGetMyCards.mockResolvedValue([]);
    mockCreateCardDraft.mockResolvedValue(baseDraft);
    mockUpdateCardDraftContent.mockResolvedValue(baseDraft);
    mockUploadCardMedia.mockResolvedValue('https://cdn.example.com/card.jpg');
    mockAttachCardMedia.mockResolvedValue({
      ...baseDraft,
      mediaUrl: 'https://cdn.example.com/card.jpg',
      mediaPath: 'users/uid-1/cards/card-1/media.jpg',
    });
    mockReserveShareSlug.mockResolvedValue('slug-123');
    mockPublishCard.mockResolvedValue({
      ...baseDraft,
      status: 'published',
      shareSlug: 'slug-123',
      shareCount: 0,
    });
    mockRecordCardShare.mockResolvedValue(undefined);

    mockRequestPermission.mockResolvedValue({ granted: true });
    mockLaunchLibrary.mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file:///tmp/card.jpg', type: 'image' }],
    });

    jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' });
  });


  it('completes successful creation with message, media, and publish', async () => {
    render(<HomeScreen />);

    fireEvent.press(await screen.findByText('+ Start a Fundraising'));
    fireEvent.changeText(screen.getByPlaceholderText('Fundraising title'), 'Support Team');
    fireEvent.changeText(
      screen.getByPlaceholderText("Tell people what you're fundraising for"),
      'Help our team travel to finals'
    );

    fireEvent.press(screen.getByText('Continue'));

    await waitFor(() => {
      expect(mockCreateCardDraft).toHaveBeenCalled();
    });

    fireEvent.press(screen.getByText('Upload image or video'));

    await waitFor(() => {
      expect(mockLaunchLibrary).toHaveBeenCalled();
    });

    fireEvent.press(screen.getByText('Publish'));

    await waitFor(() => {
      expect(mockUploadCardMedia).toHaveBeenCalled();
      expect(mockAttachCardMedia).toHaveBeenCalled();
      expect(mockReserveShareSlug).toHaveBeenCalledWith({ cardId: 'card-1', ownerUid: 'uid-1' });
      expect(mockPublishCard).toHaveBeenCalledWith({ cardId: 'card-1', shareSlug: 'slug-123' });
    });

    expect(screen.queryByText('Latest share link')).toBeNull();
  });

  it('shows validation error when required message is missing', async () => {
    render(<HomeScreen />);

    fireEvent.press(await screen.findByText('+ Start a Fundraising'));
    fireEvent.press(screen.getByText('Continue'));

    expect(await screen.findByText('Please enter your announcement message.')).toBeTruthy();
  });

  it('shows upload failure message', async () => {
    mockUploadCardMedia.mockRejectedValue(new Error('Upload failed.'));

    render(<HomeScreen />);

    fireEvent.press(await screen.findByText('+ Start a Fundraising'));
    fireEvent.changeText(screen.getByPlaceholderText('Fundraising title'), 'Support Team');
    fireEvent.changeText(
      screen.getByPlaceholderText("Tell people what you're fundraising for"),
      'Help our team travel to finals'
    );

    fireEvent.press(screen.getByText('Continue'));
    fireEvent.press(await screen.findByText('Upload image or video'));

    await waitFor(() => {
      expect(mockLaunchLibrary).toHaveBeenCalled();
    });

    fireEvent.press(screen.getByText('Publish'));

    expect(await screen.findByText('Upload failed.')).toBeTruthy();
  });

  it('shows publish failure message', async () => {
    mockPublishCard.mockRejectedValue(new Error('Publish failed.'));

    render(<HomeScreen />);

    fireEvent.press(await screen.findByText('+ Start a Fundraising'));
    fireEvent.changeText(screen.getByPlaceholderText('Fundraising title'), 'Support Team');
    fireEvent.changeText(
      screen.getByPlaceholderText("Tell people what you're fundraising for"),
      'Help our team travel to finals'
    );

    fireEvent.press(screen.getByText('Continue'));
    fireEvent.press(await screen.findByText('Upload image or video'));

    await waitFor(() => {
      expect(mockLaunchLibrary).toHaveBeenCalled();
    });

    fireEvent.press(screen.getByText('Publish'));

    expect(await screen.findByText('Publish failed.')).toBeTruthy();
  });

  it('records share on sharedAction and refreshes count in UI', async () => {
    mockGetMyCards.mockResolvedValueOnce([basePublished]).mockResolvedValueOnce([
      {
        ...basePublished,
        shareCount: 1,
      },
    ]);

    render(<HomeScreen />);

    fireEvent.press(await screen.findByText('Share'));

    await waitFor(() => {
      expect(Share.share).toHaveBeenCalled();
      expect(mockRecordCardShare).toHaveBeenCalledWith('card-published-1');
    });

    expect(await screen.findByText('Shared 1 time')).toBeTruthy();
  });

  it('does not record share on dismissedAction', async () => {
    (Share.share as jest.Mock).mockResolvedValueOnce({ action: 'dismissedAction' });
    mockGetMyCards.mockResolvedValue([basePublished]);

    render(<HomeScreen />);

    fireEvent.press(await screen.findByText('Share'));

    await waitFor(() => {
      expect(Share.share).toHaveBeenCalled();
    });

    expect(mockRecordCardShare).not.toHaveBeenCalled();
    expect(screen.queryByText('Shared 1 time')).toBeNull();
  });
});
