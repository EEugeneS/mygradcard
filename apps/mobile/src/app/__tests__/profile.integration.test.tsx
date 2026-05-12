import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';

import ProfileScreen from '@/app/profile';
import { useAuth } from '@/hooks/use-auth';
import { changePasswordWithCurrent } from '@/services/auth';
import { uploadProfileImage } from '@/services/storage';
import { getUserProfile, updateUserProfile } from '@/services/user';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('expo-image', () => ({
  Image: 'Image',
}));

jest.mock('@/hooks/use-auth', () => ({
  useAuth: jest.fn(),
}));

jest.mock('@/services/auth', () => ({
  changePasswordWithCurrent: jest.fn(),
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
const mockChangePasswordWithCurrent = changePasswordWithCurrent as jest.Mock;
const mockRequestMediaPermission = ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock;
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

    mockUpdateUserProfile.mockImplementation(async (params) => ({
      uid: params.uid,
      email: 'yuchen@example.com',
      name: params.name ?? 'Yuchen Song',
      school: params.school ?? 'UCI',
      photoUrl: params.photoUrl ?? '',
    }));

    mockRequestMediaPermission.mockResolvedValue({ granted: true });
    mockLaunchImageLibrary.mockResolvedValue({ canceled: true, assets: [] });
    mockUploadProfileImage.mockResolvedValue('https://cdn.example.com/photo.jpg');
    mockChangePasswordWithCurrent.mockResolvedValue(undefined);
  });

  it('asks signed-out users to sign in first', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      logout: jest.fn(),
    });

    render(<ProfileScreen />);

    expect(screen.getByText('Sign in first to view and update your profile.')).toBeTruthy();
    expect(screen.getByText('Go to Sign in')).toBeTruthy();
  });

  it('loads and displays the current profile', async () => {
    render(<ProfileScreen />);

    expect(await screen.findByText('Yuchen Song')).toBeTruthy();
    expect(screen.getByText('yuchen@example.com')).toBeTruthy();
    expect(screen.getByText('UCI')).toBeTruthy();
  });

  it('saves updated profile fields inline', async () => {
    render(<ProfileScreen />);

    fireEvent.press(await screen.findByText('Edit Profile'));
    fireEvent.changeText(screen.getByPlaceholderText('Austin Saunders'), 'Yuchen Chen');
    fireEvent.changeText(screen.getByPlaceholderText('Pinecrest High School'), 'Stanford');
    fireEvent.press(screen.getByText('Save Changes'));

    await waitFor(() => {
      expect(mockUpdateUserProfile).toHaveBeenCalledWith({
        uid: 'uid-1',
        name: 'Yuchen Chen',
        school: 'Stanford',
      });
    });

    expect(await screen.findByText('Yuchen Chen')).toBeTruthy();
    expect(screen.getByText('Stanford')).toBeTruthy();
  });

  it('uploads a selected profile photo immediately', async () => {
    mockLaunchImageLibrary.mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file:///tmp/new-profile.jpg' }],
    });

    render(<ProfileScreen />);

    await screen.findByText('Yuchen Song');
    fireEvent.press(screen.getByLabelText('Upload profile photo'));

    await waitFor(() => {
      expect(mockUploadProfileImage).toHaveBeenCalledWith({
        uid: 'uid-1',
        imageUri: 'file:///tmp/new-profile.jpg',
      });
    });

    expect(mockUpdateUserProfile).toHaveBeenCalledWith({
      uid: 'uid-1',
      name: 'Yuchen Song',
      school: 'UCI',
      photoUrl: 'https://cdn.example.com/photo.jpg',
    });
  });

  it('updates password after validating matching inputs', async () => {
    render(<ProfileScreen />);

    fireEvent.press(await screen.findByText('Change Password'));
    fireEvent.changeText(screen.getByPlaceholderText('Current password'), 'old-secret');
    fireEvent.changeText(screen.getByPlaceholderText('New password'), 'new-secret');
    fireEvent.changeText(screen.getByPlaceholderText('Confirm new password'), 'new-secret');
    fireEvent.press(screen.getByText('Update Password'));

    await waitFor(() => {
      expect(mockChangePasswordWithCurrent).toHaveBeenCalledWith('old-secret', 'new-secret');
    });

    expect(Alert.alert).toHaveBeenCalledWith('Password updated', 'Your password has been updated successfully.');
  });
});
