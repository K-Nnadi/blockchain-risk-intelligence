import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { TransactionService } from './transaction.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('wallets/:address/transactions')
@UseGuards(JwtAuthGuard)
export class TransactionController {
  constructor(private readonly transactionService: TransactionService) {}

  @Get()
  findByWallet(
    @Param('address') address: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.transactionService.findByWallet(
      address,
      parseInt(page, 10),
      Math.min(parseInt(limit, 10), 100),
    );
  }
}
