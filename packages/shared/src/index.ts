export enum RiskCategory {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export enum RiskLabelType {
  SCAM = 'SCAM',
  HACK = 'HACK',
  SANCTIONED = 'SANCTIONED',
  MIXER = 'MIXER',
  DARKNET = 'DARKNET',
  EXCHANGE = 'EXCHANGE',
}

export enum IngestionJobStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export enum AlertSeverity {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export interface RiskFactor {
  name: string;
  score: number;
  maxScore: number;
  description: string;
}

export interface GraphNode {
  id: string;
  address: string;
  riskCategory?: RiskCategory;
  labels?: RiskLabelType[];
  /** True when this wallet has been analyzed and has saved transactions */
  hasProfile?: boolean;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  txHash: string;
  value: string;
  timestamp: string;
}

export interface GraphResponse {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export function scoreToCategory(score: number): RiskCategory {
  if (score >= 75) return RiskCategory.CRITICAL;
  if (score >= 50) return RiskCategory.HIGH;
  if (score >= 25) return RiskCategory.MEDIUM;
  return RiskCategory.LOW;
}

const FACTOR_DISPLAY_NAMES: Record<string, string> = {
  largeVolume: 'Large Volume',
  riskyCounterparty: 'Risky Counterparty',
  walletAge: 'Wallet Age',
  rapidMovement: 'Rapid Movement',
  counterpartyCount: 'Counterparty Count',
  proximityToRisk: 'Proximity to Risk',
};

/** Human-readable label for risk factor names (handles legacy camelCase keys). */
export function formatFactorName(name: string): string {
  if (FACTOR_DISPLAY_NAMES[name]) return FACTOR_DISPLAY_NAMES[name];
  if (/^[a-z][a-zA-Z0-9]*$/.test(name) && /[A-Z]/.test(name)) {
    return name
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (s) => s.toUpperCase())
      .trim();
  }
  return name;
}

export function normalizeRiskFactors(factors: RiskFactor[]): RiskFactor[] {
  return factors.map((f) => ({ ...f, name: formatFactorName(f.name) }));
}
