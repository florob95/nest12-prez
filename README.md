# nest12-demo

Projet d'exemple pour la présentation **« Migrer de NestJS 11 à 12 »**.
Il montre les trois changements clés du [guide de migration](https://docs.nestjs.com/migration-guide) :

1. **ESM** : `"type": "module"`, imports relatifs en `.js`, top-level await, `import.meta.dirname`.
2. **Validation agnostique (Standard Schema)** : Zod à la place de class-validator / class-transformer.
3. **Rspack** comme builder à la place de Webpack.

Testé avec Node 22.23, `@nestjs/*` 12.6.3, `@nestjs/cli` 12.0.15, Zod 4, `@rspack/core` 2.3.

## Lancer

```bash
npm install          # Node >= 20.19 (>= 22.22.3 pour utiliser le CLI `nest g`)
npm run start:dev    # build Rspack + watch, http://localhost:3000
npm test             # Vitest (unitaires)
npm run test:e2e     # Vitest + supertest
npm run lint         # oxlint
```

Les requêtes de démo sont dans [`requests.http`](./requests.http) (REST Client VS Code / IntelliJ).

> `.npmrc` contient `legacy-peer-deps=true` : sans ça, npm 10 plante (`Cannot read properties of null (reading 'edgesOut')`) en résolvant les peer deps optionnelles du CLI.

## 1. ESM

| Nest 11 (CommonJS) | Nest 12 (ESM) |
|---|---|
| pas de `"type"` dans `package.json` | `"type": "module"` |
| `module: "commonjs"` | `module` / `moduleResolution: "nodenext"` + `resolvePackageJsonExports` |
| `import { X } from './x'` | `import { X } from './x.js'` |
| `__dirname` | `import.meta.dirname` |
| `bootstrap()` | top-level `await` dans `main.ts` |

Les paquets `@nestjs/*` v12 sont publiés en ESM. Une appli CommonJS continue de marcher (via `require(esm)`), la migration de **votre** code est optionnelle. `nest new --type esm` génère directement ce setup, avec Vitest et oxlint.

Voir [`src/main.ts`](./src/main.ts) et [`tsconfig.json`](./tsconfig.json).

## 2. Validation avec Zod

Un schéma Zod remplace la classe DTO + décorateurs class-validator, et donne le type via `z.infer` :

```ts
// src/dogs/dog.schema.ts
export const createDogSchema = z.object({
  name: z.string().min(1),
  age: z.number().int().min(0).max(30),
  breed: z.string().optional(),
});
export type CreateDogDto = z.infer<typeof createDogSchema>;
```

```ts
// src/main.ts
app.useGlobalPipes(new StandardSchemaValidationPipe());

// src/dogs/dogs.controller.ts
@Post()
create(@Body({ schema: createDogSchema }) dto: CreateDogDto) { ... }

@Get(':id')
findOne(@Param('id', { schema: z.coerce.number().int().positive() }) id: number) { ... }
```

**Sérialisation** : `StandardSchemaSerializerInterceptor` + `@SerializeOptions({ schema })` filtre la réponse (ici `secretOwnerEmail` n'est jamais renvoyé). Quand le handler renvoie un tableau, le schéma est appliqué **à chaque élément** : on passe donc `dogResponseSchema`, pas `dogResponseSchema.array()`.

**Config** : `ConfigModule.forRoot({ validationSchema: envSchema })` accepte aussi un schéma Zod ([`src/config/env.schema.ts`](./src/config/env.schema.ts)).

**Bonus Nest 12** : `new NotFoundException('...', { errorCode: 'DOG_NOT_FOUND' })` ajoute `errorCode` au JSON de l'erreur.

Rien n'est spécifique à Zod : Valibot, ArkType ou tout autre lib compatible [Standard Schema](https://standardschema.dev) fonctionne pareil. class-validator reste supporté.

## 3. Rspack au lieu de Webpack

```json
// nest-cli.json
{
  "compilerOptions": {
    "builder": { "type": "rspack" }
  }
}
```

```bash
npm i -D @rspack/core webpack-node-externals
```

Rspack (écrit en Rust, compatible avec l'API Webpack) compile ce projet en ~30 ms. C'est le builder par défaut des monorepos Nest 12. Les flags `--webpack` / `--webpackPath` sont dépréciés au profit de `--builder rspack` / `--rspackPath`.

## Structure

```
src/
  main.ts                 bootstrap ESM + pipe global Standard Schema
  app.module.ts           ConfigModule validé par Zod
  config/env.schema.ts
  dogs/
    dog.schema.ts         schémas Zod (entrée, query, param, sortie)
    dogs.controller.ts    @Body/@Query/@Param({ schema }) + serializer
    dogs.service.ts       données en mémoire, errorCode
test/app.e2e-spec.ts      tests e2e Vitest
```

## Présentation (Slidev)

Le deck est dans `slides/` (contenu : `slides/slides.md`, thème : `slides/styles/index.css`).

```bash
npm run slides          # lance Slidev sur http://localhost:3030
npm run slides:build    # version statique dans slides/dist/
npm run slides:export   # export PDF (nécessite playwright-chromium)
```

Après un clone neuf : `npm install && npm run slides:install`.

## TypeScript 6 et autres points du guide

- **TypeScript 6 est obligatoire** : `@nestjs/schematics` v12 l'exige en peer dependency. TS 6 change des défauts (`strict: true`, `module: esnext`, `types: []`, `rootDir`), d'où les options écrites explicitement dans [`tsconfig.json`](./tsconfig.json).
- **errorCode** sur les exceptions HTTP : `GET /dogs/99`.
- **routeConflictPolicy** : `GET /dogs/oldest` est déclarée après `/dogs/:id`, Nest le signale au boot et la requête renvoie 400 ; décommenter `routeResolutionStrategy: 'specificity'` dans [`src/main.ts`](./src/main.ts) la corrige.
- **Logger `structuredParams`** (actif par défaut) : log de `POST /dogs` dans [`dogs.service.ts`](./src/dogs/dogs.service.ts).
