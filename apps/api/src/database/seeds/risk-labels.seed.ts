import { RiskLabelType } from '@bri/shared';

export const SEED_RISK_LABELS: Array<{
  walletAddress: string;
  label: RiskLabelType;
  source: string;
  notes: string;
}> = [
  {
    walletAddress: '0x0000000000000000000000000000000000000001',
    label: RiskLabelType.SCAM,
    source: 'seed',
    notes: 'Known phishing wallet (demo)',
  },
  {
    walletAddress: '0x0000000000000000000000000000000000000002',
    label: RiskLabelType.HACK,
    source: 'seed',
    notes: 'Compromised wallet (demo)',
  },
  {
    walletAddress: '0x0000000000000000000000000000000000000003',
    label: RiskLabelType.SANCTIONED,
    source: 'seed',
    notes: 'Sanctioned entity (demo)',
  },
  {
    walletAddress: '0x0000000000000000000000000000000000000004',
    label: RiskLabelType.MIXER,
    source: 'seed',
    notes: 'Privacy mixer service (demo)',
  },
  {
    walletAddress: '0x0000000000000000000000000000000000000005',
    label: RiskLabelType.DARKNET,
    source: 'seed',
    notes: 'Darknet marketplace wallet (demo)',
  },
  {
    walletAddress: '0x0000000000000000000000000000000000000006',
    label: RiskLabelType.EXCHANGE,
    source: 'seed',
    notes: 'Centralized exchange hot wallet (demo)',
  },
  {
    walletAddress: '0xdac17f958d2ee523a2206206994597c13d831ec7',
    label: RiskLabelType.EXCHANGE,
    source: 'seed',
    notes: 'USDT contract - exchange reference',
  },
  {
    walletAddress: '0x7a250d5630b4cf539739df2c5dacb4c659f2488d',
    label: RiskLabelType.EXCHANGE,
    source: 'seed',
    notes: 'Uniswap V2 Router',
  },
];
