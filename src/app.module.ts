import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DogsModule } from './dogs/dogs.module.js';
import { envSchema } from './config/env.schema.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validationSchema: envSchema }),
    DogsModule,
  ],
})
export class AppModule {}
