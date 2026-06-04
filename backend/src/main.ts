import "dotenv/config";

import "reflect-metadata";

import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";

import { AppModule } from "./app.module";
import { warmSupabaseJwks } from "./auth/supabase-access-token";

function requireEnv(name: string): string {
  const v = process.env[name]?.trim();
  if (!v) {
    console.error(
      `[backend] Falta la variable ${name}. Edita backend/.env (copia desde backend/.env.example).`,
    );
    process.exit(1);
  }
  return v;
}

function parseCorsOrigins(): (string | RegExp)[] {
  const raw = process.env.FRONTEND_ORIGIN ?? "http://localhost:3000";
  const origins = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return [...origins, /^http:\/\/localhost:\d+$/];
}

async function bootstrap() {
  requireEnv("SUPABASE_URL");
  requireEnv("SUPABASE_ANON_KEY");
  requireEnv("DATABASE_URL");

  await warmSupabaseJwks();

  const app = await NestFactory.create(AppModule);

  const origin = parseCorsOrigins();
  app.enableCors({
    origin,
    credentials: true,
  });

  app.setGlobalPrefix("api");
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  if (process.env.NODE_ENV !== "production") {
    const swagger = new DocumentBuilder()
      .setTitle("App Minutes API")
      .setDescription("API de gestión de minutas, reuniones y compromisos")
      .setVersion("0.1.0")
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swagger);
    SwaggerModule.setup("docs", app, document);
  }

  const port = Number(process.env.PORT ?? 3001);
  await app.listen(port);
}

bootstrap();
