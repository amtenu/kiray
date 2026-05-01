import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, //  unknown fields are removed
      transform: true, // transforms types automatically
    }),
  );

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // strips unknown fields
      transform: true, // Query param "1" > number 1
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('Kiray API')
    .setDescription('Calgary Real Estate Marketplace API')
    .setVersion('1.0')
    .addBearerAuth() //  adds JWT auth to Swagger UI
    .build();

  //creates Swagger document after scan all decoarators
  const document = SwaggerModule.createDocument(app, config);

  // serves Swagger UI at /api/docs
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(`Server running on http://localhost:${port}`);
  console.log(`API docs are  available at http://localhost:${port}/api/docs`);
}
bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
