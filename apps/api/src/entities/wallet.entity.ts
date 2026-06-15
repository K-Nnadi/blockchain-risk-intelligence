import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { RiskCategory } from '@bri/shared';
import { Transaction } from './transaction.entity';
import { RiskScore } from './risk-score.entity';

@Entity('wallets')
export class Wallet {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index({ unique: true })
  @Column()
  address!: string;

  @Column({ type: 'decimal', precision: 36, scale: 18, default: '0' })
  balance!: string;

  @Column({ name: 'first_seen', type: 'timestamptz', nullable: true })
  firstSeen!: Date | null;

  @Column({ name: 'last_seen', type: 'timestamptz', nullable: true })
  lastSeen!: Date | null;

  @Column({ name: 'total_tx_count', default: 0 })
  totalTxCount!: number;

  @Column({ name: 'total_received', type: 'decimal', precision: 36, scale: 18, default: '0' })
  totalReceived!: string;

  @Column({ name: 'total_sent', type: 'decimal', precision: 36, scale: 18, default: '0' })
  totalSent!: string;

  @Column({ name: 'counterparty_count', default: 0 })
  counterpartyCount!: number;

  @Column({ name: 'current_risk_score', default: 0 })
  currentRiskScore!: number;

  @Column({
    name: 'current_risk_category',
    type: 'enum',
    enum: RiskCategory,
    default: RiskCategory.LOW,
  })
  @Index()
  currentRiskCategory!: RiskCategory;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  @OneToMany(() => Transaction, (tx) => tx.wallet)
  transactions!: Transaction[];

  @OneToMany(() => RiskScore, (rs) => rs.wallet)
  riskScores!: RiskScore[];
}
