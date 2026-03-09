import {
  AUTH_METHOD_SCOPE,
  AUTH_METHOD_TYPE,
  LIT_ABILITY,
} from '@lit-protocol/constants';
import {
  IRelayPKP,
} from '@lit-protocol/types';
import { log } from '@/lib/utils';
import { getMultiProviderAuthIpfsId, getPersonalTransactionIpfsId, getUpgradeIpfsId } from './ipfs-id-env';
import { getPersonalSignIpfsId } from './ipfs-id-env';
import { generateUnifiedAuthMethodId, getVastbaseAuthMethodType, AuthProviderType } from './custom-auth';
import { getLitAuthManager, getLitClient } from './providers';
import { litActionContext } from './config';

/**
 * Get all PKPs for the user
 * Note: This function is currently not implemented and returns empty array
 */
export async function getPKPs(): Promise<IRelayPKP[]> {
  return [];
}

/**
 * Mint a PKP with custom auth methods by calling the server-side API route.
 * In v8 Naga, on-chain PKP minting requires a payer wallet (private key) on the server.
 */
export async function mintPKP(options: any): Promise<IRelayPKP> {
  const response = await fetch('/api/lit/mint-pkp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ options }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: 'Mint failed' }));
    throw new Error(err.error || 'PKP minting failed');
  }

  const data = await response.json();
  if (!data.pkp) {
    throw new Error('PKP minting failed: no PKP in response');
  }
  return data.pkp as IRelayPKP;
}

/**
 * Mint the user's personal PKP with multiple auth methods (Lit Actions + custom auth).
 * Delegates to the server-side API route which holds the payer private key.
 */
export async function mintPersonalPKP({
  userEmail,
  providerType,
}: {
  userEmail: string;
  providerType: string;
}): Promise<IRelayPKP> {
  log('Starting custom auth PKP minting for:', { userEmail, providerType });

  const response = await fetch('/api/lit/mint-pkp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userEmail, providerType }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: 'Mint failed' }));
    throw new Error(err.error || 'PKP minting failed');
  }

  const data = await response.json();
  if (!data.pkp) {
    throw new Error('PKP minting failed: no PKP in response');
  }

  const newPKP = data.pkp as IRelayPKP;
  log('Custom auth PKP minted successfully:', {
    ethAddress: newPKP.ethAddress,
    tokenId: newPKP.tokenId,
    publicKeyLength: newPKP.publicKey?.length,
  });

  return newPKP;
}

/**
 * Create a v8 auth context for multi-provider custom authentication.
 * Replaces v7's `getMultiProviderSessionSigs` which returned a `SessionSigsMap`.
 *
 * The returned authContext can be passed directly to `litClient.executeJs({ authContext, ... })`.
 */
export async function getMultiProviderAuthContext({
  pkpPublicKey,
  pkpTokenId,
  accessToken,
  providerType,
  userEmail,
}: {
  pkpPublicKey: string;
  pkpTokenId: string;
  accessToken: string;
  providerType: AuthProviderType;
  userEmail: string;
}): Promise<any> {
  // Get the multi-provider auth Lit Action IPFS ID
  const multiProviderAuthIpfsId = await getMultiProviderAuthIpfsId('base58');
  log('Using multi-provider auth Lit Action:', multiProviderAuthIpfsId);

  const litClient = await getLitClient();

  const authContext = await getLitAuthManager().createCustomAuthContext({
    pkpPublicKey,
    authConfig: {
      resources: [
        [LIT_ABILITY.PKPSigning, '*'],
        [LIT_ABILITY.LitActionExecution, '*'],
      ],
      expiration: new Date(Date.now() + 1000 * 60 * 10).toISOString(),
    },
    litClient,
    customAuthParams: {
      litActionIpfsId: multiProviderAuthIpfsId,
      jsParams: {
        providerType,
        accessToken,
        userEmail,
        pkpTokenId,
        authMethodType: getVastbaseAuthMethodType(),
        litActionContext,
      },
    },
  });

  log('Auth context generated successfully');
  return authContext;
}

/**
 * Backward-compat alias: returns the v8 auth context.
 * Callers should pass the result as `authContext` (not `sessionSigs`) to `executeJs`.
 */
export async function getMultiProviderSessionSigs({
  pkpPublicKey,
  pkpTokenId,
  accessToken,
  providerType,
  userEmail,
}: {
  pkpPublicKey: string;
  pkpTokenId: string;
  accessToken: string;
  providerType: AuthProviderType;
  userEmail: string;
}): Promise<any> {
  return getMultiProviderAuthContext({
    pkpPublicKey,
    pkpTokenId,
    accessToken,
    providerType,
    userEmail,
  });
}
