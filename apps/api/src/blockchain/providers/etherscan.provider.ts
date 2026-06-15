import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IBlockchainProvider, RawTransaction } from '../blockchain-provider.interface';

const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1000;
const V2_BASE_URL = 'https://api.etherscan.io/v2/api';
export const ETHERSCAN_PAGE_SIZE = 100;
export const ETHERSCAN_MAX_PAGE = 100; // page * offset must be <= 10_000

const CHAIN_IDS: Record<string, string> = {
  mainnet: '1',
  sepolia: '11155111',
};

function parseEtherscanError(data: { message?: string; result?: unknown }): string {
  const detail =
    typeof data.result === 'string'
      ? data.result
      : Array.isArray(data.result)
        ? undefined
        : data.result
          ? String(data.result)
          : undefined;

  if (detail && detail !== data.message) return detail;
  return data.message || 'Etherscan API error';
}

async function withRetry<T>(fn: () => Promise<T>, logger: Logger): Promise<T> {
  let lastError: Error | undefined;
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err as Error;
      const delay = BASE_DELAY_MS * Math.pow(2, attempt);
      logger.warn(`Retry ${attempt + 1}/${MAX_RETRIES} after ${delay}ms: ${lastError.message}`);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastError;
}

@Injectable()
export class EtherscanProvider implements IBlockchainProvider {
  private readonly logger = new Logger(EtherscanProvider.name);
  private readonly apiKey: string;
  private readonly chainId: string;

  constructor(private readonly config: ConfigService) {
    this.apiKey = config.get<string>('ETHERSCAN_API_KEY')!;
    const network = config.get<string>('ETH_NETWORK', 'sepolia');
    this.chainId = CHAIN_IDS[network] ?? CHAIN_IDS.sepolia;
  }

  private buildUrl(params: Record<string, string>): string {
    const query = new URLSearchParams({
      chainid: this.chainId,
      apikey: this.apiKey,
      ...params,
    });
    return `${V2_BASE_URL}?${query.toString()}`;
  }

  async getBalance(address: string): Promise<string> {
    return withRetry(async () => {
      const url = this.buildUrl({
        module: 'account',
        action: 'balance',
        address,
        tag: 'latest',
      });
      const res = await fetch(url);
      const data = await res.json();
      if (data.status !== '1') throw new Error(parseEtherscanError(data));
      const wei = BigInt(data.result);
      return (Number(wei) / 1e18).toFixed(18);
    }, this.logger);
  }

  async getTransactions(address: string, page = 1): Promise<RawTransaction[]> {
    return withRetry(async () => {
      const url = this.buildUrl({
        module: 'account',
        action: 'txlist',
        address,
        startblock: '0',
        endblock: '99999999',
        page: String(page),
        offset: '100',
        sort: 'desc',
      });
      const res = await fetch(url);
      const data = await res.json();

      if (data.status !== '1') {
        const detail = parseEtherscanError(data);
        if (detail.toLowerCase().includes('no transactions found')) return [];
        if (detail.toLowerCase().includes('result window is too large')) return [];
        throw new Error(detail);
      }
      if (!Array.isArray(data.result)) return [];

      return data.result.map(
        (tx: {
          hash: string;
          from: string;
          to: string;
          value: string;
          timeStamp: string;
          blockNumber: string;
        }) => ({
          hash: tx.hash,
          from: tx.from.toLowerCase(),
          to: (tx.to || '').toLowerCase(),
          value: (Number(BigInt(tx.value)) / 1e18).toFixed(18),
          timestamp: new Date(parseInt(tx.timeStamp, 10) * 1000),
          blockNumber: tx.blockNumber,
        }),
      );
    }, this.logger);
  }
}
