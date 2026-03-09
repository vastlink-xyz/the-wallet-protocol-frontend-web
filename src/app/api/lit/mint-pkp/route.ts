import { NextRequest, NextResponse } from 'next/server';
import { AUTH_METHOD_SCOPE, AUTH_METHOD_TYPE } from '@lit-protocol/constants';
import { privateKeyToAccount } from 'viem/accounts';
import {
  getPersonalSignIpfsId,
  getPersonalTransactionIpfsId,
  getMultiProviderAuthIpfsId,
  getUpgradeIpfsId,
} from '@/lib/lit/ipfs-id-env';
import { generateUnifiedAuthMethodId, getVastbaseAuthMethodType } from '@/lib/lit/custom-auth';

/** Map numeric AUTH_METHOD_SCOPE values to the string literals expected by v8 chainApi. */
function scopeToString(scope: number): 'no-permissions' | 'sign-anything' | 'personal-sign' {
  if (scope === AUTH_METHOD_SCOPE.SignAnything) return 'sign-anything';
  if (scope === AUTH_METHOD_SCOPE.NoPermissions) return 'no-permissions';
  return 'personal-sign';
}

/**
 * Server-side PKP minting endpoint.
 *
 * In Lit v8 (Naga), on-chain PKP minting requires a payer wallet that covers gas.
 * This route holds the payer private key (LIT_PAYER_PRIVATE_KEY env var) and calls
 * the network module's chainApi.mintWithMultiAuths() directly.
 *
 * Supports two body shapes:
 *   - Personal PKP:   { userEmail, providerType } – generates standard auth methods
 *   - Multisig PKP:   { options: { permittedAuthMethodTypes, permittedAuthMethodIds, permittedAuthMethodScopes, ... } }
 *
 * Required env var: LIT_PAYER_PRIVATE_KEY (hex private key without 0x prefix)
 */
export async function POST(request: NextRequest) {
  try {
    const payerPrivateKey = process.env.LIT_PAYER_PRIVATE_KEY;
    if (!payerPrivateKey) {
      return NextResponse.json(
        { error: 'Server not configured for PKP minting (missing LIT_PAYER_PRIVATE_KEY)' },
        { status: 500 }
      );
    }

    const body = await request.json();

    let authMethodTypes: (number | bigint)[];
    let authMethodIds: string[];
    let authMethodScopes: ('no-permissions' | 'sign-anything' | 'personal-sign')[][];

    if (body.options) {
      // Multisig PKP: caller supplies auth method arrays directly (v7-style params)
      const opts = body.options;
      authMethodTypes = opts.permittedAuthMethodTypes ?? [];
      authMethodIds = opts.permittedAuthMethodIds ?? [];
      // Convert numeric scope arrays to string arrays
      authMethodScopes = (opts.permittedAuthMethodScopes ?? []).map(
        (scopeArr: number[]) => scopeArr.map(scopeToString)
      );
    } else {
      // Personal PKP: generate standard auth methods from userEmail + providerType
      const { userEmail } = body;

      // Get IPFS IDs for the auth methods
      const personalSignIpfsIdHex = await getPersonalSignIpfsId('hex');
      const personalTransactionIpfsIdHex = await getPersonalTransactionIpfsId('hex');
      const multiProviderAuthIpfsIdHex = await getMultiProviderAuthIpfsId('hex');

      // Generate custom auth method details
      const customAuthMethodType = getVastbaseAuthMethodType();
      const customAuthMethodId = generateUnifiedAuthMethodId(userEmail);

      authMethodTypes = [
        AUTH_METHOD_TYPE.LitAction,
        AUTH_METHOD_TYPE.LitAction,
        AUTH_METHOD_TYPE.LitAction,
        customAuthMethodType,
      ];

      authMethodIds = [
        personalSignIpfsIdHex,
        personalTransactionIpfsIdHex,
        multiProviderAuthIpfsIdHex,
        customAuthMethodId,
      ];

      authMethodScopes = [
        ['sign-anything'],
        ['sign-anything'],
        ['personal-sign'],
        ['personal-sign'],
      ];

      if (process.env.NEXT_PUBLIC_ENV === 'dev') {
        const upgradeIpfsIdHex = await getUpgradeIpfsId('hex');
        authMethodTypes.push(AUTH_METHOD_TYPE.LitAction);
        authMethodIds.push(upgradeIpfsIdHex);
        authMethodScopes.push(['sign-anything']);
      }
    }

    // Create the payer viem account
    const privateKey = (payerPrivateKey.startsWith('0x') ? payerPrivateKey : `0x${payerPrivateKey}`) as `0x${string}`;
    const account = privateKeyToAccount(privateKey);

    // Import the correct network module based on env
    const env = process.env.NEXT_PUBLIC_LIT_NETWORK;
    let networkModule: any;
    if (env === 'datil-test') {
      const { nagaTest } = await import('@lit-protocol/networks');
      networkModule = nagaTest;
    } else if (env === 'datil') {
      const { naga } = await import('@lit-protocol/networks');
      networkModule = naga;
    } else {
      const { nagaDev } = await import('@lit-protocol/networks');
      networkModule = nagaDev;
    }

    // Mint PKP with multiple auth methods
    const result = await networkModule.chainApi.mintWithMultiAuths({
      account,
      authMethodIds,
      authMethodTypes,
      authMethodScopes,
      addPkpEthAddressAsPermittedAddress: true,
      sendPkpToItself: true,
    });

    const pkpData = result?.data;
    if (!pkpData) {
      throw new Error('Minting returned no PKP data');
    }

    const pkp = {
      tokenId: pkpData.tokenId?.toString?.() ?? pkpData.tokenId,
      publicKey: pkpData.pubkey ?? pkpData.publicKey,
      ethAddress: pkpData.ethAddress,
    };

    return NextResponse.json({ pkp });
  } catch (error) {
    console.error('PKP minting error:', error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
