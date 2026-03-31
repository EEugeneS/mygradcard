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
  createCardDraft: jest.fn(),
  updateCardDraftContent: jest.fn(),
  attachCardMedia: jest.fn(),
  reserveShareSlug: jest.fn(),
  publishCard: jest.fn(),
  getMyCards: jest.fn().mockResolvedValue([]),
}));

jest.mock('@/services/storage', () => ({
  uploadCardMedia: jest.fn(),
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
    mockCreateUserProfile.mockResolvedValue(undefined);
    mockUpdateUserProfile.mockResolvedValue(undefined);
  });

  it('shows loading state while auth session is being restored', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      loading: true,
      logout: jest.fn(),
    });

    render(<HomeScreen />);

    expect(screen.getByText('Checking your session...')).toBeTruthy();
  });

  it('opens login modal from landing screen', () => {
    render(<HomeScreen />);

    fireEvent.press(screen.getByText('Log in'));

    expect(screen.getByPlaceholderText('Email Address')).toBeTruthy();
    expect(screen.getByPlaceholderText('Password')).toBeTruthy();
    expect(screen.getByText('Continue with Google')).toBeTruthy();
  });

  it('submits trimmed email and password to login service', async () => {
    render(<HomeScreen />);

    fireEvent.press(screen.getByText('Log in'));

    fireEvent.changeText(screen.getByPlaceholderText('Email Address'), '  donor@example.com  ');
    fireEvent.changeText(screen.getByPlaceholderText('Password'), 'secret123');

    const loginButtons = screen.getAllByText('Log in');
    fireEvent.press(loginButtons[loginButtons.length - 1]);

    await waitFor(() => {
      expect(mockLoginWithEmail).toHaveBeenCalledWith('donor@example.com', 'secret123');
    });
  });

  it('shows login error message when login fails', async () => {
    mockLoginWithEmail.mockRejectedValue(new Error('Invalid email or password.'));

    render(<HomeScreen />);

    fireEvent.press(screen.getByText('Log in'));

    fireEvent.changeText(screen.getByPlaceholderText('Email Address'), 'donor@example.com');
    fireEvent.changeText(screen.getByPlaceholderText('Password'), 'wrong-password');

    const loginButtons = screen.getAllByText('Log in');
    fireEvent.press(loginButtons[loginButtons.length - 1]);

    expect(await screen.findByText('Invalid email or password.')).toBeTruthy();
  });

  it('shows validation error when signup fields are incomplete', async () => {
    render(<HomeScreen />);

    fireEvent.press(screen.getByText('Create an account'));
    fireEvent.changeText(screen.getByPlaceholderText('Email Address'), 'newuser@example.com');

    fireEvent.press(screen.getByText('Sign up'));

    expect(await screen.findByText('Please complete all fields.')).toBeTruthy();
    expect(mockSignUpWithEmail).not.toHaveBeenCalled();
  });

  it('creates auth account and profile on successful signup', async () => {
    render(<HomeScreen />);

    fireEvent.press(screen.getByText('Create an account'));

    fireEvent.changeText(screen.getByPlaceholderText('First Name'), 'Yuchen');
    fireEvent.changeText(screen.getByPlaceholderText('Last Name'), 'Song');
    fireEvent.changeText(screen.getByPlaceholderText('Email Address'), '  yuchen@example.com  ');
    fireEvent.changeText(screen.getByPlaceholderText('Password'), 'secret123');

    fireEvent.press(screen.getByText('Sign up'));

    await waitFor(() => {
      expect(mockSignUpWithEmail).toHaveBeenCalledWith('yuchen@example.com', 'secret123');
    });

    await waitFor(() => {
      expect(mockCreateUserProfile).toHaveBeenCalledWith({
        uid: 'uid-1',
        email: 'yuchen@example.com',
        acceptedTerms: true,
      });
    });

    await waitFor(() => {
      expect(mockUpdateUserProfile).toHaveBeenCalledWith({
        uid: 'uid-1',
        name: 'Yuchen Song',
        school: '',
      });
    });
  });

  it('shows logged-in fundraising screen even when profile fetch fails', async () => {
    mockUseAuth.mockReturnValue({
      user: { uid: 'uid-2', email: 'donor@example.com' },
      loading: false,
      logout: jest.fn(),
    });
    mockGetUserProfile.mockRejectedValue(new Error('network error'));

    render(<HomeScreen />);

    expect(await screen.findByText('Fundraising')).toBeTruthy();
    expect(screen.getByText('+ Start a Fundraising')).toBeTruthy();
  });
});
