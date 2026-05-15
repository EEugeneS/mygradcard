import { storage } from "../lib/firebase";
import { ref, getDownloadURL, uploadBytes } from "firebase/storage";
import { Platform } from "react-native";

async function uriToBlob(uri: string): Promise<Blob> {
  const response = await fetch(uri);
  return await response.blob();
}

async function normalizeWebImageBlob(blob: Blob): Promise<Blob> {
  if (
    Platform.OS !== "web" ||
    typeof document === "undefined" ||
    typeof Image === "undefined" ||
    !blob.type.startsWith("image/")
  ) {
    return blob;
  }

  const objectUrl = URL.createObjectURL(blob);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Failed to prepare image for upload."));
      element.src = objectUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth || image.width;
    canvas.height = image.naturalHeight || image.height;

    const context = canvas.getContext("2d");
    if (!context || !canvas.width || !canvas.height) {
      return blob;
    }

    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    return await new Promise<Blob>((resolve) => {
      canvas.toBlob(
        (normalized) => resolve(normalized || blob),
        blob.type.includes("png") || blob.type.includes("webp") ? blob.type : "image/jpeg",
        0.9
      );
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function getImageExtension(uri: string, contentType: string): string {
  const cleanUri = uri.split("?")[0] || "";
  const uriExtension = cleanUri.split(".").pop()?.toLowerCase();
  if (uriExtension && /^(jpe?g|png|webp)$/.test(uriExtension)) {
    return uriExtension === "jpeg" ? "jpg" : uriExtension;
  }

  if (contentType.includes("png")) {
    return "png";
  }

  if (contentType.includes("webp")) {
    return "webp";
  }

  return "jpg";
}

/**
 * Upload profile image to Firebase Storage
 * Converts URI to Blob and uploads to a unique users/{uid}/profile-{timestamp} image path
 * @returns Download URL for the uploaded image
 */
export async function uploadProfileImage(params: {
  uid: string;
  imageUri: string;
}): Promise<string> {
  const { uid, imageUri } = params;

  try {
    const blob = await normalizeWebImageBlob(await uriToBlob(imageUri));
    const extension = getImageExtension(imageUri, blob.type);
    const imageRef = ref(storage, `users/${uid}/profile-${Date.now()}.${extension}`);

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
