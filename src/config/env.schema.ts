import { z } from 'zod';

// Nest 12 : ConfigModule accepte n'importe quel Standard Schema (Zod, Valibot, ArkType...)
export const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
});

export type Env = z.infer<typeof envSchema>;
