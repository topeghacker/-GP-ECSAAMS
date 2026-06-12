import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiGatewayFactory } from './modules/ai-gateway/ai-gateway.factory';

@Injectable()
export class AppService {
  constructor(
    private readonly configService: ConfigService,
    private readonly aiGatewayFactory: AiGatewayFactory,
  ) {}

  getHealth() {
    return {
      status: 'ok',
      service: this.configService.get<string>('APP_NAME', 'GP-ECSAAMS'),
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      defaultProvider: this.aiGatewayFactory.getDefaultProvider().name,
    };
  }

  getProviders() {
    return this.aiGatewayFactory.getProviderNames();
  }
}
