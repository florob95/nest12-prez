import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  SerializeOptions,
  StandardSchemaSerializerInterceptor,
  UseInterceptors,
} from '@nestjs/common';
import {
  dogIdSchema,
  dogResponseSchema,
  createDogSchema,
  listDogsQuerySchema,
  type CreateDogDto,
  type ListDogsQuery,
} from './dog.schema.js';
import { DogsService } from './dogs.service.js';

@Controller('dogs')
@UseInterceptors(StandardSchemaSerializerInterceptor)
// Schéma de réponse appliqué à toute la classe. Pour un tableau, il est appliqué à chaque élément.
@SerializeOptions({ schema: dogResponseSchema })
export class DogsController {
  constructor(private readonly dogsService: DogsService) {}

  @Post()
  create(@Body({ schema: createDogSchema }) dto: CreateDogDto) {
    return this.dogsService.create(dto);
  }

  @Get()
  findAll(@Query({ schema: listDogsQuerySchema }) query: ListDogsQuery) {
    return this.dogsService.findAll(query.limit);
  }

  @Get(':id')
  findOne(@Param('id', { schema: dogIdSchema }) id: number) {
    return this.dogsService.findOne(id);
  }

  // Volontairement après ':id' pour montrer routeConflictPolicy (voir main.ts)
  @Get('oldest')
  findOldest() {
    return this.dogsService.findOldest();
  }
}
