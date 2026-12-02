/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/__tests__'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },
  collectCoverageFrom: [
    'utils/**/*.ts',
    '!utils/**/*.d.ts',
  ],
  testPathIgnorePatterns: ['/node_modules/', '/android/', '/dist/', '/coverage/'],
};
