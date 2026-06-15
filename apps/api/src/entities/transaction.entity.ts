import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Wallet } from './wallet.entity';

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index({ unique: true })
  @Column()
  hash!: string;

  @Column({ name: 'from_address' })
  @Index()
  fromAddress!: string;

  @Column({ name: 'to_address' })
  @Index()
  toAddress!: string;

  @Column({ type: 'decimal', precision: 36, scale: 18 })
  value!: string;

  @Column({ type: 'timestamptz' })
  @Index()
  timestamp!: Date;

  @Column({ name: 'block_number', type: 'bigint' })
  blockNumber!: string;

  @Column({ name: 'wallet_id', type: 'uuid', nullable: true })
  walletId!: string | null;

  @ManyToOne(() => Wallet, (w) => w.transactions, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'wallet_id' })
  wallet!: Wallet | null;
}
