import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AiGatewayModule } from './modules/ai-gateway/ai-gateway.module';
import { DatabaseModule } from './modules/database/database.module';
import { SecurityModule } from './modules/security/security.module';

const optionalInfrastructureModules = process.env.SKIP_DATABASE === 'true' ? [] : [DatabaseModule];

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      expandVariables: true,
    }),
    ...optionalInfrastructureModules,
    SecurityModule,
    AiGatewayModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
