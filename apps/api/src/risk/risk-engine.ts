import { RiskCategory, RiskFactor, RiskLabelType, scoreToCategory } from '@bri/shared';

export interface RiskInput {
  address: string;
  totalReceived: number;
  totalSent: number;
  totalTxCount: number;
  counterpartyCount: number;
  firstSeen: Date | null;
  lastSeen: Date | null;
  transactions: Array<{ timestamp: Date; from: string; to: string }>;
  labeledCounterparties: RiskLabelType[];
  proximityScore: number;
}

const HIGH_RISK_LABELS: RiskLabelType[] = [
  RiskLabelType.SCAM,
  RiskLabelType.HACK,
  RiskLabelType.SANCTIONED,
  RiskLabelType.MIXER,
  RiskLabelType.DARKNET,
];

export function computeRiskScore(input: RiskInput): { score: number; category: RiskCategory; factors: RiskFactor[] } {
  const factors: RiskFactor[] = [];

  const volume = input.totalReceived + input.totalSent;
  const volumeScore = Math.min(20, Math.floor(volume / 10) * 4);
  factors.push({
    name: 'Large Volume',
    score: volumeScore,
    maxScore: 20,
    description: `Total volume: ${volume.toFixed(4)} ETH`,
  });

  const riskyLabels = input.labeledCounterparties.filter((l) => HIGH_RISK_LABELS.includes(l));
  const counterpartyScore = Math.min(30, riskyLabels.length * 15);
  factors.push({
    name: 'Risky Counterparty',
    score: counterpartyScore,
    maxScore: 30,
    description: riskyLabels.length
      ? `Direct interaction with: ${riskyLabels.join(', ')}`
      : 'No direct risky counterparty contact',
  });

  let ageScore = 0;
  if (input.firstSeen) {
    const ageDays = (Date.now() - input.firstSeen.getTime()) / (1000 * 60 * 60 * 24);
    if (ageDays < 30) ageScore = 10;
    else if (ageDays < 90) ageScore = 5;
  } else {
    ageScore = 10;
  }
  factors.push({
    name: 'Wallet Age',
    score: ageScore,
    maxScore: 10,
    description: input.firstSeen
      ? `Wallet age: ${Math.floor((Date.now() - input.firstSeen.getTime()) / 86400000)} days`
      : 'Unknown wallet age',
  });

  const oneDayAgo = Date.now() - 86400000;
  const recentTxCount = input.transactions.filter((t) => t.timestamp.getTime() > oneDayAgo).length;
  const rapidScore = Math.min(15, recentTxCount * 3);
  factors.push({
    name: 'Rapid Movement',
    score: rapidScore,
    maxScore: 15,
    description: `${recentTxCount} transactions in last 24h`,
  });

  const cpScore = Math.min(10, Math.floor(input.counterpartyCount / 5) * 2);
  factors.push({
    name: 'Counterparty Count',
    score: cpScore,
    maxScore: 10,
    description: `${input.counterpartyCount} unique counterparties`,
  });

  factors.push({
    name: 'Proximity to Risk',
    score: input.proximityScore,
    maxScore: 15,
    description: input.proximityScore
      ? `Within 2 hops of a labeled risky wallet`
      : 'No proximity to known risky wallets',
  });

  const score = Math.min(100, factors.reduce((sum, f) => sum + f.score, 0));
  return { score, category: scoreToCategory(score), factors };
}
