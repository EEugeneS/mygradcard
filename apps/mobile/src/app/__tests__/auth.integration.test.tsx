import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import HomeScreen from '@/app/index';
import { useAuth } from '@/hooks/use-auth';
import { loginWithEmail, signUpWithEmail } from '@/services/auth';
import { createUserProfile, getUserProfile, updateUserProfile } from '@/services/user';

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
  attachCardMedia: jest.fn(),
  createCardDraft: jest.fn(),
  getCardById: jest.fn(),
  getMyCards: jest.fn().mockResolvedValue([]),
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

jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));

jest.mock('expo-image', () => ({
  Image: 'Image',
}));

const mockUseAuth = useAuth as jest.Mock;
const mockLoginWithEmail = loginWithEmail as jest.Mock;
const mockSignUpWithEmail = signUpWithEmail as jest.Mock;
const mockGetUserProfile = getUserProfile as jest.Mock;
const mockCreateUserProfile = createUserProfile as jest.Mock;
const mockUpdateUserProfile = updateUserProfile as jest.Mock;

describe('HomeScreen auth integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockUseAuth.mockReturnValue({
      user: null,
      loading: false,
      logout: jest.fn(),
    });

    mockGetUserProfile.mockResolvedValue(null);
    mockLoginWithEmail.mockResolvedValue({ user: { uid: 'uid-1' } });
    mockSignUpWithEmail.mockResolvedValue({ user: { uid: 'uid-1' } });
    mockCreateUserProfile.mockResolvedValue({ uid: 'uid-1', email: 'newuser@example.com' });
    mockUpdateUserProfile.mockResolvedValue(undefined);
  });

  it('shows loading state while auth session is being restored', async () => {
    mockUseAuth.mockReturnValue({
      user: null,
      loading: true,
      logout: jest.fn(),
    });

    render(<HomeScreen />);

    expect(await screen.findByText('Checking your session...')).toBeTruthy();
  });

  it('submits trimmed email and password to login service', async () => {
    render(<HomeScreen />);

    await screen.findByText('Create Your Account');
    fireEvent.press(screen.getByText(/Already have an account/));
    fireEvent.changeText(await screen.findByPlaceholderText('you@school.edu'), '  donor@example.com  ');
    fireEvent.changeText(screen.getByPlaceholderText('••••••••'), 'secret123');
    fireEvent.press(screen.getByText('Log in'));

    await waitFor(() => {
      expect(mockLoginWithEmail).toHaveBeenCalledWith('donor@example.com', 'secret123');
    });
  });

  it('shows login error message when login fails', async () => {
    mockLoginWithEmail.mockRejectedValue(new Error('Invalid email or password.'));

    render(<HomeScreen />);

    await screen.findByText('Create Your Account');
    fireEvent.press(screen.getByText(/Already have an account/));
    fireEvent.changeText(await screen.findByPlaceholderText('you@school.edu'), 'donor@example.com');
    fireEvent.changeText(screen.getByPlaceholderText('••••••••'), 'wrong-password');
    fireEvent.press(screen.getByText('Log in'));

    expect(await screen.findByText('Invalid email or password.')).toBeTruthy();
  });

  it('creates auth account and starts onboarding profile setup', async () => {
    render(<HomeScreen />);

    await screen.findByText('Create Your Account');
    fireEvent.changeText(screen.getByPlaceholderText('you@school.edu'), '  newuser@example.com  ');
    fireEvent.changeText(screen.getByPlaceholderText('••••••••'), 'secret123');
    fireEvent.press(screen.getByRole('checkbox'));
    fireEvent.press(screen.getByText('Create Account'));

    await waitFor(() => {
      expect(mockSignUpWithEmail).toHaveBeenCalledWith('newuser@example.com', 'secret123');
    });

    expect(mockCreateUserProfile).toHaveBeenCalledWith({
      uid: 'uid-1',
      email: 'newuser@example.com',
      acceptedTerms: true,
    });
    expect(mockUpdateUserProfile).toHaveBeenCalledWith({
      uid: 'uid-1',
      name: '',
      school: '',
      acceptedTerms: true,
      onboardingCompleted: false,
      onboardingCardCompleted: false,
      onboardingStep: 2,
    });
    expect(await screen.findByText('Set Up Your Profile')).toBeTruthy();
  });

  it('shows logged-in campaign screen when onboarding is complete', async () => {
    mockUseAuth.mockReturnValue({
      user: { uid: 'uid-2', email: 'donor@example.com', getIdToken: jest.fn() },
      loading: false,
      logout: jest.fn(),
    });
    mockGetUserProfile.mockResolvedValue({
      name: 'Donor',
      onboardingCompleted: true,
      onboardingCardCompleted: true,
    });

    render(<HomeScreen />);

    expect(await screen.findByText('My Campaign')).toBeTruthy();
  });
});
