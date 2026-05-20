import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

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
const onboardingRestoreStorageKey = 'mygradcard:onboarding-restore-active';

const localStorageMock = (() => {
  let store: Record<string, string> = {};

  return {
    clear: jest.fn(() => {
      store = {};
    }),
    getItem: jest.fn((key: string) => store[key] ?? null),
    removeItem: jest.fn((key: string) => {
      delete store[key];
    }),
    setItem: jest.fn((key: string, value: string) => {
      store[key] = value;
    }),
  };
})();

Object.defineProperty(window, 'localStorage', {
  configurable: true,
  value: localStorageMock,
});

const documentListeners = new Map<string, Set<() => void>>();
const windowListeners = new Map<string, Set<() => void>>();
const addListener = (listeners: Map<string, Set<() => void>>, type: string, listener: () => void) => {
  const currentListeners = listeners.get(type) ?? new Set<() => void>();
  currentListeners.add(listener);
  listeners.set(type, currentListeners);
};
const removeListener = (listeners: Map<string, Set<() => void>>, type: string, listener: () => void) => {
  listeners.get(type)?.delete(listener);
};
const dispatchListeners = (listeners: Map<string, Set<() => void>>, type: string) => {
  listeners.get(type)?.forEach((listener) => listener());
};

Object.defineProperty(global, 'document', {
  configurable: true,
  value: {
    visibilityState: 'visible',
    addEventListener: jest.fn((type: string, listener: () => void) => {
      addListener(documentListeners, type, listener);
    }),
    removeEventListener: jest.fn((type: string, listener: () => void) => {
      removeListener(documentListeners, type, listener);
    }),
    dispatchEvent: jest.fn((event: Event) => {
      dispatchListeners(documentListeners, event.type);
    }),
  },
});

Object.defineProperty(window, 'addEventListener', {
  configurable: true,
  value: jest.fn((type: string, listener: () => void) => {
    addListener(windowListeners, type, listener);
  }),
});

Object.defineProperty(window, 'removeEventListener', {
  configurable: true,
  value: jest.fn((type: string, listener: () => void) => {
    removeListener(windowListeners, type, listener);
  }),
});

Object.defineProperty(window, 'dispatchEvent', {
  configurable: true,
  value: jest.fn((event: Event) => {
    dispatchListeners(windowListeners, event.type);
    return true;
  }),
});

describe('HomeScreen auth integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
    documentListeners.clear();
    windowListeners.clear();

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
    window.localStorage.setItem(onboardingRestoreStorageKey, '1');
    mockUseAuth.mockReturnValue({
      user: null,
      loading: true,
      logout: jest.fn(),
    });

    render(<HomeScreen />);

    expect(await screen.findByText('Checking your session...')).toBeTruthy();
  });

  it('keeps onboarding on a restore screen while profile state reloads after returning from share', async () => {
    window.localStorage.setItem(onboardingRestoreStorageKey, '1');
    let resolveProfile: (value: any) => void = () => {};
    mockUseAuth.mockReturnValue({
      user: { uid: 'uid-1', email: 'creator@example.com', getIdToken: jest.fn() },
      loading: false,
      logout: jest.fn(),
    });
    mockGetUserProfile.mockReturnValue(
      new Promise((resolve) => {
        resolveProfile = resolve;
      })
    );

    render(<HomeScreen />);

    expect(await screen.findByText('Restoring your card setup...')).toBeTruthy();
    expect(screen.queryByText('Create Your Account')).toBeNull();

    resolveProfile({
      uid: 'uid-1',
      email: 'creator@example.com',
      name: 'Creator Name',
      school: 'UCSD',
      onboardingCompleted: false,
      onboardingCardCompleted: true,
      onboardingStep: 4,
      onboardingCardId: '',
    });

    expect(await screen.findByText('Send Message (0)')).toBeTruthy();
  });

  it('refreshes onboarding profile state when the web page resumes after sharing', async () => {
    window.localStorage.setItem(onboardingRestoreStorageKey, '1');
    mockUseAuth.mockReturnValue({
      user: { uid: 'uid-1', email: 'creator@example.com', getIdToken: jest.fn() },
      loading: false,
      logout: jest.fn(),
    });
    mockGetUserProfile.mockResolvedValue({
      uid: 'uid-1',
      email: 'creator@example.com',
      name: 'Creator Name',
      school: 'UCSD',
      onboardingCompleted: false,
      onboardingCardCompleted: true,
      onboardingStep: 4,
      onboardingCardId: '',
    });

    render(<HomeScreen />);

    expect(await screen.findByText('Send Message (0)')).toBeTruthy();
    expect(mockGetUserProfile).toHaveBeenCalledTimes(1);

    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    await waitFor(() => {
      expect(mockGetUserProfile).toHaveBeenCalledTimes(2);
    });

    act(() => {
      window.dispatchEvent(new Event('pageshow'));
    });

    await waitFor(() => {
      expect(mockGetUserProfile).toHaveBeenCalledTimes(3);
    });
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

  it('requires a profile image before continuing profile setup', async () => {
    render(<HomeScreen />);

    fireEvent.changeText(await screen.findByPlaceholderText('you@school.edu'), 'newuser@example.com');
    fireEvent.changeText(screen.getByPlaceholderText('••••••••'), 'secret123');
    fireEvent.press(screen.getByRole('checkbox'));
    fireEvent.press(screen.getByText('Create Account'));

    expect(await screen.findByText('Set Up Your Profile')).toBeTruthy();

    fireEvent.changeText(screen.getByPlaceholderText('John Doe'), 'Creator Name');
    fireEvent.changeText(screen.getByPlaceholderText('Stanford University'), 'UCI');
    fireEvent.press(screen.getByText('Continue'));

    expect(mockUpdateUserProfile).toHaveBeenCalledTimes(1);
    expect(mockUpdateUserProfile).not.toHaveBeenCalledWith(
      expect.objectContaining({
        uid: 'uid-1',
        onboardingStep: 3,
      })
    );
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
