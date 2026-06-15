import 'reflect-metadata';
import { config } from 'dotenv';
import { resolve } from 'path';
import { DataSource } from 'typeorm';
import { User } from '../entities/user.entity';
import { Wallet } from '../entities/wallet.entity';
import { Transaction } from '../entities/transaction.entity';
import { RiskScore } from '../entities/risk-score.entity';
import { RiskLabel } from '../entities/risk-label.entity';
import { Alert } from '../entities/alert.entity';
import { IngestionJob } from '../entities/ingestion-job.entity';

config({ path: [resolve(__dirname, '../../../../.env'), resolve(__dirname, '../../../.env')] });

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT || '5434', 10),
  username: process.env.DATABASE_USER || 'bri',
  password: process.env.DATABASE_PASSWORD || 'bri_secret',
  database: process.env.DATABASE_NAME || 'blockchain_risk',
  entities: [User, Wallet, Transaction, RiskScore, RiskLabel, Alert, IngestionJob],
  migrations: ['src/database/migrations/*.ts'],
  synchronize: false,
});
