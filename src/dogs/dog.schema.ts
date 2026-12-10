import { z } from 'zod';

// Un seul schéma = validation + type TypeScript (plus de DTO class-validator)
export const createDogSchema = z.object({
  name: z.string().min(1),
  age: z.number().int().min(0).max(30),
  breed: z.string().optional(),
});
export type CreateDogDto = z.infer<typeof createDogSchema>;

export const listDogsQuerySchema = z.object({
  limit: z.coerce.number().int().positive().max(100).default(10),
});
export type ListDogsQuery = z.infer<typeof listDogsQuerySchema>;

export const dogIdSchema = z.coerce.number().int().positive();

// Schéma de sortie : Zod retire les champs non déclarés (ex. secretOwnerEmail)
export const dogResponseSchema = z.object({
  id: z.number(),
  name: z.string(),
  age: z.number(),
  breed: z.string().optional(),
});
export type DogResponse = z.infer<typeof dogResponseSchema>;
