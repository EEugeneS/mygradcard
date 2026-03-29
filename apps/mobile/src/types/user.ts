export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  school: string;
  photoUrl: string;
  acceptedTerms: boolean;
  createdAt: any;
  updatedAt: any;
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
};
