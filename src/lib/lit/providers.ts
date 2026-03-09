import { createLitClient } from '@lit-protocol/lit-client';
import { createAuthManager, storagePlugins } from '@lit-protocol/auth';
import { getSelectedLitNetwork } from './config';
import type { NagaLitClient } from '@lit-protocol/lit-client';

let _litClient: NagaLitClient | null = null;

/**
 * Returns a shared Lit v8 client instance, creating it lazily on first call.
 * Replaces the v7 `litNodeClient` singleton.
 */
export async function getLitClient(): Promise<NagaLitClient> {
  if (!_litClient) {
    const network = await getSelectedLitNetwork();
    _litClient = await createLitClient({ network });
  }
  return _litClient;
}

let _litAuthManager: ReturnType<typeof createAuthManager> | null = null;

/**
 * Returns a shared auth manager instance, creating it lazily on first call.
 * Lazy to avoid accessing localStorage during SSR.
 */
export function getLitAuthManager(): ReturnType<typeof createAuthManager> {
  if (!_litAuthManager) {
    _litAuthManager = createAuthManager({
      storage: storagePlugins.localStorage({
        appName: 'vastlink',
        networkName: process.env.NEXT_PUBLIC_LIT_NETWORK ?? 'naga-dev',
      }),
    });
  }
  return _litAuthManager;
}
