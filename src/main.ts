import { Logger, StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js'; // ESM : extension .js obligatoire

const app = await NestFactory.create(AppModule, {
  // Nest 12 (opt-in) : signale au boot les routes en double ou masquées.
  // Ici GET /dogs/oldest est déclarée après GET /dogs/:id → warning au démarrage.
  routeConflictPolicy: { duplicate: 'error', shadow: 'warn' },
  // Sans la ligne suivante, GET /dogs/oldest tombe sur :id → 400.
  // Décommentez-la : les segments littéraux passent avant les paramètres (et le warning disparaît).
  // routeResolutionStrategy: 'specificity',
});

// Valide tous les @Body/@Query/@Param qui déclarent un { schema }
app.useGlobalPipes(new StandardSchemaValidationPipe());

const port = app.get(ConfigService).get<number>('PORT', 3000);
await app.listen(port); // top-level await, possible grâce à ESM

// ESM : plus de __dirname, on utilise import.meta.dirname
new Logger('Bootstrap').log(
  `Listening on http://localhost:${port} (from ${import.meta.dirname})`,
);
