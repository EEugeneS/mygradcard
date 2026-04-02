import { reserveShareSlug } from '@/services/card';

const mockRunTransaction = jest.fn();
const mockDoc = jest.fn();

jest.mock('@/lib/firebase', () => ({
  db: {},
}));

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  doc: (...args: unknown[]) => mockDoc(...args),
  getDoc: jest.fn(),
  getDocs: jest.fn(),
  query: jest.fn(),
  runTransaction: (...args: unknown[]) => mockRunTransaction(...args),
  serverTimestamp: jest.fn(() => ({ _ts: true })),
  setDoc: jest.fn(),
  updateDoc: jest.fn(),
  where: jest.fn(),
  deleteDoc: jest.fn(),
}));

describe('reserveShareSlug retry behavior', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDoc.mockReturnValue({ id: 'slug-ref' });
  });

  it('retries when first attempt has slug collision and succeeds on next attempt', async () => {
    mockRunTransaction
      .mockRejectedValueOnce(new Error('slug-collision'))
      .mockResolvedValueOnce(undefined);

    const slug = await reserveShareSlug({
      cardId: 'card-1',
      ownerUid: 'uid-1',
      retryCount: 3,
    });

    expect(typeof slug).toBe('string');
    expect(slug.length).toBe(8);
    expect(mockRunTransaction).toHaveBeenCalledTimes(2);
  });
});
