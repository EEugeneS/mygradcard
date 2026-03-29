import { db } from "../lib/firebase";
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { UserProfile } from "../types/user";

/**
 * Create user profile in Firestore
 * Idempotent: if user already exists, fetches and returns existing profile
 * @returns Complete user profile
 */
export async function createUserProfile(params: {
  uid: string;
  email: string;
  acceptedTerms: boolean;
}): Promise<UserProfile> {
  const userRef = doc(db, "users", params.uid);

  try {
    // Check if user already exists (idempotent protection)
    const existingUser = await getDoc(userRef);
    if (existingUser.exists()) {
      return existingUser.data() as UserProfile;
    }

    // Create new user profile
    const newProfile = {
      uid: params.uid,
      email: params.email,
      name: "",
      school: "",
      photoUrl: "",
      acceptedTerms: params.acceptedTerms,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(userRef, newProfile);

    // Fetch and return the created profile with server timestamps resolved
    const snapshot = await getDoc(userRef);
    return snapshot.data() as UserProfile;
  } catch (error) {
    const fbError = error as any;
    throw new Error(
      fbError?.message || "Failed to create user profile. Please try again."
    );
  }
}

/**
 * Get user profile from Firestore
 * @returns User profile or null if not found
 */
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const userRef = doc(db, "users", uid);
    const snapshot = await getDoc(userRef);

    if (!snapshot.exists()) return null;
    return snapshot.data() as UserProfile;
  } catch (error) {
    const fbError = error as any;
    throw new Error(
      fbError?.message || "Failed to fetch user profile. Please try again."
    );
  }
}

/**
 * Update user profile in Firestore
 * @returns Updated user profile
 */
export async function updateUserProfile(params: {
  uid: string;
  name: string;
  school: string;
  photoUrl?: string;
}): Promise<UserProfile> {
  try {
    const userRef = doc(db, "users", params.uid);

    await updateDoc(userRef, {
      name: params.name,
      school: params.school,
      ...(params.photoUrl !== undefined ? { photoUrl: params.photoUrl } : {}),
      updatedAt: serverTimestamp(),
    });

    // Fetch and return updated profile
    const snapshot = await getDoc(userRef);
    return snapshot.data() as UserProfile;
  } catch (error) {
    const fbError = error as any;
    throw new Error(
      fbError?.message || "Failed to update user profile. Please try again."
    );
  }
}