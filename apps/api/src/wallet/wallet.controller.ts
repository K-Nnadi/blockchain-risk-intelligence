import { Controller, Get, Post, Param, Body, UseGuards } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { SearchWalletDto } from './dto/search-wallet.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('wallets')
@UseGuards(JwtAuthGuard)
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Post('search')
  search(@Body() dto: SearchWalletDto) {
    return this.walletService.search(dto.address);
  }

  @Get('recent')
  findRecent() {
    return this.walletService.findRecent();
  }

  @Get(':address')
  getWallet(@Param('address') address: string) {
    return this.walletService.findByAddress(address);
  }

  @Post(':address/ingest')
  ingest(@Param('address') address: string) {
    return this.walletService.triggerIngest(address);
  }
}
