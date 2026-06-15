import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { GraphService } from './graph.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('wallets/:address/graph')
@UseGuards(JwtAuthGuard)
export class GraphController {
  constructor(private readonly graphService: GraphService) {}

  @Get()
  getGraph(@Param('address') address: string, @Query('depth') depth = '1') {
    const d = Math.min(Math.max(parseInt(depth, 10) || 1, 1), 2);
    return this.graphService.getWalletGraph(address.toLowerCase(), d);
  }
}
