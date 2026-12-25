import {
  isConnected,
  requestAccess,
  getAddress,
  getNetwork,
  signTransaction,
} from '@stellar/freighter-api';
import { WalletProviderId, WalletSession } from './types';

function formatFreighterError(err: unknown, fallback: string): string {
  if (!err) return fallback;
  if (typeof err === 'string') return err;
  if (typeof err === 'object' && 'message' in err && typeof (err as { message?: unknown }).message === 'string') {
    return (err as { message: string }).message;
  }
  return fallback;
}

interface XBullSDKWindow {
  xBullSDK?: {
    connect: () => Promise<string>;
    sign: (params: {
      xdr: string;
      publicKey?: string;
      network?: string;
    }) => Promise<string | { signedXdr?: string; xdr?: string }>;
  };
}

export async function connectFreighter(): Promise<WalletSession> {
  if (typeof window === 'undefined') {
    throw new Error('Wallet connection is only available in the browser.');
  }

  const connectedResult = await isConnected();
  if (connectedResult.error || !connectedResult.isConnected) {
    throw new Error(
      'Freighter wallet extension was not detected. Please install Freighter from https://www.freighter.app/'
    );
  }

  const accessResult = await requestAccess();
  if (accessResult.error) {
    throw new Error(
      formatFreighterError(accessResult.error, 'Access request rejected by user in Freighter.')
    );
  }

  const addressResult = await getAddress();
  if (addressResult.error || !addressResult.address) {
    throw new Error(
      formatFreighterError(addressResult.error, 'Failed to retrieve public address from Freighter.')
    );
  }

  const networkResult = await getNetwork();

  return {
    address: addressResult.address,
    network: networkResult.network,
    walletId: 'freighter',
    walletName: 'Freighter',
  };
}

export async function connectAlbedo(): Promise<WalletSession> {
  if (typeof window === 'undefined') {
    throw new Error('Albedo is only available in the browser.');
  }

  const albedoModule = await import('@albedo-link/intent').catch(() => null);
  if (!albedoModule) {
    const width = 450;
    const height = 650;
    const left = window.screen.width / 2 - width / 2;
    const top = window.screen.height / 2 - height / 2;

    return new Promise((resolve, reject) => {
      const intentUrl = 'https://albedo.link/intent/public_key';
      const popup = window.open(
        intentUrl,
        'albedo_login',
        `width=${width},height=${height},top=${top},left=${left}`
      );

      const messageListener = (event: MessageEvent) => {
        if (event.origin !== 'https://albedo.link') return;
        window.removeEventListener('message', messageListener);
        if (event.data?.pubkey) {
          resolve({
            address: event.data.pubkey,
            walletId: 'albedo',
            walletName: 'Albedo',
            network: 'testnet',
          });
        } else {
          reject(new Error(event.data?.error || 'Albedo signature canceled.'));
        }
      };

      window.addEventListener('message', messageListener);

      const timer = setInterval(() => {
        if (popup?.closed) {
          clearInterval(timer);
          window.removeEventListener('message', messageListener);
          reject(new Error('Albedo login window closed by user.'));
        }
      }, 500);
    });
  }

  const albedo = albedoModule.default;
  const res = await albedo.publicKey({});
  return {
    address: res.pubkey,
    network: 'testnet',
    walletId: 'albedo',
    walletName: 'Albedo',
  };
}

export async function connectXBull(): Promise<WalletSession> {
  if (typeof window === 'undefined') {
    throw new Error('xBull is only available in the browser.');
  }

  const xbull = (window as unknown as XBullSDKWindow).xBullSDK;
  if (!xbull) {
    throw new Error('xBull extension not detected. Install from https://xbull.app/');
  }

  const pubkey = await xbull.connect();
  if (!pubkey) {
    throw new Error('xBull connection rejected.');
  }

  return {
    address: pubkey,
    walletId: 'xbull',
    walletName: 'xBull',
  };
}

export async function signTransactionWithWallet(
  transactionXdr: string,
  walletId: WalletProviderId,
  address: string,
  networkPassphrase: string
): Promise<string> {
  if (typeof window === 'undefined') {
    throw new Error('Transaction signing is only available in the browser.');
  }

  if (walletId === 'freighter') {
    const res = await signTransaction(transactionXdr, {
      networkPassphrase,
      address,
    });
    if (res.error || !res.signedTxXdr) {
      throw new Error(
        formatFreighterError(res.error, 'Transaction signature rejected in Freighter.')
      );
    }
    return res.signedTxXdr;
  }

  if (walletId === 'albedo') {
    const albedoModule = await import('@albedo-link/intent');
    const albedo = albedoModule.default;
    const network = networkPassphrase.includes('Public Global') ? 'public' : 'testnet';
    const res = await albedo.tx({
      xdr: transactionXdr,
      pubkey: address,
      network,
      submit: false,
    });
    if (!res.signed_envelope_xdr) {
      throw new Error('Albedo did not return a signed transaction envelope.');
    }
    return res.signed_envelope_xdr;
  }

  if (walletId === 'xbull') {
    const xbull = (window as unknown as XBullSDKWindow).xBullSDK;
    if (!xbull || typeof xbull.sign !== 'function') {
      throw new Error('xBull wallet extension not available for signing.');
    }
    const res = await xbull.sign({
      xdr: transactionXdr,
      publicKey: address,
      network: networkPassphrase,
    });
    if (typeof res === 'string') return res;
    if (res?.signedXdr) return res.signedXdr;
    if (res?.xdr) return res.xdr;
    throw new Error('xBull did not return a signed XDR envelope.');
  }

  throw new Error(`Unsupported wallet provider: ${walletId}`);
}

export { signTransaction };
