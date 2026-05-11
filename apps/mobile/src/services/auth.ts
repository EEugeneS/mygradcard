import { auth } from "../lib/firebase";
import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  UserCredential,
} from "firebase/auth";
import { AuthError, AUTH_ERROR_MESSAGES } from "../types/user";

/**
 * Sign up with email and password
 * @throws AuthError with user-friendly message
 */
export async function signUpWithEmail(
  email: string,
  password: string
): Promise<UserCredential> {
  try {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    return result;
  } catch (error) {
    const fbError = error as any;
    const message =
      AUTH_ERROR_MESSAGES[fbError?.code] ||
      fbError?.message ||
      "Failed to create account. Please try again.";
    throw new AuthError(fbError?.code || "unknown", message);
  }
}

/**
 * Sign in with email and password
 * @throws AuthError with user-friendly message
 */
export async function loginWithEmail(
  email: string,
  password: string
): Promise<UserCredential> {
  try {
    const result = await signInWithEmailAndPassword(auth, email, password);
    return result;
  } catch (error) {
    const fbError = error as any;
    const message =
      AUTH_ERROR_MESSAGES[fbError?.code] ||
      fbError?.message ||
      "Login failed. Please check your credentials.";
    throw new AuthError(fbError?.code || "unknown", message);
  }
}

/**
 * Sign out current user
 * @throws AuthError if logout fails
 */
export async function logout(): Promise<void> {
  try {
    await signOut(auth);
  } catch (error) {
    const fbError = error as any;
    throw new AuthError(
      fbError?.code || "unknown",
      fbError?.message || "Failed to logout. Please try again."
    );
  }
}

/**
 * Update password for current user with re-authentication.
 * Requires current password for security-sensitive operation.
 */
export async function changePasswordWithCurrent(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  try {
    const user = auth.currentUser;
    if (!user || !user.email) {
      throw new AuthError("auth/no-current-user", "Please sign in again to update password.");
    }

    if (!currentPassword.trim()) {
      throw new AuthError("auth/missing-password", "Current password is required.");
    }

    if (!newPassword.trim()) {
      throw new AuthError("auth/missing-new-password", "New password is required.");
    }

    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPassword);
  } catch (error) {
    if (error instanceof AuthError) {
      throw error;
    }

    const fbError = error as any;
    const message =
      AUTH_ERROR_MESSAGES[fbError?.code] ||
      fbError?.message ||
      "Failed to update password. Please try again.";

    throw new AuthError(fbError?.code || "unknown", message);
  }
}