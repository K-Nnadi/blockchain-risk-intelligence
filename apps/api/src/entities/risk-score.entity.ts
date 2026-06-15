import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { RiskCategory } from '@bri/shared';
import { Wallet } from './wallet.entity';

@Entity('risk_scores')
export class RiskScore {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'wallet_id' })
  walletId!: string;

  @ManyToOne(() => Wallet, (w) => w.riskScores, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'wallet_id' })
  wallet!: Wallet;

  @Column()
  score!: number;

  @Column({ type: 'enum', enum: RiskCategory })
  category!: RiskCategory;

  @Column({ type: 'jsonb' })
  factors!: Array<{ name: string; score: number; maxScore: number; description: string }>;

  @Column({ name: 'computed_at', type: 'timestamptz' })
  @Index()
  computedAt!: Date;
}
