import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Repository } from 'typeorm';
import { Queue } from 'bullmq';
import { IngestionJobStatus } from '@bri/shared';
import { IngestionJob } from '../entities/ingestion-job.entity';
import { INGESTION_QUEUE, IngestionJobData } from './ingestion.processor';

@Injectable()
export class IngestionService {
  constructor(
    @InjectRepository(IngestionJob) private readonly jobRepo: Repository<IngestionJob>,
    @InjectQueue(INGESTION_QUEUE) private readonly queue: Queue<IngestionJobData>,
  ) {}

  async enqueue(walletAddress: string) {
    const address = walletAddress.toLowerCase();
    const job = this.jobRepo.create({
      walletAddress: address,
      status: IngestionJobStatus.PENDING,
      progress: 0,
    });
    const saved = await this.jobRepo.save(job);

    await this.queue.add(
      'ingest-wallet',
      { jobId: saved.id, walletAddress: address },
      { jobId: saved.id, removeOnComplete: 100, removeOnFail: 50 },
    );

    return saved;
  }

  async getJob(id: string) {
    return this.jobRepo.findOne({ where: { id } });
  }
}
