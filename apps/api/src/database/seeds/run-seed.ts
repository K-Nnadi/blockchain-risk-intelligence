import 'reflect-metadata';
import { AppDataSource } from '../data-source';
import { RiskLabel } from '../../entities/risk-label.entity';
import { Wallet } from '../../entities/wallet.entity';
import { SEED_RISK_LABELS } from './risk-labels.seed';
import { GraphService } from '../../graph/graph.service';
import { ConfigService } from '@nestjs/config';

async function seed() {
  await AppDataSource.initialize();
  const labelRepo = AppDataSource.getRepository(RiskLabel);

  for (const entry of SEED_RISK_LABELS) {
    const normalized = entry.walletAddress.toLowerCase();
    const existing = await labelRepo.findOne({
      where: { walletAddress: normalized, label: entry.label },
    });
    if (!existing) {
      await labelRepo.save(
        labelRepo.create({
          walletAddress: normalized,
          label: entry.label,
          source: entry.source,
          notes: entry.notes,
        }),
      );
      console.log(`Seeded label ${entry.label} for ${normalized}`);
    }
  }

  const configService = new ConfigService();
  const graphService = new GraphService(
    configService,
    AppDataSource.getRepository(Wallet),
  );
  for (const entry of SEED_RISK_LABELS) {
    await graphService.setWalletLabel(entry.walletAddress.toLowerCase(), entry.label);
  }
  await graphService.onModuleDestroy();

  console.log('Seed complete');
  await AppDataSource.destroy();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
