import {
  createCardDraft,
  attachCardMedia,
  publishCard,
  reserveShareSlug,
} from '@/services/card';
import { uploadCardMedia } from '@/services/storage';

jest.mock('@/services/card');
jest.mock('@/services/storage');

const mockCreate = createCardDraft as jest.MockedFunction<typeof createCardDraft>;
const mockUpload = uploadCardMedia as jest.MockedFunction<typeof uploadCardMedia>;
const mockAttach = attachCardMedia as jest.MockedFunction<typeof attachCardMedia>;
const mockReserve = reserveShareSlug as jest.MockedFunction<typeof reserveShareSlug>;
const mockPublish = publishCard as jest.MockedFunction<typeof publishCard>;

describe('Card service flow (draft -> upload -> publish)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates draft, uploads media, reserves slug and publishes', async () => {
    mockCreate.mockResolvedValue({ id: 'card-1' } as any);
    mockUpload.mockResolvedValue('https://cdn.example.com/card.jpg');
    mockAttach.mockResolvedValue({ id: 'card-1', mediaUrl: 'https://cdn.example.com/card.jpg' } as any);
    mockReserve.mockResolvedValue('slug-123');
    mockPublish.mockResolvedValue({ id: 'card-1', status: 'active', shareSlug: 'slug-123' } as any);

    const draft = await createCardDraft({ ownerUid: 'uid-1', title: 'T', message: 'M' } as any);
    expect(mockCreate).toHaveBeenCalled();

    const mediaUrl = await uploadCardMedia({ uid: 'uid-1', cardId: draft.id, mediaUri: 'file:///tmp.jpg' } as any);
    expect(mockUpload).toHaveBeenCalled();

    const attached = await attachCardMedia({ cardId: draft.id, mediaType: 'image', mediaUrl, mediaPath: 'path' } as any);
    expect(mockAttach).toHaveBeenCalled();

    const slug = await reserveShareSlug({ cardId: draft.id, ownerUid: 'uid-1' } as any);
    expect(mockReserve).toHaveBeenCalled();

    const published = await publishCard({ cardId: draft.id, shareSlug: slug } as any);
    expect(mockPublish).toHaveBeenCalled();

    expect(published.shareSlug).toBe('slug-123');
  });
});
