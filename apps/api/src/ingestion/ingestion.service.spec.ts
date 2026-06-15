import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { getQueueToken } from '@nestjs/bullmq';
import { IngestionService } from './ingestion.service';
import { IngestionJob } from '../entities/ingestion-job.entity';
import { IngestionJobStatus } from '@bri/shared';
import { INGESTION_QUEUE } from './ingestion.processor';

describe('IngestionService', () => {
  let service: IngestionService;
  let jobRepo: { create: jest.Mock; save: jest.Mock; findOne: jest.Mock };
  let queue: { add: jest.Mock };

  beforeEach(async () => {
    jobRepo = {
      create: jest.fn((data) => data),
      save: jest.fn(async (data) => ({ id: 'job-1', ...data })),
      findOne: jest.fn(),
    };
    queue = { add: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IngestionService,
        { provide: getRepositoryToken(IngestionJob), useValue: jobRepo },
        { provide: getQueueToken(INGESTION_QUEUE), useValue: queue },
      ],
    }).compile();

    service = module.get(IngestionService);
  });

  it('enqueues ingestion job with normalized address', async () => {
    const result = await service.enqueue('0xABCDEF1234567890123456789012345678901234');

    expect(jobRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        walletAddress: '0xabcdef1234567890123456789012345678901234',
        status: IngestionJobStatus.PENDING,
      }),
    );
    expect(queue.add).toHaveBeenCalledWith(
      'ingest-wallet',
      expect.objectContaining({ walletAddress: '0xabcdef1234567890123456789012345678901234' }),
      expect.objectContaining({ jobId: 'job-1' }),
    );
    expect(result.id).toBe('job-1');
  });
});
