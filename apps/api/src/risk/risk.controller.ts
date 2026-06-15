import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { RiskService } from './risk.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('wallets/:address/risk')
@UseGuards(JwtAuthGuard)
export class RiskController {
  constructor(private readonly riskService: RiskService) {}

  @Get()
  getRisk(@Param('address') address: string) {
    return this.riskService.getRisk(address);
  }
}
