import { storage } from "../lib/firebase";
import { ref, getDownloadURL, uploadBytes } from "firebase/storage";

async function uriToBlob(uri: string): Promise<Blob> {
  const response = await fetch(uri);
  return await response.blob();
}

/**
 * Upload profile image to Firebase Storage
 * Converts URI to Blob and uploads to users/{uid}/profile.jpg
 * @returns Download URL for the uploaded image
 */
export async function uploadProfileImage(params: {
  uid: string;
  imageUri: string;
}): Promise<string> {
  const { uid, imageUri } = params;

  try {
    const blob = await uriToBlob(imageUri);
    const imageRef = ref(storage, `users/${uid}/profile.jpg`);

    await uploadBytes(imageRef, blob, { contentType: blob.type });

    const downloadURL = await getDownloadURL(imageRef);
    return downloadURL;
  } catch (error) {
    throw new Error(
      error instanceof Error
        ? error.message
        : "Failed to upload image. Please try again."
    );
  }
}

/**
 * Upload card media (image or video) to Firebase Storage
 * @returns Download URL for the uploaded media
 */
export async function uploadCardMedia(params: {
  uid: string;
  cardId: string;
  mediaUri: string;
}): Promise<string> {
  const { uid, cardId, mediaUri } = params;

  try {
    const blob = await uriToBlob(mediaUri);
    const extension = mediaUri.split(".").pop() || "jpg";
    const mediaRef = ref(
      storage,
      `users/${uid}/cards/${cardId}/media.${extension}`
    );

    await uploadBytes(mediaRef, blob, { contentType: blob.type });

    const downloadURL = await getDownloadURL(mediaRef);
    return downloadURL;
  } catch (error) {
    throw new Error(
      error instanceof Error
        ? error.message
        : "Failed to upload media. Please try again."
    );
  }
}