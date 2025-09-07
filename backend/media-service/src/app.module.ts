import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { MulterModule } from '@nestjs/platform-express';

import { MediaController } from './media/media.controller';
import { MediaService } from './media/media.service';
import { S3Service } from './s3/s3.service';
import { ImageProcessingService } from './processing/image-processing.service';
import { VideoProcessingService } from './processing/video-processing.service';

// Import shared entities
import { User, Media } from '../../shared/entities';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        url: configService.get('DATABASE_URL'),
        entities: [User, Media],
        synchronize: process.env.NODE_ENV === 'development',
        logging: process.env.NODE_ENV === 'development',
      }),
    }),
    TypeOrmModule.forFeature([User, Media]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get('JWT_SECRET'),
        signOptions: { expiresIn: '1d' },
      }),
    }),
    MulterModule.register({
      limits: {
        fileSize: 100 * 1024 * 1024, // 100MB
      },
    }),
    ThrottlerModule.forRoot([{
      ttl: 60000,
      limit: 20, // 20 uploads per minute
    }]),
  ],
  controllers: [MediaController],
  providers: [MediaService, S3Service, ImageProcessingService, VideoProcessingService],
})
export class AppModule {}