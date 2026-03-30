import { auth } from "../lib/firebase";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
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