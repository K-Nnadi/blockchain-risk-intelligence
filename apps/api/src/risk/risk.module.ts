import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Wallet } from '../entities/wallet.entity';
import { Transaction } from '../entities/transaction.entity';
import { RiskScore } from '../entities/risk-score.entity';
import { RiskLabel } from '../entities/risk-label.entity';
import { GraphModule } from '../graph/graph.module';
import { AlertModule } from '../alert/alert.module';
import { AuthModule } from '../auth/auth.module';
import { RiskService } from './risk.service';
import { RiskController } from './risk.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Wallet, Transaction, RiskScore, RiskLabel]),
    GraphModule,
    forwardRef(() => AlertModule),
    AuthModule,
  ],
  providers: [RiskService],
  controllers: [RiskController],
  exports: [RiskService],
})
export class RiskModule {}
