import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Wallet } from '../entities/wallet.entity';
import { Transaction } from '../entities/transaction.entity';
import { RiskScore } from '../entities/risk-score.entity';
import { RiskLabel } from '../entities/risk-label.entity';
import { GraphService } from '../graph/graph.service';
import { AlertService } from '../alert/alert.service';
import { computeRiskScore } from './risk-engine';
import { RiskLabelType, normalizeRiskFactors } from '@bri/shared';

@Injectable()
export class RiskService {
  constructor(
    @InjectRepository(Wallet) private readonly walletRepo: Repository<Wallet>,
    @InjectRepository(Transaction) private readonly txRepo: Repository<Transaction>,
    @InjectRepository(RiskScore) private readonly riskScoreRepo: Repository<RiskScore>,
    @InjectRepository(RiskLabel) private readonly labelRepo: Repository<RiskLabel>,
    private readonly graphService: GraphService,
    private readonly alertService: AlertService,
  ) {}

  async evaluateWallet(address: string) {
    const normalized = address.toLowerCase();
    const wallet = await this.walletRepo.findOne({ where: { address: normalized } });
    if (!wallet) return null;

    const transactions = await this.txRepo.find({
      where: [{ fromAddress: normalized }, { toAddress: normalized }],
      order: { timestamp: 'DESC' },
      take: 500,
    });

    const counterparties = new Set<string>();
    for (const tx of transactions) {
      if (tx.fromAddress !== normalized) counterparties.add(tx.fromAddress);
      if (tx.toAddress !== normalized) counterparties.add(tx.toAddress);
    }

    const labels = await this.labelRepo.find({
      where: Array.from(counterparties).map((addr) => ({ walletAddress: addr })),
    });
    const labeledCounterparties = labels.map((l) => l.label);
    const proximityScore = await this.graphService.getProximityToRisky(normalized);

    const result = computeRiskScore({
      address: normalized,
      totalReceived: parseFloat(wallet.totalReceived),
      totalSent: parseFloat(wallet.totalSent),
      totalTxCount: wallet.totalTxCount,
      counterpartyCount: wallet.counterpartyCount,
      firstSeen: wallet.firstSeen,
      lastSeen: wallet.lastSeen,
      transactions: transactions.map((t) => ({
        timestamp: t.timestamp,
        from: t.fromAddress,
        to: t.toAddress,
      })),
      labeledCounterparties,
      proximityScore,
    });

    wallet.currentRiskScore = result.score;
    wallet.currentRiskCategory = result.category;
    await this.walletRepo.save(wallet);
    await this.graphService.setWalletRisk(normalized, result.category);

    const riskScore = this.riskScoreRepo.create({
      walletId: wallet.id,
      score: result.score,
      category: result.category,
      factors: result.factors,
      computedAt: new Date(),
    });
    await this.riskScoreRepo.save(riskScore);

    await this.alertService.checkAndCreateAlerts(wallet, result.score, result.category, labeledCounterparties);

    return { current: result, history: await this.getRiskHistory(normalized) };
  }

  async getRisk(address: string) {
    const normalized = address.toLowerCase();
    const wallet = await this.walletRepo.findOne({ where: { address: normalized } });
    if (!wallet) return null;

    const latest = await this.riskScoreRepo.findOne({
      where: { walletId: wallet.id },
      order: { computedAt: 'DESC' },
    });

    return {
      score: wallet.currentRiskScore,
      category: wallet.currentRiskCategory,
      factors: normalizeRiskFactors(latest?.factors ?? []),
      history: await this.getRiskHistory(normalized),
    };
  }

  private async getRiskHistory(address: string) {
    const wallet = await this.walletRepo.findOne({ where: { address: address.toLowerCase() } });
    if (!wallet) return [];
    return this.riskScoreRepo.find({
      where: { walletId: wallet.id },
      order: { computedAt: 'DESC' },
      take: 20,
    });
  }
}
