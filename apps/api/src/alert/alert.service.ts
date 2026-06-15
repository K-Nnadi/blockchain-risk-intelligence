import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Subject, Observable } from 'rxjs';
import { Alert } from '../entities/alert.entity';
import { Wallet } from '../entities/wallet.entity';
import { AlertSeverity, RiskCategory, RiskLabelType } from '@bri/shared';

const HIGH_RISK_LABELS: RiskLabelType[] = [
  RiskLabelType.SCAM,
  RiskLabelType.HACK,
  RiskLabelType.SANCTIONED,
  RiskLabelType.MIXER,
  RiskLabelType.DARKNET,
];

@Injectable()
export class AlertService {
  private readonly alertSubject = new Subject<Alert>();

  constructor(@InjectRepository(Alert) private readonly alertRepo: Repository<Alert>) {}

  getAlertStream(): Observable<Alert> {
    return this.alertSubject.asObservable();
  }

  async findAll(page = 1, limit = 20) {
    const [items, total] = await this.alertRepo.findAndCount({
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }

  async checkAndCreateAlerts(
    wallet: Wallet,
    score: number,
    category: RiskCategory,
    labeledCounterparties: RiskLabelType[],
  ) {
    const alerts: Partial<Alert>[] = [];

    if (score >= 50) {
      alerts.push({
        walletAddress: wallet.address,
        severity: category === RiskCategory.CRITICAL ? AlertSeverity.CRITICAL : AlertSeverity.HIGH,
        reason: `Risk score ${score} exceeded threshold (${category})`,
      });
    }

    const risky = labeledCounterparties.filter((l) => HIGH_RISK_LABELS.includes(l));
    if (risky.length > 0) {
      alerts.push({
        walletAddress: wallet.address,
        severity: AlertSeverity.CRITICAL,
        reason: `Direct interaction with labeled wallet(s): ${risky.join(', ')}`,
      });
    }

    for (const alertData of alerts) {
      const alert = this.alertRepo.create(alertData);
      const saved = await this.alertRepo.save(alert);
      this.alertSubject.next(saved);
    }
  }
}
