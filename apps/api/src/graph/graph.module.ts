import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GraphService } from './graph.service';
import { GraphController } from './graph.controller';
import { AuthModule } from '../auth/auth.module';
import { Wallet } from '../entities/wallet.entity';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([Wallet])],  providers: [GraphService],
  controllers: [GraphController],
  exports: [GraphService],
})
export class GraphModule {}
