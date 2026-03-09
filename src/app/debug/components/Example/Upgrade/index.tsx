import { getLitActionIpfsCid, litActionContext, mintPersonalPKP, SELECTED_LIT_NETWORK } from "@/lib/lit";
import { getLitClient } from "@/lib/lit/providers";
import { useCustomAuthSessionSigs } from "@/hooks/useAuthContext";
import { log } from "@/lib/utils";
import { AuthMethod, IRelayPKP } from "@lit-protocol/types";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { LitActionResource } from "@lit-protocol/auth-helpers";
import { AUTH_METHOD_SCOPE, AUTH_METHOD_TYPE, LIT_ABILITY } from "@lit-protocol/constants";
import { LitPKPResource } from "@lit-protocol/auth-helpers";

import { getPersonalTransactionIpfsId, getUpdateWalletIpfsId } from "@/lib/lit/ipfs-id-env";
import { litActionCodeForCommonUpgradableProxy } from "@/lib/lit-action-code/common-upgradable-proxy.lit";

export function Upgrade({
  authMethod,
  actionPkp,
}: {
  authMethod: AuthMethod;
  actionPkp: IRelayPKP | null;
}) {
  const [isMinting, setIsMinting] = useState(false);
  const [isUpgrading, setIsUpgrading] = useState(false);
  const getCustomAuthSessionSigs = useCustomAuthSessionSigs();

  // Handle mint button click
  const handleMint = async () => {
    if (!authMethod) return;

    try {
      setIsMinting(true);
    } catch (error) {
      console.error("Error minting personal PKP:", error);
    } finally {
      setIsMinting(false);
    }
  };

  // Handle upgrade button click (empty implementation for now)
  const handleUpgrade = async () => {
    if (!authMethod) return;

    try {
      setIsUpgrading(true);

      const sessionSigs = await getCustomAuthSessionSigs();

      if (!sessionSigs) {
        log('Failed to get session signatures');
        return;
      }
      log('sessionSigs', sessionSigs)

      const ipfsIdHex = await getUpdateWalletIpfsId('hex')

      const litClient = await getLitClient();
      const response = await litClient.executeJs({
        code: litActionCodeForCommonUpgradableProxy,
        authContext: sessionSigs,
        jsParams: {
          publicKey: actionPkp!.publicKey,
          litDatilNetwork: SELECTED_LIT_NETWORK,
          litActionContext,
          // authMethodMetadata: {
          //   addOrRemove: 'remove',
          //   keyType: 2,
          //   authMethodType: AUTH_METHOD_TYPE.LitAction,
          //   authMethodId: ipfsIdHex,
          //   authMethodPubkey: '0x',
          //   // permittedScopes: [AUTH_METHOD_SCOPE.NoPermissions],
          // }
          authMethodMetadata: {
            addOrRemove: 'add',
            keyType: 2,
            authMethodType: AUTH_METHOD_TYPE.LitAction,
            authMethodId: ipfsIdHex,
            authMethodPubkey: '0x',
            permittedScopes: [AUTH_METHOD_SCOPE.SignAnything],
          }
        },
      });
      log('response', response)
    } catch (error) {
      console.error("Error upgrading PKP:", error);
    } finally {
      setIsUpgrading(false);
    }
  };


  const handleCheckPermittedAuthmethods = async () => {
    try {
      log('handleCheckPermittedAuthmethods: LitContracts removed in v8. Use chainApi on the network module instead.');
    } catch (err) {
      log('err', err);
    }
  }

  const handleRemoveLitAction = async () => {
    try {
      const sessionSigs = await getCustomAuthSessionSigs();

      if (!sessionSigs) {
        log('Failed to get session signatures');
        return;
      }
      log('sessionSigs', sessionSigs)

      const litClient = await getLitClient();
      const response = await litClient.executeJs({
        code: litActionCodeForCommonUpgradableProxy,
        authContext: sessionSigs,
        jsParams: {
          publicKey: actionPkp!.publicKey,
          litDatilNetwork: SELECTED_LIT_NETWORK,
          litActionContext,
          authMethodMetadata: {
            addOrRemove: 'remove',
            keyType: 2,
            authMethodType: AUTH_METHOD_TYPE.LitAction,
            authMethodId: '0x12207c77cc36cbed78a0cbad49516cc7bdfe6b7391be0ff8c55f8df69c099e24d31f',
            authMethodPubkey: '0x',
            // permittedScopes: [AUTH_METHOD_SCOPE.NoPermissions],
          }
        },
      });
      log('response', response)
    } catch (error) {
      console.error("Error upgrading PKP:", error);
    } finally {
      setIsUpgrading(false);
    }
  }

  return (
    <div className="space-y-6 p-4 border rounded-lg">
      <h2 className="text-xl font-semibold">PKP Management</h2>

      <div className="space-y-2">
        <h3 className="text-sm font-medium">Current PKPs</h3>
        <div className="text-sm">
          <p>Action PKP: {actionPkp ? actionPkp.ethAddress : 'None'}</p>
        </div>
      </div>

      <div className="flex gap-4">
        <Button
          onClick={handleMint}
          disabled={isMinting}
          className="flex-1"
        >
          {isMinting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Mint Personal PKP
        </Button>
        <Button
          onClick={handleUpgrade}
          disabled={isUpgrading || !actionPkp}
          variant="outline"
          className="flex-1"
        >
          {isUpgrading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Upgrade PKP
        </Button>
        <Button
          onClick={handleRemoveLitAction}
          variant="outline"
          className="flex-1"
        >
          {isUpgrading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Remove Lit Action
        </Button>
        <Button
          onClick={handleCheckPermittedAuthmethods}
          disabled={!actionPkp}
          variant="outline"
          className="flex-1"
        >
          Check Permitted Authmethods
        </Button>
      </div>
    </div>
  )
}
