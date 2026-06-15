import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { Wallet } from '../entities/wallet.entity';
import { Transaction } from '../entities/transaction.entity';
import { IngestionJob } from '../entities/ingestion-job.entity';
import { BlockchainProviderModule } from '../blockchain/blockchain-provider.module';
import { GraphModule } from '../graph/graph.module';
import { RiskModule } from '../risk/risk.module';
import { AuthModule } from '../auth/auth.module';
import { INGESTION_QUEUE, IngestionProcessor } from './ingestion.processor';
import { IngestionService } from './ingestion.service';
import { IngestionController } from './ingestion.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Wallet, Transaction, IngestionJob]),
    BullModule.registerQueue({ name: INGESTION_QUEUE }),
    BlockchainProviderModule,
    GraphModule,
    forwardRef(() => RiskModule),
    AuthModule,
  ],
  providers: [IngestionProcessor, IngestionService],
  controllers: [IngestionController],
  exports: [IngestionService],
})
export class IngestionModule {}
