import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import ProfileScreen from '@/app/profile';
import { useAuth } from '@/hooks/use-auth';
import { uploadProfileImage } from '@/services/storage';
import { getUserProfile, updateUserProfile } from '@/services/user';
import * as ImagePicker from 'expo-image-picker';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('expo-image', () => ({
  Image: 'Image',
}));

jest.mock('@/hooks/use-auth', () => ({
  useAuth: jest.fn(),
}));

jest.mock('@/services/user', () => ({
  getUserProfile: jest.fn(),
  updateUserProfile: jest.fn(),
}));

jest.mock('@/services/storage', () => ({
  uploadProfileImage: jest.fn(),
}));

jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));

const mockUseAuth = useAuth as jest.Mock;
const mockGetUserProfile = getUserProfile as jest.Mock;
const mockUpdateUserProfile = updateUserProfile as jest.Mock;
const mockUploadProfileImage = uploadProfileImage as jest.Mock;
const mockRequestMediaPermission =
  ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock;
const mockLaunchImageLibrary = ImagePicker.launchImageLibraryAsync as jest.Mock;

describe('ProfileScreen integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    mockUseAuth.mockReturnValue({
      user: { uid: 'uid-1', email: 'yuchen@example.com' },
      logout: jest.fn(),
    });

    mockGetUserProfile.mockResolvedValue({
      uid: 'uid-1',
      email: 'yuchen@example.com',
      name: 'Yuchen Song',
      school: 'UCI',
      photoUrl: '',
    });

    mockUpdateUserProfile.mockResolvedValue({
      uid: 'uid-1',
      email: 'yuchen@example.com',
      name: 'Yuchen Song',
      school: 'UCI',
      photoUrl: '',
    });

    mockRequestMediaPermission.mockResolvedValue({ granted: true });
    mockLaunchImageLibrary.mockResolvedValue({ canceled: true, assets: [] });
    mockUploadProfileImage.mockResolvedValue('https://cdn.example.com/photo.jpg');
  });

  it('opens edit profile modal from profile card', async () => {
    render(<ProfileScreen />);

    const editButton = await screen.findByText('Edit profile');
    fireEvent.press(editButton);

    expect(screen.getByPlaceholderText('First Name')).toBeTruthy();
    expect(screen.getByPlaceholderText('Last Name')).toBeTruthy();
    expect(screen.getByPlaceholderText('School')).toBeTruthy();
    expect(screen.getByText('Save changes')).toBeTruthy();
  });

  it('saves updated profile fields to Firestore', async () => {
    mockUpdateUserProfile.mockResolvedValue({
      uid: 'uid-1',
      email: 'yuchen@example.com',
      name: 'Yuchen Chen',
      school: 'Stanford',
      photoUrl: '',
    });

    render(<ProfileScreen />);

    fireEvent.press(await screen.findByText('Edit profile'));

    fireEvent.changeText(screen.getByPlaceholderText('First Name'), 'Yuchen');
    fireEvent.changeText(screen.getByPlaceholderText('Last Name'), 'Chen');
    fireEvent.changeText(screen.getByPlaceholderText('School'), 'Stanford');

    fireEvent.press(screen.getByText('Save changes'));

    await waitFor(() => {
      expect(mockUpdateUserProfile).toHaveBeenCalledWith({
        uid: 'uid-1',
        name: 'Yuchen Chen',
        school: 'Stanford',
        photoUrl: '',
      });
    });

    await waitFor(() => {
      expect(screen.getByText('Yuchen Chen')).toBeTruthy();
    });
  });

  it('uploads selected profile photo then stores returned URL', async () => {
    mockLaunchImageLibrary.mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file:///tmp/new-profile.jpg' }],
    });

    mockUploadProfileImage.mockResolvedValue('https://cdn.example.com/new-profile.jpg');

    mockUpdateUserProfile.mockResolvedValue({
      uid: 'uid-1',
      email: 'yuchen@example.com',
      name: 'Yuchen Song',
      school: 'UCI',
      photoUrl: 'https://cdn.example.com/new-profile.jpg',
    });

    render(<ProfileScreen />);

    fireEvent.press(await screen.findByText('Edit profile'));
    fireEvent.press(screen.getByText('Upload profile photo'));

    await waitFor(() => {
      expect(mockLaunchImageLibrary).toHaveBeenCalled();
    });

    fireEvent.press(screen.getByText('Save changes'));

    await waitFor(() => {
      expect(mockUploadProfileImage).toHaveBeenCalledWith({
        uid: 'uid-1',
        imageUri: 'file:///tmp/new-profile.jpg',
      });
    });

    await waitFor(() => {
      expect(mockUpdateUserProfile).toHaveBeenCalledWith({
        uid: 'uid-1',
        name: 'Yuchen Song',
        school: 'UCI',
        photoUrl: 'https://cdn.example.com/new-profile.jpg',
      });
    });
  });
});
