import { db } from "../lib/firebase";
import {
	collection,
	doc,
	DocumentData,
	DocumentSnapshot,
	getDoc,
	getDocs,
	orderBy,
	query,
	runTransaction,
	serverTimestamp,
	setDoc,
	updateDoc,
	where,
} from "firebase/firestore";
import {
	AttachCardMediaInput,
	Card,
	CardMediaType,
	CreateCardDraftInput,
	PublishCardInput,
} from "../types/card";

const CARDS_COLLECTION = "cards";
const CARD_SLUGS_COLLECTION = "cardSlugs";
const DEFAULT_SLUG_RETRY_COUNT = 5;
const DEFAULT_SLUG_LENGTH = 8;

function mapCard(snapshot: DocumentSnapshot<DocumentData>): Card {
	const data = snapshot.data();
	if (!data) {
		throw new Error("Card not found.");
	}

	return {
		id: snapshot.id,
		ownerUid: data.ownerUid,
		title: data.title ?? "",
		message: data.message ?? "",
		mediaType: data.mediaType as CardMediaType,
		mediaUrl: data.mediaUrl ?? "",
		mediaPath: data.mediaPath ?? "",
		shareSlug: data.shareSlug ?? "",
		status: data.status,
		createdAt: data.createdAt,
		updatedAt: data.updatedAt,
		publishedAt: data.publishedAt ?? null,
	};
}

function generateSlug(length = DEFAULT_SLUG_LENGTH): string {
	const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
	let slug = "";

	for (let i = 0; i < length; i += 1) {
		const index = Math.floor(Math.random() * alphabet.length);
		slug += alphabet[index];
	}

	return slug;
}

function assertNonEmpty(value: string, fieldName: string) {
	if (!value.trim()) {
		throw new Error(`${fieldName} is required.`);
	}
}

/**
 * Create a new draft card.
 */
export async function createCardDraft(input: CreateCardDraftInput): Promise<Card> {
	assertNonEmpty(input.ownerUid, "ownerUid");
	assertNonEmpty(input.message, "message");

	const cardsRef = collection(db, CARDS_COLLECTION);
	const cardRef = doc(cardsRef);

	const payload = {
		ownerUid: input.ownerUid.trim(),
		title: input.title.trim(),
		message: input.message.trim(),
		mediaType: "image",
		mediaUrl: "",
		mediaPath: "",
		shareSlug: "",
		status: "draft",
		createdAt: serverTimestamp(),
		updatedAt: serverTimestamp(),
		publishedAt: null,
	};

	try {
		await setDoc(cardRef, payload);
		const created = await getDoc(cardRef);
		return mapCard(created);
	} catch (error) {
		const fbError = error as any;
		throw new Error(fbError?.message || "Failed to create card draft. Please try again.");
	}
}

/**
 * Attach uploaded media metadata to a card.
 */
export async function attachCardMedia(input: AttachCardMediaInput): Promise<Card> {
	assertNonEmpty(input.cardId, "cardId");
	assertNonEmpty(input.mediaUrl, "mediaUrl");
	assertNonEmpty(input.mediaPath, "mediaPath");

	const cardRef = doc(db, CARDS_COLLECTION, input.cardId);

	try {
		await updateDoc(cardRef, {
			mediaType: input.mediaType,
			mediaUrl: input.mediaUrl.trim(),
			mediaPath: input.mediaPath.trim(),
			updatedAt: serverTimestamp(),
		});

		const updated = await getDoc(cardRef);
		return mapCard(updated);
	} catch (error) {
		const fbError = error as any;
		throw new Error(fbError?.message || "Failed to attach card media. Please try again.");
	}
}

/**
 * Reserve a globally unique share slug by writing cardSlugs/{slug} in a transaction.
 */
export async function reserveShareSlug(params: {
	cardId: string;
	ownerUid: string;
	retryCount?: number;
}): Promise<string> {
	assertNonEmpty(params.cardId, "cardId");
	assertNonEmpty(params.ownerUid, "ownerUid");

	const retryCount = params.retryCount ?? DEFAULT_SLUG_RETRY_COUNT;

	for (let attempt = 0; attempt < retryCount; attempt += 1) {
		const slug = generateSlug();

		try {
			await runTransaction(db, async (transaction) => {
				const slugRef = doc(db, CARD_SLUGS_COLLECTION, slug);
				const slugDoc = await transaction.get(slugRef);

				if (slugDoc.exists()) {
					throw new Error("slug-collision");
				}

				transaction.set(slugRef, {
					cardId: params.cardId,
					ownerUid: params.ownerUid,
					createdAt: serverTimestamp(),
				});
			});

			return slug;
		} catch (error) {
			const fbError = error as any;
			if (fbError?.message === "slug-collision") {
				continue;
			}
			throw new Error(fbError?.message || "Failed to reserve share slug. Please try again.");
		}
	}

	throw new Error("Failed to reserve a unique share slug after retries. Please try again.");
}

/**
 * Publish a draft card. This enforces the draft -> published transition.
 */
export async function publishCard(input: PublishCardInput): Promise<Card> {
	assertNonEmpty(input.cardId, "cardId");
	assertNonEmpty(input.shareSlug, "shareSlug");

	const cardRef = doc(db, CARDS_COLLECTION, input.cardId);

	try {
		const cardSnapshot = await getDoc(cardRef);
		if (!cardSnapshot.exists()) {
			throw new Error("Card not found.");
		}

		const card = mapCard(cardSnapshot);

		if (card.status !== "draft") {
			throw new Error("Only draft cards can be published.");
		}

		if (!card.message.trim()) {
			throw new Error("message is required before publish.");
		}

		if (!card.mediaUrl.trim() || !card.mediaPath.trim()) {
			throw new Error("media must be attached before publish.");
		}

		await updateDoc(cardRef, {
			shareSlug: input.shareSlug.trim(),
			status: "published",
			publishedAt: serverTimestamp(),
			updatedAt: serverTimestamp(),
		});

		const updated = await getDoc(cardRef);
		return mapCard(updated);
	} catch (error) {
		const fbError = error as any;
		throw new Error(fbError?.message || "Failed to publish card. Please try again.");
	}
}

/**
 * List cards owned by a user, newest first.
 */
export async function getMyCards(ownerUid: string): Promise<Card[]> {
	assertNonEmpty(ownerUid, "ownerUid");

	try {
		const cardsQuery = query(
			collection(db, CARDS_COLLECTION),
			where("ownerUid", "==", ownerUid.trim()),
			orderBy("createdAt", "desc")
		);

		const snapshots = await getDocs(cardsQuery);
		return snapshots.docs.map((snapshot) => mapCard(snapshot));
	} catch (error) {
		const fbError = error as any;
		throw new Error(fbError?.message || "Failed to fetch cards. Please try again.");
	}
}

