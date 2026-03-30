module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '^@/global.css$': '<rootDir>/test/styleMock.js',
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@/assets/(.*)$': '<rootDir>/assets/$1',
    '\\.(css)$': '<rootDir>/test/styleMock.js',
  },
  testPathIgnorePatterns: ['/node_modules/', '/.expo/'],
};
