import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../entities/transaction.entity';

@Injectable()
export class TransactionService {
  constructor(
    @InjectRepository(Transaction) private readonly txRepo: Repository<Transaction>,
  ) {}

  async findByWallet(address: string, page = 1, limit = 20) {
    const normalized = address.toLowerCase();
    const [items, total] = await this.txRepo.findAndCount({
      where: [{ fromAddress: normalized }, { toAddress: normalized }],
      order: { timestamp: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }
}
