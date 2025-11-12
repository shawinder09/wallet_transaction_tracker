export interface Wallet {
  id: string;
  address: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Transaction {
  id: string;
  hash: string;
  fromAddress: string;
  toAddress: string;
  amount: string;
  blockNumber: bigint;
  gasUsed: bigint | null;
  gasPrice: bigint | null;
  timestamp: Date;
  status: "success" | "failed";
  walletId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface WalletBalanceResponse {
  address: string;
  balance: string;
}

export interface TransactionResponse {
  id: string;
  hash: string;
  fromAddress: string;
  toAddress: string;
  amount: string;
  blockNumber: string;
  gasUsed: string | null;
  gasPrice: string | null;
  timestamp: string;
  status: "success" | "failed";
}

export interface TransactionDetailResponse extends TransactionResponse {
  blockHash: string;
  nonce: number;
  transactionIndex: number;
  confirmations: number;
}

export interface SyncTransactionsResponse {
  synced: number;
  total: number;
}

export type TransactionType = "all" | "sent" | "received";

