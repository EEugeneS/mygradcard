/* Centralized test helpers for mobile integration tests */
import type { User } from '@/hooks/use-auth';

export function setAuthMock(user: User | null, loading = false) {
  const mod = jest.requireMock('@/hooks/use-auth');
  if (mod && mod.useAuth) {
    mod.useAuth.mockReturnValue({ user, loading, logout: jest.fn() });
  }
}

export function setUserProfileMock(value: unknown) {
  const mod = jest.requireMock('@/services/user');
  if (mod && mod.getUserProfile) {
    mod.getUserProfile.mockResolvedValue(value);
  }
}

export function clearAllMocks() {
  jest.clearAllMocks();
}

export function setDefaultCardMocks() {
  // Provide reasonable defaults for card-related services
  const cardMod = jest.requireMock('@/services/card');
  const storageMod = jest.requireMock('@/services/storage');

  if (cardMod) {
    cardMod.createCardDraft = cardMod.createCardDraft || jest.fn();
    cardMod.updateCardDraftContent = cardMod.updateCardDraftContent || jest.fn();
    cardMod.attachCardMedia = cardMod.attachCardMedia || jest.fn();
    cardMod.reserveShareSlug = cardMod.reserveShareSlug || jest.fn();
    cardMod.publishCard = cardMod.publishCard || jest.fn();
    cardMod.getMyCards = cardMod.getMyCards || jest.fn().mockResolvedValue([]);
  }

  if (storageMod) {
    storageMod.uploadCardMedia = storageMod.uploadCardMedia || jest.fn();
  }
}

export default {
  setAuthMock,
  setUserProfileMock,
  clearAllMocks,
  setDefaultCardMocks,
};
