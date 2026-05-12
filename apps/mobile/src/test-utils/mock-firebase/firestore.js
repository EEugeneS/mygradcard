module.exports = {
  collection: () => ({}),
  doc: () => ({}),
  getDoc: () => ({}),
  getDocs: () => ({}),
  query: () => ({}),
  runTransaction: () => Promise.resolve(),
  serverTimestamp: () => ({ _ts: true }),
  setDoc: () => Promise.resolve(),
  updateDoc: () => Promise.resolve(),
  where: () => ({}),
  deleteDoc: () => Promise.resolve(),
};
