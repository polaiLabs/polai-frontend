import {
  Address,
  BASE_FEE,
  Contract,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
} from '@stellar/stellar-sdk';
import { POLAI_CONFIG } from './config';
import { signTransactionWithWallet } from './stellar-wallet';
import { WalletProviderId } from './types';

function createRpcServer(): rpc.Server {
  return new rpc.Server(POLAI_CONFIG.sorobanRpcUrl, {
    allowHttp: POLAI_CONFIG.sorobanRpcUrl.startsWith('http://'),
  });
}

async function pollForConfirmation(
  server: rpc.Server,
  txHash: string,
  timeoutMs = 40_000
): Promise<rpc.Api.GetSuccessfulTransactionResponse> {
  const started = Date.now();

  while (Date.now() - started < timeoutMs) {
    const res = await server.getTransaction(txHash);
    if (res.status === rpc.Api.GetTransactionStatus.SUCCESS) {
      return res;
    }
    if (res.status === rpc.Api.GetTransactionStatus.FAILED) {
      throw new Error(`Soroban transaction failed on ledger (tx: ${txHash}).`);
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }

  throw new Error(`Timed out waiting for Soroban finality (tx: ${txHash}).`);
}

interface InvokeContractParams {
  sourceAddress: string;
  walletId: WalletProviderId;
  method: string;
  args: xdr.ScVal[];
  onStatus?: (message: string) => void;
}

interface InvokeContractResult<T> {
  txHash: string;
  result: T | null;
}

async function invokeContract<T>({
  sourceAddress,
  walletId,
  method,
  args,
  onStatus,
}: InvokeContractParams): Promise<InvokeContractResult<T>> {
  const server = createRpcServer();
  const contract = new Contract(POLAI_CONFIG.contractId);

  onStatus?.('Loading Stellar account sequence...');
  const account = await server.getAccount(sourceAddress);

  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: POLAI_CONFIG.networkPassphrase,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(180)
    .build();

  onStatus?.('Simulating Soroban contract call...');
  let prepared;
  try {
    prepared = await server.prepareTransaction(tx);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(`Contract simulation failed: ${detail}`);
  }

  onStatus?.('Awaiting wallet signature...');
  const signedXdr = await signTransactionWithWallet(
    prepared.toXDR(),
    walletId,
    sourceAddress,
    POLAI_CONFIG.networkPassphrase
  );

  onStatus?.('Broadcasting transaction to Soroban RPC...');
  const signedTx = TransactionBuilder.fromXDR(signedXdr, POLAI_CONFIG.networkPassphrase);
  const sendRes = await server.sendTransaction(signedTx);

  if (sendRes.status === 'ERROR') {
    const errorCode = sendRes.errorResult ? sendRes.errorResult.result.type : 'ERROR';
    throw new Error(`Soroban rejected transaction (${errorCode}).`);
  }

  if (sendRes.status === 'TRY_AGAIN_LATER') {
    throw new Error('Soroban RPC is busy. Please retry your transaction.');
  }

  onStatus?.('Confirming ledger finality...');
  const confirmed = await pollForConfirmation(server, sendRes.hash);

  let decoded: T | null = null;
  if (confirmed.returnValue) {
    decoded = scValToNative(confirmed.returnValue) as T;
  }

  return {
    txHash: sendRes.hash,
    result: decoded,
  };
}

export async function createMarketOnChain(params: {
  creator: string;
  resolver: string;
  title: string;
  description: string;
  deadlineUnix: number;
  walletId: WalletProviderId;
  onStatus?: (message: string) => void;
}): Promise<{ txHash: string; marketId: number }> {
  const { txHash, result } = await invokeContract<bigint | number>({
    sourceAddress: params.creator,
    walletId: params.walletId,
    method: 'create_market',
    args: [
      new Address(params.creator).toScVal(),
      new Address(params.resolver).toScVal(),
      nativeToScVal(params.title, { type: 'string' }),
      nativeToScVal(params.description, { type: 'string' }),
      nativeToScVal(BigInt(params.deadlineUnix), { type: 'u64' }),
    ],
    onStatus: params.onStatus,
  });

  return {
    txHash,
    marketId: result !== null ? Number(result) : 0,
  };
}

export async function placeBetOnChain(params: {
  user: string;
  marketId: number;
  outcome: 'YES' | 'NO';
  amountStroops: number;
  walletId: WalletProviderId;
  onStatus?: (message: string) => void;
}): Promise<{ txHash: string }> {
  const outcomeCode = params.outcome === 'YES' ? 1 : 2;
  const { txHash } = await invokeContract<void>({
    sourceAddress: params.user,
    walletId: params.walletId,
    method: 'place_bet',
    args: [
      new Address(params.user).toScVal(),
      nativeToScVal(BigInt(params.marketId), { type: 'u64' }),
      nativeToScVal(outcomeCode, { type: 'u32' }),
      nativeToScVal(BigInt(Math.round(params.amountStroops)), { type: 'i128' }),
    ],
    onStatus: params.onStatus,
  });

  return { txHash };
}

export async function resolveMarketOnChain(params: {
  caller: string;
  marketId: number;
  outcome: 'YES' | 'NO' | 'INVALID';
  walletId: WalletProviderId;
  onStatus?: (message: string) => void;
}): Promise<{ txHash: string }> {
  const outcomeCode = params.outcome === 'YES' ? 1 : params.outcome === 'NO' ? 2 : 3;
  const { txHash } = await invokeContract<void>({
    sourceAddress: params.caller,
    walletId: params.walletId,
    method: 'resolve_market',
    args: [
      new Address(params.caller).toScVal(),
      nativeToScVal(BigInt(params.marketId), { type: 'u64' }),
      nativeToScVal(outcomeCode, { type: 'u32' }),
    ],
    onStatus: params.onStatus,
  });

  return { txHash };
}

export async function claimWinningsOnChain(params: {
  user: string;
  marketId: number;
  walletId: WalletProviderId;
  onStatus?: (message: string) => void;
}): Promise<{ txHash: string; payoutStroops: number }> {
  const { txHash, result } = await invokeContract<bigint | number>({
    sourceAddress: params.user,
    walletId: params.walletId,
    method: 'claim_winnings',
    args: [
      new Address(params.user).toScVal(),
      nativeToScVal(BigInt(params.marketId), { type: 'u64' }),
    ],
    onStatus: params.onStatus,
  });

  return {
    txHash,
    payoutStroops: result !== null ? Number(result) : 0,
  };
}
