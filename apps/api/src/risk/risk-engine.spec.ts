import { RiskCategory, RiskLabelType } from '@bri/shared';
import { computeRiskScore } from './risk-engine';

describe('RiskEngine', () => {
  const baseInput = {
    address: '0xabc',
    totalReceived: 0,
    totalSent: 0,
    totalTxCount: 0,
    counterpartyCount: 0,
    firstSeen: new Date(Date.now() - 365 * 86400000),
    lastSeen: new Date(),
    transactions: [],
    labeledCounterparties: [] as RiskLabelType[],
    proximityScore: 0,
  };

  it('returns LOW for clean wallet', () => {
    const result = computeRiskScore(baseInput);
    expect(result.category).toBe(RiskCategory.LOW);
    expect(result.score).toBeLessThan(25);
  });

  it('scores high volume', () => {
    const result = computeRiskScore({
      ...baseInput,
      totalReceived: 50,
      totalSent: 50,
    });
    expect(result.factors.find((f) => f.name === 'Large Volume')?.score).toBeGreaterThan(0);
  });

  it('scores risky counterparty interaction', () => {
    const result = computeRiskScore({
      ...baseInput,
      labeledCounterparties: [RiskLabelType.SCAM, RiskLabelType.MIXER],
    });
    expect(result.factors.find((f) => f.name === 'Risky Counterparty')?.score).toBe(30);
    expect(result.score).toBeGreaterThanOrEqual(25);
  });

  it('scores new wallet higher', () => {
    const result = computeRiskScore({
      ...baseInput,
      firstSeen: new Date(Date.now() - 7 * 86400000),
    });
    expect(result.factors.find((f) => f.name === 'Wallet Age')?.score).toBe(10);
  });

  it('scores rapid movement', () => {
    const now = new Date();
    const txs = Array.from({ length: 6 }, () => ({
      timestamp: now,
      from: '0xabc',
      to: '0xdef',
    }));
    const result = computeRiskScore({ ...baseInput, transactions: txs });
    expect(result.factors.find((f) => f.name === 'Rapid Movement')?.score).toBeGreaterThan(0);
  });

  it('returns CRITICAL at high scores', () => {
    const now = new Date();
    const result = computeRiskScore({
      ...baseInput,
      totalReceived: 100,
      totalSent: 100,
      counterpartyCount: 50,
      labeledCounterparties: [RiskLabelType.SCAM],
      proximityScore: 15,
      firstSeen: new Date(Date.now() - 5 * 86400000),
      transactions: Array.from({ length: 10 }, () => ({
        timestamp: now,
        from: '0xabc',
        to: '0xdef',
      })),
    });
    expect(result.score).toBeGreaterThanOrEqual(75);
    expect(result.category).toBe(RiskCategory.CRITICAL);
  });

  it('caps score at 100', () => {
    const now = new Date();
    const result = computeRiskScore({
      ...baseInput,
      totalReceived: 500,
      totalSent: 500,
      counterpartyCount: 100,
      labeledCounterparties: [RiskLabelType.SCAM, RiskLabelType.HACK],
      proximityScore: 15,
      firstSeen: null,
      transactions: Array.from({ length: 20 }, () => ({
        timestamp: now,
        from: '0xabc',
        to: '0xdef',
      })),
    });
    expect(result.score).toBeLessThanOrEqual(100);
  });
});
