# 📋 Documentation des modifications du Backend

> Application : **MERN Todolist**
> Objectif : adapter le backend existant aux nouvelles exigences (auth JWT, tâches publiques/privées, sécurité, validation) **sans casser la logique métier existante**.

---

## 🎯 Principes respectés

- ✅ Aucune route ni contrôleur existant supprimé
- ✅ Champs anciens conservés (`userId` sur Task, CRUD `/users`)
- ✅ Compatibilité ascendante : les anciennes tâches sans `private`/`createdBy` restent visibles
- ✅ Nouvelles fonctionnalités ajoutées par extension, pas par remplacement

---

## 🐛 Bugs corrigés

### `backend/index.js`
- **`dotenv` était importé deux fois** → suppression du doublon.
- Ajout du middleware **CORS** pour permettre la communication avec le frontend Vite.

---

## 📦 Dépendances ajoutées

```bash
npm install cors
```

Les autres dépendances (`bcryptjs`, `jsonwebtoken`, `express-validator`) étaient déjà présentes.

---

## 🧩 Modèles modifiés

### `models/User.js`
**Nouveaux champs :**
| Champ | Type | Description |
|-------|------|-------------|
| `username` | String, required, unique, min 3 | inchangé mais renforcé |
| `email` | String, required, unique, lowercase | renforcé |
| `password` | String, required, min 6, `select: false` | **NOUVEAU** — hashé via bcrypt |

**Nouvelles méthodes :**
- `pre('save')` → hash automatique du password avec bcrypt (salt 10)
- `matchPassword(plain)` → compare un mot de passe en clair avec le hash
- `toJSON()` → retire le `password` de toute sérialisation (sécurité)

---

### `models/Task.js`
**Champs existants conservés :** `title`, `completed`, `userId`

**Nouveaux champs ajoutés :**
| Champ | Type | Défaut | Description |
|-------|------|--------|-------------|
| `description` | String | `""` | Description longue de la tâche |
| `dueDate` | Date | `null` | Date limite |
| `private` | Boolean | `false` | `true` = visible uniquement par le créateur |
| `createdBy` | ObjectId → User | – | Créateur de la tâche (nouveau champ recommandé) |

**Virtual ajouté :**
- `status` → `"terminé"` si `completed === true`, sinon `"en cours"`

**Hook `pre('save')` :**
- Synchronise automatiquement `userId` ↔ `createdBy` pour garder la rétrocompatibilité.

---

## 🛡️ Middlewares

### `middlewares/auth.js` *(NOUVEAU)*
Middleware `protect` :
- Lit le header `Authorization: Bearer <token>`
- Vérifie le JWT via `process.env.JWT_SECRET`
- Charge le user en base et l'injecte dans `req.user`
- Renvoie `401` si token manquant/invalide/expiré

### `middlewares/error.js` *(amélioré)*
- Gestion plus propre du `statusCode`
- Stack trace cachée en production

### `middlewares/validate.js` *(inchangé)*
- Conservé tel quel : centralise les erreurs `express-validator`

---

## 🛣️ Routes API

### 🔐 Authentification *(NOUVEAU)*

| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| `POST` | `/api/register` | ❌ | Créer un compte → renvoie `{ user, token }` |
| `POST` | `/api/login` | ❌ | Login par `email` OU `username` + `password` → `{ user, token }` |
| `GET` | `/api/me` | ✅ | Renvoie l'utilisateur connecté |

### 👤 Users (CRUD existant — conservé pour rétrocompatibilité)

| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| `POST` | `/api/users` | ❌ | Création directe (legacy) |
| `GET` | `/api/users` | ❌ | Liste (legacy) |
| `GET` | `/api/users/:id` | ❌ | Un user (legacy) |
| `DELETE` | `/api/users/:id` | ❌ | Suppression (legacy) |

### ✅ Tasks *(adaptées — toutes protégées par JWT)*

| Méthode | Route | Description |
|---------|-------|-------------|
| `GET` | `/api/tasks` | Toutes les tâches publiques + tâches privées du user connecté |
| `GET` | `/api/tasks/:id` | Détail d'une tâche (403 si privée et pas créateur) |
| `POST` | `/api/tasks` | Créer une tâche (le `createdBy` est auto = `req.user`) |
| `PUT` | `/api/tasks/:id` | Mise à jour (créateur uniquement) |
| `DELETE` | `/api/tasks/:id` | Suppression (créateur uniquement) |
| `PATCH` | `/api/tasks/:id/completed` | Bascule/définit `completed` (créateur uniquement) |
| `PATCH` | `/api/tasks/:id/private` | Bascule/définit `private` (créateur uniquement) |

> ⚠️ La route legacy `PATCH /api/tasks/:id` a été remplacée par `PUT /api/tasks/:id` (cohérence REST) et complétée par les deux PATCH spécialisés.

---

## 🧠 Logique métier renforcée

### Contrôleur `task.controller.js`

- Helper `isOwner(task, userId)` : vérifie la propriété en regardant `createdBy` ET `userId` (rétrocompatibilité).
- `GetTasks` filtre :
  ```js
  $or: [
    { private: false },
    { private: { $exists: false } },  // anciennes tâches
    { createdBy: userId },
    { userId: userId }
  ]
  ```
- `UpdateTask`, `DeleteTask`, `ToggleCompleted`, `TogglePrivate` → renvoient `403` si l'utilisateur n'est pas le créateur.
- Tous les retours sont **populés** avec `username` et `email` du créateur (jamais le `password`).

### Contrôleur `user.controller.js`
- Nouvelles fonctions : `Register`, `Login`, `Me`
- Helper `generateToken(id)` → JWT signé avec `JWT_SECRET` et expirant selon `JWT_EXPIRES`
- Les anciennes fonctions `NewUser`, `GetUsers`, `GetOneUser`, `DeleteUser` sont **conservées** intactes.

---

## ✅ Validations `express-validator`

- `register` : username (min 3), email valide, password (min 6)
- `login` : password obligatoire + email OU username (validateur custom)
- `tasks POST` : title obligatoire, dueDate ISO8601 si fournie, private booléen

---

## 🔒 Sécurité

| Mesure | Statut |
|--------|--------|
| Password hashé (bcrypt salt 10) | ✅ |
| Password jamais retourné (`select:false` + `toJSON`) | ✅ |
| JWT signé + expiration | ✅ |
| Middleware `protect` sur toutes les routes `/tasks` | ✅ |
| Validation des inputs | ✅ |
| Vérification du créateur sur update/delete/patch | ✅ |
| CORS configuré | ✅ |

---

## 🌍 Variables d'environnement (`.env`)

```env
PORT=5000
MONGO_URI=mongodb+srv://...
JWT_SECRET=monSecret
JWT_EXPIRES=7d
```

Aucune variable n'a été retirée ; le `JWT_EXPIRES` est désormais activement utilisé.

---

## 🚀 Lancer le backend

```bash
cd backend
npm install         # installe cors et les autres deps
npm run dev         # mode développement (nodemon)
# ou
npm start           # production
```

L'API tourne sur `http://localhost:5000/api`.

---

## 🔄 Impacts potentiels sur l'existant

| Élément | Impact | Action de migration |
|---------|--------|---------------------|
| Anciens users sans password | Ne pourront pas se connecter | Recréer via `/api/register` |
| Anciennes tâches sans `createdBy` | Toujours visibles (via fallback `userId`) | Aucune action requise |
| Anciennes tâches sans `private` | Considérées publiques | Aucune action requise |
| Route `PATCH /api/tasks/:id` | Remplacée par `PUT` + 2 PATCH spécialisés | Adapter le client (déjà fait dans le nouveau frontend) |

---

✍️ *Document mis à jour automatiquement lors de la refonte.*
