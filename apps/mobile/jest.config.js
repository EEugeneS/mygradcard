module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '^@/global.css$': '<rootDir>/test/styleMock.js',
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@/assets/(.*)$': '<rootDir>/assets/$1',
    '\\.(css)$': '<rootDir>/test/styleMock.js',
    '^firebase/(.*)$': '<rootDir>/src/test-utils/mock-firebase/$1.js',
  },
  // Setup mocks before tests run (mock firebase lib to avoid ESM issues).
  setupFiles: ['<rootDir>/src/test-utils/jest.mocks.ts'],
  testPathIgnorePatterns: ['/node_modules/', '/.expo/'],
};
