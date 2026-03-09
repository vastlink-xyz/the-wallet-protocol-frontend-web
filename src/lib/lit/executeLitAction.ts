import { getLitClient } from './providers';

/**
 * Execute a permanently bound Lit Action (identified only by IPFS ID).
 * In v8, accepts an `authContext` returned by `getMultiProviderAuthContext`.
 */
export async function executeSecuredLitAction({
  pkpPublicKey,
  litActionIpfsId,
  sessionSigs,
  jsParams,
}: {
  pkpPublicKey: string;
  litActionIpfsId: string;
  /** v8 auth context (or legacy sessionSigs for backward compat) */
  sessionSigs: any;
  jsParams: any;
}): Promise<any> {
  console.log(`Executing secured Lit Action: ${litActionIpfsId}`);
  console.log(pkpPublicKey);

  const litClient = await getLitClient();

  const response = await litClient.executeJs({
    ipfsId: litActionIpfsId,
    authContext: sessionSigs,
    jsParams,
  });

  return response;
}
