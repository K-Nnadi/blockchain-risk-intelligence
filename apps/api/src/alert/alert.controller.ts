import { Controller, Get, Query, Sse, UseGuards } from '@nestjs/common';
import { Observable, map } from 'rxjs';
import { AlertService } from './alert.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('alerts')
@UseGuards(JwtAuthGuard)
export class AlertController {
  constructor(private readonly alertService: AlertService) {}

  @Get()
  findAll(@Query('page') page = '1', @Query('limit') limit = '20') {
    return this.alertService.findAll(parseInt(page, 10), parseInt(limit, 10));
  }

  @Sse('stream')
  stream(): Observable<MessageEvent> {
    return this.alertService.getAlertStream().pipe(
      map((alert) => ({ data: alert }) as MessageEvent),
    );
  }
}
