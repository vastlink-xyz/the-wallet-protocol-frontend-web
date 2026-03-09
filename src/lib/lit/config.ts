import { decryptAndCombineIpfsId, multiProviderAuthIpfsId, securityVerificationIpfsId, updateWalletSettingsIpfsId } from './ipfs-id-env';

// Basic configuration
// export const DOMAIN = 'localhost';
// export const ORIGIN = `http://${DOMAIN}:3000`;
const ORIGIN = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
// Keep for backward compat (Upgrade/debug components reference it)
export const SELECTED_LIT_NETWORK = process.env.NEXT_PUBLIC_LIT_NETWORK ?? 'naga-dev';

/**
 * Returns the v8 Naga network module based on NEXT_PUBLIC_LIT_NETWORK env var.
 * Supports both v8 names (naga-dev, naga-test, naga) and legacy v7 aliases (datil-dev, datil-test, datil).
 * Called lazily to avoid importing server-incompatible modules at module init.
 */
export async function getSelectedLitNetwork() {
  const env = process.env.NEXT_PUBLIC_LIT_NETWORK;
  if (env === 'naga-test' || env === 'datil-test') {
    const { nagaTest } = await import('@lit-protocol/networks');
    return nagaTest;
  }
  if (env === 'naga' || env === 'datil') {
    const { naga } = await import('@lit-protocol/networks');
    return naga;
  }
  // Default to nagaDev (naga-dev / datil-dev)
  const { nagaDev } = await import('@lit-protocol/networks');
  return nagaDev;
}

// Auth redirect URLs
export const GOOGLE_SIGNIN_REDIRECT = ORIGIN + '/auth/google-callback';
export const STYTCH_SIGNIN_REDIRECT = ORIGIN + '/auth/stytch-callback';

// Auth storage keys - each provider has its own storage key
export const AUTH_METHOD_STORAGE_KEY = 'vastbase-auth'

export const litActionContext = {
  apiBaseUrl: process.env.NEXT_PUBLIC_BASE_URL_FOR_LIT_ACTION,
  litNetwork: SELECTED_LIT_NETWORK,
  // IPFS IDs
  multiProviderAuthIpfsId,
  securityVerificationIpfsId,
  decryptAndCombineIpfsId,
  updateWalletSettingsIpfsId,
}
