export interface RawTransaction {
  hash: string;
  from: string;
  to: string;
  value: string;
  timestamp: Date;
  blockNumber: string;
}

export interface IBlockchainProvider {
  getBalance(address: string): Promise<string>;
  getTransactions(address: string, page?: number): Promise<RawTransaction[]>;
}

export const BLOCKCHAIN_PROVIDER = Symbol('BLOCKCHAIN_PROVIDER');
