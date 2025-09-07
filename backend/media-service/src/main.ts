import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  const configService = app.get(ConfigService);
  
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));

  app.enableCors({
    origin: [
      'http://localhost:3001',
      'http://localhost:3000',
    ],
    credentials: true,
  });

  const port = configService.get('PORT') || 3004;
  await app.listen(port);
  
  console.log(`📁 Media Service running on port ${port}`);
}

bootstrap();