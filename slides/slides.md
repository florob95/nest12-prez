---
theme: default
title: Migrer de NestJS 11 à 12
info: |
  TypeScript 6, ESM, validation par Standard Schema (Zod) et Rspack.
  Source : https://docs.nestjs.com/migration-guide
colorSchema: dark
highlighter: shiki
lineNumbers: false
transition: slide-left
mdc: true
layout: cover
class: text-center
---

<div class="pill">NestJS 11 → 12</div>

# Migrer vers NestJS 12

TypeScript 6 · ESM · validation sans classes avec Zod · Rspack à la place de Webpack

<div class="muted mt-12 text-sm">Guide officiel : docs.nestjs.com/migration-guide</div>

---

# Au programme

<div class="grid grid-cols-3 gap-6 mt-10">
  <div class="card">
    <div class="big">1</div>
    <h3>ESM</h3>
    <p>Nest est livré en ESM. Votre app peut rester en CJS… ou passer en ESM.</p>
  </div>
  <div class="card">
    <div class="big">2</div>
    <h3>Standard Schema</h3>
    <p>Zod, Valibot, ArkType directement dans <code>@Body()</code>. Plus besoin de class-validator.</p>
  </div>
  <div class="card">
    <div class="big">3</div>
    <h3>Rspack</h3>
    <p>Webpack n'est plus recommandé. <code>--builder rspack</code> le remplace.</p>
  </div>
</div>

<div class="mt-10 muted">+ prérequis (dont <strong>TypeScript 6</strong>), commande d'upgrade et les breaking changes qui piquent</div>

---

# Avant de commencer : Node.js

| Usage | Versions supportées |
| --- | --- |
| **Exécuter** une app Nest 12 | Node **20.19+** ou **22.12+** (21.x non supporté) |
| **CLI** (`nest new`, `generate`, `upgrade`) | Node **22.22.3+**, **24.15+** ou **26+** (23.x et 25.x exclus) |
| Tests **Jest** sur des paquets ESM-only | Node **24.9+** |

<br>

> AWS Lambda en CommonJS (runtimes Node 20, 22, 24) : ajouter
> `NODE_OPTIONS=--experimental-require-module`.

---

# L'upgrade en une commande

```bash
# 1. Mettre à jour la CLI globale
npm i -g @nestjs/cli@12

# 2. Prévisualiser : rien n'est écrit, on obtient le rapport
nest upgrade --dry-run

# 3. Appliquer
nest upgrade
```

<div class="grid grid-cols-2 gap-6 mt-6">
<div>

**Ce qu'elle fait**
- passe tous les `@nestjs/*` en v12
- TypeScript → **v6** (peer de schematics v12)
- Jest → v30
- applique les changements de config mécaniques

</div>
<div>

**Ce qu'elle ne fait pas**
- les changements de comportement : elle les **liste** dans le rapport
- la migration ESM de *votre* code (optionnelle)

</div>
</div>

---
layout: section
---

<div class="pill">Prérequis</div>

# TypeScript 6 est obligatoire

<div class="muted mt-4">Le détail qu'on oublie, et qui casse le build</div>

---

# Pourquoi TS 6 ?

- `@nestjs/schematics` v12 déclare **TypeScript 6 en peer dependency**
- Avec TypeScript 5, **npm refuse d'installer** la CLI v12
- `nest upgrade` s'en charge, sinon à la main :

```bash
npm i -D @nestjs/cli@latest @nestjs/schematics@latest typescript@^6
```

<div class="mt-4 muted">TS 6 est la dernière version écrite en JS. <strong>TS 7</strong> (le portage en Go) arrive juste derrière et supprimera tout ce que la 6 déprécie.</div>

---

# TS 6 change des valeurs par défaut

<div class="grid grid-cols-2 gap-6">
<div>

| Option | Nouveau défaut |
| --- | --- |
| `strict` | **`true`** |
| `module` | **`esnext`** |
| `target` | `es2025` |
| `types` | **`[]`** |
| `rootDir` | dossier du `tsconfig.json` |

</div>
<div>

**Ce que ça casse si l'option n'est pas écrite**
- `types: []` : plus de `process`, `Buffer`… → `"types": ["node"]` (+ `jest` ou `vitest/globals`)
- `rootDir` : le build sort dans `dist/src/main.js` → `"rootDir": "./src"`
- `module` : un tsconfig sans `module` émet de l'ESM
- `strict` : des erreurs de type apparaissent d'un coup

</div>
</div>

<div class="mt-2 muted">Réflexe : écrire <strong>explicitement</strong> ces options dans le tsconfig avant d'upgrader.</div>

---

# TS 6 déprécie (et TS 7 supprimera)

<div class="grid grid-cols-2 gap-6">
<div>

```json
{
  "compilerOptions": {
    "moduleResolution": "node",   // ❌ → "nodenext"
    "baseUrl": "./",              // ❌ → paths préfixés
    "esModuleInterop": false,     // ❌ toujours true
    "target": "es5",              // ❌ minimum ES2015
    "downlevelIteration": true    // ❌
  }
}
```

</div>
<div>

- `baseUrl` ne sert plus de racine : `"@app/*": ["./src/app/*"]`
- `esModuleInterop` forcé : `import * as express` peut devoir devenir `import express`
- Rustine temporaire :

```json
"ignoreDeprecations": "6.0"
```

…qui ne marchera plus en TS 7.

</div>
</div>

---
layout: section
---

<div class="pill">1 / 3</div>

# ESM

---

# Ce qui change vraiment

- Tous les paquets core de Nest sont publiés en **ESM**
- Une app **CommonJS continue de tourner** grâce à `require(esm)` dans Node
- Passer **votre** app en ESM est **optionnel** et ne fait pas partie de l'upgrade v12
- `nest new` demande maintenant **ESM ou CommonJS**

```bash
nest new my-api --type esm   # Vitest par défaut
nest new my-api --type cjs   # Jest par défaut
```

<div class="mt-4 muted">Tous les nouveaux projets utilisent <strong>oxlint</strong> à la place d'ESLint.</div>

---

# Passer son app en ESM (1/2)

<div class="grid grid-cols-2 gap-6">
<div>

`package.json`

```json {3}
{
  "name": "my-api",
  "type": "module"
}
```

C'est **l'interrupteur** : à partir de là chaque `.ts` est émis en ESM.

</div>
<div>

`tsconfig.json`

```json {3-6}
{
  "compilerOptions": {
    "module": "nodenext",
    "moduleResolution": "nodenext",
    "resolvePackageJsonExports": true,
    "target": "ES2023"
  }
}
```

</div>
</div>

---

# Passer son app en ESM (2/2)

```ts {1-3|5-6}
// Imports relatifs : l'extension .js devient obligatoire
- import { DogsService } from './dogs.service';
+ import { DogsService } from './dogs.service.js';

- const views = join(__dirname, 'views');
+ const views = join(import.meta.dirname, 'views');
```

<br>

> ⚠️ Ça change l'émission de **tous** les fichiers : faites la migration **en une seule passe**,
> pas fichier par fichier.

---

# Le piège : les tests

<div class="grid grid-cols-2 gap-8 mt-4">
<div class="card">

### Rester sur Jest
- Jest ne charge les paquets ESM-only v12 qu'à partir de **Node 24.9**
- `nest upgrade` passe Jest en **v30**

</div>
<div class="card">

### Passer à Vitest
- Défaut des nouveaux projets ESM
- `@nestjs/testing` reste agnostique : vos `Test.createTestingModule()` ne bougent pas

</div>
</div>

```ts
import { Test } from '@nestjs/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { DogsService } from './dogs.service.js';
```

---
layout: section
---

<div class="pill">2 / 3</div>

# Validation : Standard Schema

---

# Avant : une classe + des décorateurs

```ts
import { IsInt, IsString, Min } from 'class-validator';

export class CreateDogDto {
  @IsString()
  name: string;

  @IsInt()
  @Min(0)
  age: number;
}

// main.ts
app.useGlobalPipes(new ValidationPipe({ transform: true }));
```

<div class="muted">class-validator + class-transformer… et le type vit à côté de la règle.</div>

---

# Après : un schéma Zod

```ts {1-8|10-11}
import { z } from 'zod';

export const createDogSchema = z.object({
  name: z.string().min(1),
  age: z.number().int().min(0),
});

export type CreateDogDto = z.infer<typeof createDogSchema>;

// main.ts
app.useGlobalPipes(new StandardSchemaValidationPipe());
```

- Le **type est déduit du schéma** : une seule source de vérité
- Marche avec tout ce qui implémente **Standard Schema** : Zod, Valibot, ArkType

---

# Dans le contrôleur

```ts {all|8|13}
import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { z } from 'zod';
import { createDogSchema, type CreateDogDto } from './dog.schema.js';

@Controller('dogs')
export class DogsController {
  @Post()
  create(@Body({ schema: createDogSchema }) body: CreateDogDto) {
    return this.dogsService.create(body);
  }

  @Get(':id')
  findOne(@Param('id', { schema: z.coerce.number().int().positive() }) id: number) {
    return this.dogsService.findOne(id);
  }
}
```

Option `schema` disponible sur `@Body`, `@Query`, `@Param` et `@RawBody`.

---

# Côté réponse : sérialisation

```ts
import { SerializeOptions, StandardSchemaSerializerInterceptor, UseInterceptors } from '@nestjs/common';

const dogResponseSchema = z.object({
  id: z.number(),
  name: z.string(),
  // pas de champ "ownerEmail" : il ne sort jamais
});

@Get(':id')
@UseInterceptors(StandardSchemaSerializerInterceptor)
@SerializeOptions({ schema: dogResponseSchema })
findOne(@Param('id', { schema: z.coerce.number() }) id: number) { … }
```

<div class="muted">Remplace <code>ClassSerializerInterceptor</code> + <code>@Exclude()</code>, sans class-transformer.</div>

> Piège : si le handler renvoie un tableau, le schéma est appliqué **à chaque élément**.
> Donnez le schéma de l'élément, pas `dogResponseSchema.array()` (sinon 500).

---

# Et la config aussi

```ts
import { ConfigModule } from '@nestjs/config';
import { z } from 'zod';

ConfigModule.forRoot({
  validationSchema: z.object({
    PORT: z.coerce.number().default(3000),
    DATABASE_URL: z.url(),
  }),
});
```

- `validationSchema` accepte **n'importe quel Standard Schema**
- Joi fonctionne toujours mais demande **Joi v18+**
- Les options propres à Joi passent sous `validationOptions.libraryOptions`

---

# Rien ne vous oblige à tout réécrire

<div class="grid grid-cols-2 gap-8 mt-6">
<div class="card">

### Toujours supporté
- `ValidationPipe` + class-validator
- `ClassSerializerInterceptor`
- Nouveau : `errorFormat: 'list' | 'grouped'` sur `ValidationPipe`

</div>
<div class="card">

### Stratégie conseillée
- Upgrade v12 d'abord, sans toucher aux DTO
- Les **nouveaux** endpoints en Zod
- Migrer les anciens DTO au fil de l'eau

</div>
</div>

---
layout: section
---

<div class="pill">3 / 3</div>

# Webpack → Rspack

---

# Webpack n'est plus recommandé

| Nest 11 | Nest 12 |
| --- | --- |
| `nest build --webpack` | `nest build --builder rspack` |
| `--webpackPath webpack.config.js` | `--rspackPath rspack.config.js` |
| Webpack par défaut en monorepo | **Rspack par défaut** en monorepo |

<br>

- `--webpack` et `--webpackPath` sont **dépréciés**
- Rspack : API compatible Webpack, écrit en Rust, builds bien plus rapides
- Nouveaux flags : `--no-type-check`, `--emit-declarations`, `--silent`, `--parallel` (monorepo + `--all`)

---

# Configurer Rspack

`nest-cli.json`

```json {4-6}
{
  "$schema": "https://json.schemastore.org/nest-cli",
  "sourceRoot": "src",
  "compilerOptions": {
    "builder": { "type": "rspack" }
  }
}
```

Besoin d'une config perso ? `rspack.config.js` à la racine, ou :

```json
"builder": { "type": "rspack", "options": { "configPath": "rspack.config.js" } }
```

<div class="muted">À installer : <code>@rspack/core</code> et <code>webpack-node-externals</code> en devDependencies. Bonus : <code>bundleDependencies</code> embarque les node_modules dans le bundle.</div>

---

# Les autres breaking changes à surveiller

<div class="text-sm">

| Sujet | Changement |
| --- | --- |
| Lifecycle hooks | exécutés **par niveau de hiérarchie** des composants : l'ordre peut changer |
| `@Optional()` | plus hérité par un constructeur redéclaré → `UnknownDependenciesException` |
| Logger | `structuredParams` activé par défaut (`false` pour l'ancien format) |
| Pipes | signatures de `transform` plus strictes, `ArgumentMetadata<T>` générique |
| Terminus | ancienne API `HealthIndicator` supprimée → `HealthIndicatorService` |
| GraphQL | GraphiQL par défaut, `subscriptions-transport-ws` supprimé |
| NATS | v3 : `@nats-io/transport-node`, plus de `StringCodec` / `JSONCodec` |

</div>

---

# À connaître aussi

<div class="grid grid-cols-3 gap-6 mt-6">
<div class="card">

### `errorCode`

```ts
throw new NotFoundException(
  'Dog not found',
  {
    errorCode: 'DOG_NOT_FOUND',
  },
);
```

Code machine dans le JSON d'erreur.

</div>
<div class="card">

### Conflits de routes

```ts
NestFactory.create(AppModule, {
  routeConflictPolicy: {
    duplicate: 'error',
    shadow: 'warn',
  },
});
```

Détecte un `:id` qui masque `oldest`.

</div>
<div class="card">

### Observabilité

`@nestjs/observe` : SDK natif, branché via l'option `instrument` de `NestFactory.create`.

<div class="muted mt-2">Rien à migrer, à essayer.</div>

</div>
</div>

---

# Checklist de migration

<div class="grid grid-cols-2 gap-8">
<div>

### Upgrade (obligatoire)
1. Node à jour (CLI : 22.22.3+ ou 24.15+)
2. **TypeScript 6** + options du tsconfig explicites
3. `npm i -g @nestjs/cli@12`
4. `nest upgrade --dry-run` puis `nest upgrade`
5. Lire le rapport (hooks, `@Optional()`, logger)
6. Tests verts (Jest 30 sur Node 24.9+, ou Vitest)

</div>
<div>

### Modernisation (optionnelle)
1. `"type": "module"` + tsconfig `nodenext`
2. Imports en `.js`, `import.meta.dirname`
3. `StandardSchemaValidationPipe` + Zod
4. `builder: rspack` dans `nest-cli.json`
5. Vitest + oxlint

</div>
</div>

---
layout: center
class: text-center
---

# Le projet d'exemple

NestJS 12 · TypeScript 6 · ESM · Zod · Rspack · Vitest

<div class="mt-8 muted">Démo : validation d'un <code>POST /dogs</code>, erreurs 400 renvoyées par le pipe, <code>errorCode</code> sur le 404, conflit de routes détecté au boot, build Rspack</div>

---
layout: center
class: text-center
---

# Merci !

<div class="pill mt-4">Questions ?</div>

<div class="mt-10 muted text-sm">

docs.nestjs.com/migration-guide

</div>
