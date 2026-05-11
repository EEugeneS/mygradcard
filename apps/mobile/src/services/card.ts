import { db } from "../lib/firebase";
import {
	collection,
	doc,
	DocumentData,
	DocumentSnapshot,
	deleteDoc,
	getDoc,
	getDocs,
	increment,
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
	CardStatus,
	CreateCardDraftInput,
	PublishCardInput,
} from "../types/card";

const CARDS_COLLECTION = "cards";
const CARD_SLUGS_COLLECTION = "cardSlugs";
const DEFAULT_SLUG_RETRY_COUNT = 5;
const DEFAULT_SLUG_LENGTH = 8;

const CARD_STATUS_TRANSITIONS: Record<CardStatus, CardStatus[]> = {
	draft: ["active"],
	active: ["paused", "archived"],
	paused: ["active", "archived"],
	archived: ["paused"],
};

function normalizeCardStatus(rawStatus: unknown): CardStatus {
	if (rawStatus === "draft" || rawStatus === "active" || rawStatus === "paused" || rawStatus === "archived") {
		return rawStatus;
	}

	// Backward-compat for existing docs written before status rename.
	if (rawStatus === "published") {
		return "active";
	}

	return "draft";
}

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
		shareCount: data.shareCount ?? 0,
		messageShareCount: data.messageShareCount ?? 0,
		emailShareCount: data.emailShareCount ?? 0,
		status: normalizeCardStatus(data.status),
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
		shareCount: 0,
		messageShareCount: 0,
		emailShareCount: 0,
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
 * Fetch a single card by id.
 */
export async function getCardById(cardId: string): Promise<Card> {
	assertNonEmpty(cardId, "cardId");

	try {
		const snapshot = await getDoc(doc(db, CARDS_COLLECTION, cardId));
		if (!snapshot.exists()) {
			throw new Error("Card not found.");
		}

		return mapCard(snapshot);
	} catch (error) {
		const fbError = error as any;
		throw new Error(fbError?.message || "Failed to fetch card. Please try again.");
	}
}

/**
 * Update card content without changing its slug or share count.
 */
export async function updateCardContent(params: {
	cardId: string;
	title: string;
	message: string;
}): Promise<Card> {
	assertNonEmpty(params.cardId, "cardId");
	assertNonEmpty(params.message, "message");

	const cardRef = doc(db, CARDS_COLLECTION, params.cardId);

	try {
		const snapshot = await getDoc(cardRef);
		if (!snapshot.exists()) {
			throw new Error("Card not found.");
		}

		const card = mapCard(snapshot);
		if (card.status === "archived") {
			throw new Error("Archived cards cannot be edited.");
		}

		await updateDoc(cardRef, {
			title: params.title.trim(),
			message: params.message.trim(),
			updatedAt: serverTimestamp(),
		});

		const updated = await getDoc(cardRef);
		return mapCard(updated);
	} catch (error) {
		const fbError = error as any;
		throw new Error(fbError?.message || "Failed to update card. Please try again.");
	}
}

/**
 * Update draft card content (title/message). Only draft cards are editable.
 */
export async function updateCardDraftContent(params: {
	cardId: string;
	title: string;
	message: string;
}): Promise<Card> {
	assertNonEmpty(params.cardId, "cardId");
	assertNonEmpty(params.message, "message");

	const cardRef = doc(db, CARDS_COLLECTION, params.cardId);

	try {
		const snapshot = await getDoc(cardRef);
		if (!snapshot.exists()) {
			throw new Error("Card not found.");
		}

		const card = mapCard(snapshot);
		if (card.status !== "draft") {
			throw new Error("Only draft cards can be edited.");
		}

		await updateDoc(cardRef, {
			title: params.title.trim(),
			message: params.message.trim(),
			updatedAt: serverTimestamp(),
		});

		const updated = await getDoc(cardRef);
		return mapCard(updated);
	} catch (error) {
		const fbError = error as any;
		throw new Error(fbError?.message || "Failed to update card draft. Please try again.");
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
 * Publish a draft card. This enforces the draft -> active transition.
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
			status: "active",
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

async function transitionCardStatus(cardId: string, toStatus: CardStatus): Promise<Card> {
	assertNonEmpty(cardId, "cardId");

	const cardRef = doc(db, CARDS_COLLECTION, cardId);

	try {
		const snapshot = await getDoc(cardRef);
		if (!snapshot.exists()) {
			throw new Error("Card not found.");
		}

		const card = mapCard(snapshot);
		const allowedTransitions = CARD_STATUS_TRANSITIONS[card.status] ?? [];
		if (!allowedTransitions.includes(toStatus)) {
			throw new Error(`Invalid card status transition: ${card.status} -> ${toStatus}.`);
		}

		await updateDoc(cardRef, {
			status: toStatus,
			updatedAt: serverTimestamp(),
		});

		const updated = await getDoc(cardRef);
		return mapCard(updated);
	} catch (error) {
		const fbError = error as any;
		throw new Error(fbError?.message || "Failed to update card status. Please try again.");
	}
}

export async function pauseCard(cardId: string): Promise<Card> {
	return transitionCardStatus(cardId, "paused");
}

export async function resumeCard(cardId: string): Promise<Card> {
	return transitionCardStatus(cardId, "active");
}

export async function archiveCard(cardId: string): Promise<Card> {
	return transitionCardStatus(cardId, "archived");
}

export async function restoreArchivedCard(cardId: string): Promise<Card> {
	return transitionCardStatus(cardId, "paused");
}

/**
 * List cards owned by a user, newest first.
 */
export async function getMyCards(ownerUid: string): Promise<Card[]> {
	assertNonEmpty(ownerUid, "ownerUid");

	try {
		const cardsQuery = query(collection(db, CARDS_COLLECTION), where("ownerUid", "==", ownerUid.trim()));

		const snapshots = await getDocs(cardsQuery);
		const cards = snapshots.docs.map((snapshot) => mapCard(snapshot));
		return cards.sort((a, b) => {
			const aDate = a.createdAt?.toDate?.() as Date | undefined;
			const bDate = b.createdAt?.toDate?.() as Date | undefined;
			const aMs = aDate instanceof Date ? aDate.getTime() : 0;
			const bMs = bDate instanceof Date ? bDate.getTime() : 0;
			return bMs - aMs;
		});
	} catch (error) {
		const fbError = error as any;
		if (typeof fbError?.message === "string" && fbError.message.includes("requires an index")) {
			throw new Error("Cards are saved, but list sorting index is not ready. Continue creating cards for now.");
		}
		throw new Error(fbError?.message || "Failed to fetch cards. Please try again.");
	}
}

/**
 * Delete a card and its reserved slug document (if exists).
 */
export async function deleteCard(cardId: string): Promise<void> {
	assertNonEmpty(cardId, "cardId");

	const cardRef = doc(db, CARDS_COLLECTION, cardId);

	try {
		const snapshot = await getDoc(cardRef);
		if (!snapshot.exists()) {
			return;
		}

		const card = mapCard(snapshot);
		if (card.status === "active" || card.status === "paused") {
			throw new Error("Only draft or archived cards can be deleted. Archive active cards first.");
		}

		if (card.shareSlug) {
			await deleteDoc(doc(db, CARD_SLUGS_COLLECTION, card.shareSlug));
		}

		await deleteDoc(cardRef);
	} catch (error) {
		const fbError = error as any;
		throw new Error(fbError?.message || "Failed to delete card. Please try again.");
	}
}

/**
 * Record a share event for a card by incrementing shareCount.
 */
export async function recordCardShare(cardId: string): Promise<void> {
	assertNonEmpty(cardId, "cardId");

	const cardRef = doc(db, CARDS_COLLECTION, cardId);

	try {
		await updateDoc(cardRef, {
			messageShareCount: increment(1),
			shareCount: increment(1),
			updatedAt: serverTimestamp(),
		});
	} catch (error) {
		const fbError = error as any;
		// Log but don't throw - share tracking should not block the user flow
		console.warn("Failed to record share:", fbError?.message);
	}
}

/**
 * Record email share events for a card by incrementing emailShareCount and shareCount.
 */
export async function recordCardEmailShare(cardId: string, count = 1): Promise<void> {
	assertNonEmpty(cardId, "cardId");

	const cardRef = doc(db, CARDS_COLLECTION, cardId);

	try {
		await updateDoc(cardRef, {
			emailShareCount: increment(count),
			shareCount: increment(count),
			updatedAt: serverTimestamp(),
		});
	} catch (error) {
		const fbError = error as any;
		console.warn('Failed to record email share:', fbError?.message);
	}
}
