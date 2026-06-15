import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { IngestionService } from './ingestion.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('ingestion-jobs')
@UseGuards(JwtAuthGuard)
export class IngestionController {
  constructor(private readonly ingestionService: IngestionService) {}

  @Get(':id')
  getJob(@Param('id') id: string) {
    return this.ingestionService.getJob(id);
  }
}
