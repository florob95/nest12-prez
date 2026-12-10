import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { CreateDogDto } from './dog.schema.js';

export interface Dog extends CreateDogDto {
  id: number;
  secretOwnerEmail: string; // donnée interne, jamais renvoyée au client
}

@Injectable()
export class DogsService {
  private readonly logger = new Logger(DogsService.name);

  private readonly dogs: Dog[] = [
    {
      id: 1,
      name: 'Rex',
      age: 3,
      breed: 'Labrador',
      secretOwnerEmail: 'rex@example.com',
    },
  ];

  create(dto: CreateDogDto): Dog {
    const dog: Dog = {
      id: this.dogs.length + 1,
      ...dto,
      secretOwnerEmail: 'hidden@example.com',
    };
    this.dogs.push(dog);
    // Nest 12 : structuredParams activé par défaut, l'objet est attaché à l'entrée de log
    // (au lieu d'être affiché comme un second message). `structuredParams: false` pour l'ancien rendu.
    this.logger.log('Dog created', { id: dog.id, name: dog.name });
    return dog;
  }

  findAll(limit: number): Dog[] {
    return this.dogs.slice(0, limit);
  }

  findOldest(): Dog {
    return this.dogs.reduce((a, b) => (b.age > a.age ? b : a));
  }

  findOne(id: number): Dog {
    const dog = this.dogs.find((c) => c.id === id);
    if (!dog) {
      // Nest 12 : errorCode est sérialisé dans le corps de la réponse
      throw new NotFoundException(`Dog #${id} not found`, {
        errorCode: 'DOG_NOT_FOUND',
      });
    }
    return dog;
  }
}
