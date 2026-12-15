import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import 'dotenv/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: '*' });
  const port = process.env.PORT || 3001;
  await app.listen(port);
  console.log('Bharat OS API running on http://localhost:' + port + '/api/health');
}
bootstrap();