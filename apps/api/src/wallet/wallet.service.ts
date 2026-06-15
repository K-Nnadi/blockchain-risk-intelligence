import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Wallet } from '../entities/wallet.entity';
import { IngestionService } from '../ingestion/ingestion.service';

@Injectable()
export class WalletService {
  constructor(
    @InjectRepository(Wallet) private readonly walletRepo: Repository<Wallet>,
    private readonly ingestionService: IngestionService,
  ) {}

  async search(address: string) {
    const normalized = address.toLowerCase();
    let wallet = await this.walletRepo.findOne({ where: { address: normalized } });
    if (!wallet) {
      wallet = this.walletRepo.create({ address: normalized });
      wallet = await this.walletRepo.save(wallet);
    }

    const job = await this.ingestionService.enqueue(normalized);
    return { wallet, jobId: job.id, jobStatus: job.status };
  }

  async findRecent(limit = 20) {
    return this.walletRepo.find({
      where: {},
      order: { updatedAt: 'DESC' },
      take: limit,
    });
  }

  async findByAddress(address: string) {
    const wallet = await this.walletRepo.findOne({
      where: { address: address.toLowerCase() },
    });
    if (!wallet) throw new NotFoundException('Wallet not found');
    return wallet;
  }

  async triggerIngest(address: string) {
    await this.findByAddress(address);
    const job = await this.ingestionService.enqueue(address.toLowerCase());
    return { jobId: job.id, status: job.status };
  }
}
