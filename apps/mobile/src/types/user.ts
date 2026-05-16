export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  school: string;
  photoUrl: string;
  acceptedTerms: boolean;
  onboardingCompleted?: boolean;
  onboardingCardCompleted?: boolean;
  onboardingStep?: 1 | 2 | 3 | 4 | 5;
  onboardingCardId?: string;
  campaignMessagesSent?: number;
  campaignEmailsSent?: number;
  referralCode?: string;
  referredByAffiliateCode?: string;
  referredAt?: any;
  referralSourceUrl?: string;
  stripeAccountId?: string;
  stripeAccountType?: string;
  stripeChargesEnabled?: boolean;
  stripePayoutsEnabled?: boolean;
  stripeDetailsSubmitted?: boolean;
  stripeRequirementsCurrentlyDue?: string[];
  stripeRequirementsEventuallyDue?: string[];
  stripeAccountUpdatedAt?: string;
  createdAt: any;
  updatedAt: any;
}

export interface PayoutProfile {
  uid: string;
  name: string;
  routingNumber: string;
  accountNumber: string;
  updatedAt: any;
  createdAt?: any;
}

export class AuthError extends Error {
  constructor(public code: string, message: string) {
    super(message);
    this.name = 'AuthError';
  }
}

export const AUTH_ERROR_MESSAGES: Record<string, string> = {
  'auth/email-already-in-use': 'This email is already registered.',
  'auth/weak-password': 'Password must be at least 6 characters.',
  'auth/invalid-email': 'Invalid email format.',
  'auth/user-not-found': 'User not found.',
  'auth/wrong-password': 'Incorrect password.',
  'auth/invalid-credential': 'Invalid email or password.',
  'auth/operation-not-allowed': 'Operation not allowed.',
  'auth/too-many-requests': 'Too many failed attempts. Please try again later.',
  'auth/requires-recent-login': 'Please sign in again before changing your password.',
  'auth/no-current-user': 'Please sign in again to continue.',
  'auth/missing-password': 'Current password is required.',
  'auth/missing-new-password': 'New password is required.',
};
