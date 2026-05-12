module.exports = {
  createUserWithEmailAndPassword: () => Promise.resolve({ user: { uid: 'uid-mock' } }),
  signInWithEmailAndPassword: () => Promise.resolve({ user: { uid: 'uid-mock' } }),
  signOut: () => Promise.resolve(),
  EmailAuthProvider: { credential: () => ({}) },
  reauthenticateWithCredential: () => Promise.resolve(),
  updatePassword: () => Promise.resolve(),
};
