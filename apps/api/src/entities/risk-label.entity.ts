import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { RiskLabelType } from '@bri/shared';

@Entity('risk_labels')
export class RiskLabel {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'wallet_address' })
  @Index()
  walletAddress!: string;

  @Column({ type: 'enum', enum: RiskLabelType })
  label!: RiskLabelType;

  @Column({ default: 'seed' })
  source!: string;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
