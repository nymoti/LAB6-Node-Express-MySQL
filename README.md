# LAB 6 : Intégration MySQL avec Node.js et Express (mysql2, pool de connexions)

API REST de gestion de produits et de catégories, avec les données dans MySQL : pool de connexions `mysql2`, requêtes paramétrées, recherche avec filtres et pagination, et transaction.

## Prérequis

- Node.js 18 ou plus récent (testé avec Node.js 24)
- MySQL 8 (testé avec MySQL 8.4)

## Installation

1. Créer la base, l'utilisateur et les tables en tant que `root` :

```bash
mysql -u root -p < sql/create_database.sql
mysql -u root -p < sql/seed_data.sql
```

Le script crée l'utilisateur `lab_user` / `LabPass123!`, avec des droits limités à la base `lab_product` (et non à tout le serveur).

2. Installer les dépendances et créer le fichier `.env` :

```bash
npm install
cp .env.example .env
```

3. Lancer le serveur :

```bash
npm start        # node src/app.js
npm run dev      # nodemon, redémarre à chaque modification
npm test         # tests automatisés (MySQL doit être démarré)
```

Le fichier `.env` n'est pas versionné (voir `.gitignore`) ; `.env.example` sert de modèle.

## Structure

```text
sql/
├── create_database.sql      base, utilisateur, tables categories et products
└── seed_data.sql            données d'exemple
tests/
└── api.test.js              tests des endpoints (node:test + supertest)
src/
├── app.js                   application Express, exportée pour les tests
├── config/db.js             pool de connexions mysql2
├── repositories/            requêtes SQL paramétrées
├── services/                logique métier et transaction
├── controllers/             lecture de la requête et réponse HTTP
├── routes/                  productRoutes.js, categoryRoutes.js
└── middlewares/             validation.js, errorHandler.js
```

## Endpoints

### Produits

| Méthode | URL | Statut |
|---------|-----|--------|
| GET | `/api/products` | 200 |
| GET | `/api/products/search` | 200, 400 si un paramètre est invalide |
| GET | `/api/products/:id` | 200, 400, 404 |
| POST | `/api/products` | 201, 400 |
| POST | `/api/products/with-category` | 201, 400 |
| PUT | `/api/products/:id` | 200, 400, 404 |
| DELETE | `/api/products/:id` | 204, 404 |

### Catégories

| Méthode | URL | Statut |
|---------|-----|--------|
| GET | `/api/categories` | 200 |
| GET | `/api/categories/:id` | 200, 400, 404 |
| POST | `/api/categories` | 201, 400, 409 si le nom existe déjà |
| PUT | `/api/categories/:id` | 200, 400, 404, 409 |
| DELETE | `/api/categories/:id` | 200, 404 |

Règles de validation : nom de produit d'au moins 3 caractères, prix supérieur à 0, `category_id` facultatif, nom de catégorie d'au moins 2 caractères.

### Recherche

`GET /api/products/search?name=&minPrice=&maxPrice=&categoryId=&limit=&offset=&sort=&order=`

| Paramètre | Rôle | Défaut |
|-----------|------|--------|
| `name` | partie du nom | |
| `minPrice`, `maxPrice` | intervalle de prix | |
| `categoryId` | catégorie | |
| `limit` | nombre de résultats (1 à 100) | 10 |
| `offset` | résultats à ignorer | 0 |
| `sort` | `id`, `name` ou `price` | `id` |
| `order` | `asc` ou `desc` | `asc` |

La réponse contient `total`, `limit`, `offset` et `data`.

### Transaction

`POST /api/products/with-category` crée un produit et sa catégorie si elle n'existe pas encore, dans une seule transaction. En cas d'erreur, rien n'est enregistré.

```json
{ "name": "Lampe de bureau", "price": 29.9, "category_name": "Éclairage" }
```

La réponse indique si la catégorie a été créée (`"categoryCreated": true`) ou réutilisée (`false`).

## Corrections apportées au code du lab

- **Routes.** `productRoutes.js` et `categoryRoutes.js` sont écrites, avec `/search` déclarée avant `/:id`, sinon Express prendrait « search » pour un id.
- **Suppression de catégorie.** `const products = await productRepo.getAll()` (et non `const [products]`, qui ne prend que le premier produit), et comparaison avec `Number(id)`, car l'id de l'URL est une chaîne.
- **Catégorie facultative.** `category_id ?? null` : `mysql2` refuse une valeur `undefined`.
- **Recherche.** Elle utilise `pool.query`, car `LIMIT ? OFFSET ?` échoue avec `pool.execute` sur MySQL 8.0.22 et plus.
- **Tri.** La colonne de tri est choisie dans une liste autorisée (`id`, `name`, `price`) : `ORDER BY ${sort}` permettrait une injection SQL.
- **Gestion des erreurs.** `ER_DUP_ENTRY` donne 409, une catégorie inexistante 400, et toute erreur inconnue (MySQL indisponible par exemple) 500 au lieu de 400.
- **Transaction.** Elle est exposée par `POST /api/products/with-category`.
- **Droits MySQL.** `GRANT ALL ON lab_product.*` au lieu de `*.*`.

## Tests

### Tests automatisés

```bash
npm test
```

18 tests avec `node:test` et `supertest`, sur la vraie base `lab_product` :

- catégories : création (201), doublon (409), nom trop court (400), lecture et 404 ;
- produits : création avec et sans catégorie, données invalides et catégorie inexistante (400), lecture (200, 404, 400), modification ;
- recherche : filtre par catégorie, par prix avec tri décroissant et `limit`, tri non autorisé (400) ;
- transaction : création puis réutilisation de la catégorie ;
- suppression : la catégorie supprimée détache ses produits, suppression d'un produit puis 404, route inconnue (404).

Les tests créent leurs propres données (avec un suffixe unique) et les suppriment à la fin : les données de la base ne changent pas.

### Postman

Avec Postman : importer `postman/Lab6-MySQL-API.postman_collection.json`, puis lancer **Run collection**, le serveur étant démarré. La collection peut être relancée plusieurs fois.

```bash
npx newman run postman/Lab6-MySQL-API.postman_collection.json
```

## Exécution

**Démarrage du serveur** : le serveur écoute sur le port 3000 et se connecte à `lab_product` avec `lab_user`.

![Démarrage](docs/captures/01-demarrage.png)

**Démonstration des endpoints** : recherche filtrée et triée, injection refusée dans `sort` (400), produit sans catégorie, catégorie inexistante (400), transaction qui crée puis réutilise la catégorie « Bureau », doublon (409), et suppression d'une catégorie qui détache 2 produits.

![Démonstration](docs/captures/02-demonstration.png)

**Données en base** : après la démonstration, les produits de la catégorie supprimée ont `category_id = NULL` (clé étrangère `ON DELETE SET NULL`), et les deux produits de la transaction sont rattachés à « Bureau ».

![Base de données](docs/captures/03-base-de-donnees.png)

**Collection Postman exécutée avec Newman** : 21 requêtes et 29 assertions, aucun échec.

![Tests Newman](docs/captures/04-tests-newman.png)

**Tests automatisés** : `npm test` exécute les 18 tests, tous réussis.

![Tests automatisés](docs/captures/05-tests-automatises.png)
