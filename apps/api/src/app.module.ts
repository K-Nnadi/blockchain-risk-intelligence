import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { LoggerModule } from 'nestjs-pino';
import { configValidationSchema } from './config/config.validation';
import { AuthModule } from './auth/auth.module';
import { WalletModule } from './wallet/wallet.module';
import { TransactionModule } from './transaction/transaction.module';
import { IngestionModule } from './ingestion/ingestion.module';
import { RiskModule } from './risk/risk.module';
import { AlertModule } from './alert/alert.module';
import { GraphModule } from './graph/graph.module';
import { BlockchainProviderModule } from './blockchain/blockchain-provider.module';
import { HealthController } from './health.controller';
import { User } from './entities/user.entity';
import { Wallet } from './entities/wallet.entity';
import { Transaction } from './entities/transaction.entity';
import { RiskScore } from './entities/risk-score.entity';
import { RiskLabel } from './entities/risk-label.entity';
import { Alert } from './entities/alert.entity';
import { IngestionJob } from './entities/ingestion-job.entity';

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        transport:
          process.env.NODE_ENV !== 'production'
            ? { target: 'pino-pretty', options: { singleLine: true } }
            : undefined,
        autoLogging: true,
      },
    }),
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env'],
      validationSchema: configValidationSchema,
    }),
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        host: process.env.DATABASE_HOST,
        port: parseInt(process.env.DATABASE_PORT || '5432', 10),
        username: process.env.DATABASE_USER,
        password: process.env.DATABASE_PASSWORD,
        database: process.env.DATABASE_NAME,
        entities: [User, Wallet, Transaction, RiskScore, RiskLabel, Alert, IngestionJob],
        synchronize: process.env.NODE_ENV !== 'production',
        logging: process.env.NODE_ENV !== 'production',
      }),
    }),
    BullModule.forRootAsync({
      useFactory: () => ({
        connection: {
          host: process.env.REDIS_HOST || 'localhost',
          port: parseInt(process.env.REDIS_PORT || '6379', 10),
        },
      }),
    }),
    AuthModule,
    BlockchainProviderModule,
    WalletModule,
    TransactionModule,
    IngestionModule,
    RiskModule,
    AlertModule,
    GraphModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
