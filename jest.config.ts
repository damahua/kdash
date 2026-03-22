import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  extensionsToTreatAsEsm: ['.ts', '.tsx'],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { useESM: true, tsconfig: 'tsconfig.json' }],
  },
  transformIgnorePatterns: [
    '/node_modules/(?!(ink|ink-testing-library|ink-text-input|@ink|chalk|ansi-styles|strip-ansi|ansi-regex|wrap-ansi|is-fullwidth-code-point|string-width|widest-line|yoga-layout-prebuilt|cli-cursor|restore-cursor|onetime|signal-exit|term-size|type-fest|slice-ansi|code-excerpt|arrify|indent-string))',
  ],
  testMatch: ['<rootDir>/tests/**/*.test.{ts,tsx}'],
};

export default config;
