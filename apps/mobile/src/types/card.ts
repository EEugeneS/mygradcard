export type CardMediaType = 'image' | 'video';

export type CardStatus = 'draft' | 'active' | 'paused' | 'archived';

export interface Card {
    id: string;
    ownerUid: string;
    title: string;
    message: string;
    mediaType: CardMediaType;
    // Public URL used by client UI to render media directly.
    mediaUrl: string;
    // Storage object path used for replace/delete/maintenance operations.
    mediaPath: string;
    shareSlug: string;
    shareCount: number;
    messageShareCount?: number;
    emailShareCount?: number;
    status: CardStatus;
    createdAt: any;
    updatedAt: any;
    publishedAt: any | null;
}

export interface CreateCardDraftInput {
    ownerUid: string;
    title: string;
    message: string;
}

export interface AttachCardMediaInput {
    cardId: string;
    mediaType: CardMediaType;
    mediaUrl: string;
    mediaPath: string;
}

export interface PublishCardInput {
    cardId: string;
    shareSlug: string;
}
