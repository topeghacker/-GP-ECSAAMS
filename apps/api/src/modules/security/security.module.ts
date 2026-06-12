import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { SecurityService } from './security.service';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_ACCESS_SECRET', ''),
        signOptions: {
          expiresIn: configService.get<string>('JWT_ACCESS_TTL', '15m'),
          issuer: configService.get<string>('JWT_ISSUER', 'gp-ecsaams'),
          audience: configService.get<string>('JWT_AUDIENCE', 'gp-ecsaams-users'),
        },
      }),
    }),
  ],
  providers: [SecurityService, JwtStrategy],
  exports: [SecurityService],
})
export class SecurityModule {}
