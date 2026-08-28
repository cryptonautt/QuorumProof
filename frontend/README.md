# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

## Service Worker & Offline Behavior

The application includes a service worker for improved resilience and offline experience. **Important: The service worker does NOT queue offline mutations for replay.**

**Actual offline capabilities:**
- GET requests are cached and served when the network is unavailable
- Cached API responses are returned when the network fails
- Online/offline status is tracked for UI purposes (see `useServiceWorker` hook)

**What does NOT work offline:**
- Creating or attesting credentials (POST/PUT requests)
- Any mutations (GDPR requests, revocations, etc.)
- These requests fail immediately when offline and are NOT queued

For future offline mutation support, see issue #1453.

## Testing Convention

All component tests are colocated with their components in `src/components/__tests__/`. This is the single source of truth for component test location. For other types of tests (hooks, context, pages), tests are placed in `__tests__/` directories alongside their corresponding source files:

- **Components**: `src/components/__tests__/ComponentName.test.tsx`
- **Hooks**: `src/hooks/__tests__/useHookName.test.ts`
- **Context**: `src/context/__tests__/ContextName.test.tsx`
- **Pages**: `src/pages/__tests__/PageName.test.tsx`

All test files must have corresponding implementation files, and test discovery is enforced through CI.

## Environment Setup

This application requires several environment variables to be configured for proper operation. Copy `.env.example` to `.env` and fill in the required values.

### Required Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_STELLAR_NETWORK` | Stellar network to connect to | `testnet` |
| `VITE_STELLAR_RPC_URL` | Soroban RPC endpoint URL | `https://soroban-testnet.stellar.org` |
| `VITE_CONTRACT_QUORUM_PROOF` | QuorumProof contract ID | `C...` |
| `VITE_CONTRACT_SBT_REGISTRY` | SBT Registry contract ID | `C...` |
| `VITE_CONTRACT_ZK_VERIFIER` | ZK Verifier contract ID | `C...` |

**Note:** All contract IDs should be the full Stellar contract addresses (starting with 'C').

The application will fail to start with a descriptive error message if any required environment variables are missing.

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy environment file:
   ```bash
   cp .env.example .env
   ```

3. Configure your environment variables in `.env`

4. Start the development server:
   ```bash
   npm run dev
   ```

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
