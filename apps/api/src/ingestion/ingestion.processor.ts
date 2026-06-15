import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Job } from 'bullmq';
import { IngestionJobStatus } from '@bri/shared';
import { Wallet } from '../entities/wallet.entity';
import { Transaction } from '../entities/transaction.entity';
import { IngestionJob } from '../entities/ingestion-job.entity';
import { BLOCKCHAIN_PROVIDER, IBlockchainProvider } from '../blockchain/blockchain-provider.interface';
import { ETHERSCAN_MAX_PAGE, ETHERSCAN_PAGE_SIZE } from '../blockchain/providers/etherscan.provider';
import { GraphService } from '../graph/graph.service';
import { RiskService } from '../risk/risk.service';

export const INGESTION_QUEUE = 'wallet-ingestion';

export interface IngestionJobData {
  jobId: string;
  walletAddress: string;
}

@Processor(INGESTION_QUEUE)
export class IngestionProcessor extends WorkerHost {
  private readonly logger = new Logger(IngestionProcessor.name);

  constructor(
    @InjectRepository(Wallet) private readonly walletRepo: Repository<Wallet>,
    @InjectRepository(Transaction) private readonly txRepo: Repository<Transaction>,
    @InjectRepository(IngestionJob) private readonly jobRepo: Repository<IngestionJob>,
    @Inject(BLOCKCHAIN_PROVIDER) private readonly blockchain: IBlockchainProvider,
    private readonly graphService: GraphService,
    private readonly riskService: RiskService,
  ) {
    super();
  }

  async process(job: Job<IngestionJobData>) {
    const { jobId, walletAddress } = job.data;
    const address = walletAddress.toLowerCase();

    await this.updateJob(jobId, { status: IngestionJobStatus.RUNNING, startedAt: new Date(), progress: 0 });

    try {
      let wallet = await this.walletRepo.findOne({ where: { address } });
      if (!wallet) {
        wallet = this.walletRepo.create({ address });
        wallet = await this.walletRepo.save(wallet);
      }

      const balance = await this.blockchain.getBalance(address);
      wallet.balance = balance;

      let page = 1;
      let totalInserted = 0;
      const counterparties = new Set<string>();
      let totalReceived = 0;
      let totalSent = 0;
      let firstSeen: Date | null = wallet.firstSeen;
      let lastSeen: Date | null = wallet.lastSeen;

      let hitEtherscanCap = false;

      while (page <= ETHERSCAN_MAX_PAGE) {
        const txs = await this.blockchain.getTransactions(address, page);
        if (txs.length === 0) break;

        for (const raw of txs) {
          const existing = await this.txRepo.findOne({ where: { hash: raw.hash } });
          if (!existing) {
            const tx = this.txRepo.create({
              hash: raw.hash,
              fromAddress: raw.from,
              toAddress: raw.to,
              value: raw.value,
              timestamp: raw.timestamp,
              blockNumber: raw.blockNumber,
              walletId: wallet.id,
            });
            await this.txRepo.save(tx);
            totalInserted++;
          }

          if (raw.from && raw.to) {
            await this.graphService.upsertTransactionEdge(
              raw.from,
              raw.to,
              raw.hash,
              raw.value,
              raw.timestamp,
              raw.blockNumber,
            );
          }

          const value = parseFloat(raw.value);
          if (raw.from === address) {
            totalSent += value;
            if (raw.to) counterparties.add(raw.to);
          }
          if (raw.to === address) {
            totalReceived += value;
            if (raw.from) counterparties.add(raw.from);
          }

          if (!firstSeen || raw.timestamp < firstSeen) firstSeen = raw.timestamp;
          if (!lastSeen || raw.timestamp > lastSeen) lastSeen = raw.timestamp;
        }

        await this.updateJob(jobId, { progress: Math.min(99, page) });
        if (txs.length < ETHERSCAN_PAGE_SIZE) break;
        if (page >= ETHERSCAN_MAX_PAGE) {
          hitEtherscanCap = true;
          break;
        }
        page++;
      }

      if (hitEtherscanCap) {
        this.logger.warn(
          `Etherscan 10,000 tx cap reached for ${address} — ingested most recent batch only`,
        );
      }

      const txCount = await this.txRepo.count({
        where: [{ fromAddress: address }, { toAddress: address }],
      });

      wallet.totalTxCount = txCount;
      wallet.totalReceived = totalReceived.toFixed(18);
      wallet.totalSent = totalSent.toFixed(18);
      wallet.counterpartyCount = counterparties.size;
      wallet.firstSeen = firstSeen;
      wallet.lastSeen = lastSeen;
      await this.walletRepo.save(wallet);

      await this.riskService.evaluateWallet(address);

      await this.updateJob(jobId, {
        status: IngestionJobStatus.COMPLETED,
        progress: 100,
        completedAt: new Date(),
        warning: hitEtherscanCap
          ? 'Ingested the most recent 10,000 transactions (Etherscan API limit). Older history omitted.'
          : null,
      });

      this.logger.log(`Ingested ${totalInserted} new txs for ${address}`);
      return { inserted: totalInserted, txCount };
    } catch (err) {
      const message = (err as Error).message;
      this.logger.error(`Ingestion failed for ${address}: ${message}`);
      await this.updateJob(jobId, {
        status: IngestionJobStatus.FAILED,
        error: message,
        completedAt: new Date(),
      });
      throw err;
    }
  }

  private async updateJob(jobId: string, data: Partial<IngestionJob>) {
    await this.jobRepo.update(jobId, data);
  }
}
