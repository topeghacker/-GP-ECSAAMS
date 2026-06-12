import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service';

@ApiTags('System')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOkResponse({ description: 'Returns system health and API metadata.' })
  getHealth() {
    return this.appService.getHealth();
  }

  @Get('providers')
  @ApiOkResponse({ description: 'Returns registered AI providers.' })
  getProviders() {
    return this.appService.getProviders();
  }
}
