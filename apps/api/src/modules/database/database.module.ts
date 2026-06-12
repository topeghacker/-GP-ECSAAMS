import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { databaseSchemas } from './schemas';

@Module({
  imports: [
    ConfigModule,
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri: configService.get<string>('MONGODB_URI', 'mongodb://localhost:27017/gp_ecsaams?replicaSet=rs0'),
        dbName: configService.get<string>('MONGODB_DB_NAME', 'gp_ecsaams'),
        autoIndex: configService.get<string>('NODE_ENV', 'development') !== 'production',
        sanitizeFilter: true,
        maxPoolSize: 20,
        minPoolSize: 5,
        serverSelectionTimeoutMS: 5000,
        retryWrites: true,
      }),
    }),
    MongooseModule.forFeature(databaseSchemas),
  ],
  exports: [MongooseModule],
})
export class DatabaseModule {}
