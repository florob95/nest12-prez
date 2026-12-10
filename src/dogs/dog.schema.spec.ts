import { createDogSchema, dogResponseSchema } from './dog.schema.js';

describe('dog schemas (Zod)', () => {
  it('accepte un chien valide', () => {
    expect(createDogSchema.safeParse({ name: 'Rex', age: 3 }).success).toBe(
      true,
    );
  });

  it('refuse un âge invalide', () => {
    expect(createDogSchema.safeParse({ name: 'Rex', age: -1 }).success).toBe(
      false,
    );
  });

  it('retire les champs internes en sortie', () => {
    const out = dogResponseSchema.parse({
      id: 1,
      name: 'Rex',
      age: 3,
      secretOwnerEmail: 'x@y.z',
    });
    expect(out).not.toHaveProperty('secretOwnerEmail');
  });
});
