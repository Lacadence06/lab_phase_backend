# 🧪 Guide de Tests Postman — TaskFlow API

> Documentation complète pour tester l'API backend de TaskFlow avec Postman.
> Base URL : `http://localhost:5000/api`

---

## 📦 Importation rapide

Deux fichiers sont fournis dans `backend/postman/` :

1. **`TaskFlow.postman_collection.json`** — la collection complète (toutes les routes)
2. **`TaskFlow.postman_environment.json`** — l'environnement (variables `baseUrl`, `token`, `taskId`, etc.)

### Étapes d'import dans Postman

1. Ouvrir **Postman** → bouton **Import** (en haut à gauche)
2. Glisser-déposer les 2 fichiers `.json`
3. En haut à droite, sélectionner l'environnement **« TaskFlow Local »**
4. ✅ Vous pouvez maintenant lancer toutes les requêtes

---

## 🚀 Prérequis

```bash
# Démarrer le backend AVANT les tests
cd backend
npm install
npm run dev
# Le serveur écoute sur http://localhost:5000
```

> ⚠️ Vérifiez que `MONGO_URI` dans `backend/.env` pointe vers une instance MongoDB accessible.

---

## 🗂️ Structure de la collection

```
TaskFlow API
├── 🔐 Auth
│   ├── 1. Register
│   ├── 2. Login (par email)
│   ├── 3. Login (par username)
│   ├── 4. Get me (profil connecté)
│   └── 5. Login - erreur (mauvais mot de passe)
│
├── ✅ Tasks (toutes nécessitent un token JWT)
│   ├── 1. Créer une tâche publique
│   ├── 2. Créer une tâche privée
│   ├── 3. Lister toutes les tâches visibles
│   ├── 4. Détails d'une tâche
│   ├── 5. Mettre à jour une tâche (PUT)
│   ├── 6. Toggle completed (PATCH)
│   ├── 7. Toggle private (PATCH)
│   ├── 8. Supprimer une tâche
│   └── 9. Tentative non autorisée (403)
│
└── 👤 Users (CRUD legacy conservé)
    ├── 1. Liste des utilisateurs
    ├── 2. Un utilisateur par id
    └── 3. Supprimer un utilisateur
```

---

## 📋 Variables d'environnement

| Variable | Valeur initiale | Description |
|----------|-----------------|-------------|
| `baseUrl` | `http://localhost:5000/api` | URL de base de l'API |
| `token` | *(vide — rempli automatiquement)* | JWT après login/register |
| `userId` | *(vide — rempli automatiquement)* | ID de l'utilisateur connecté |
| `taskId` | *(vide — rempli automatiquement)* | ID de la dernière tâche créée |
| `username` | `testuser` | Nom d'utilisateur pour le register |
| `email` | `test@example.com` | Email pour le register |
| `password` | `password123` | Mot de passe pour le register |

> 💡 Les variables `token`, `userId` et `taskId` sont **remplies automatiquement** par les scripts de test après chaque requête.

---

## 🧭 Scénario complet recommandé (dans l'ordre)

### Étape 1 — Créer un compte
**`POST {{baseUrl}}/register`**

```json
{
  "username": "{{username}}",
  "email": "{{email}}",
  "password": "{{password}}"
}
```

✅ **Réponse attendue (201)**
```json
{
  "user": {
    "id": "...",
    "username": "testuser",
    "email": "test@example.com"
  },
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

> Le script de test sauvegarde automatiquement `token` et `userId` dans l'environnement.

---

### Étape 2 — Se connecter (email)
**`POST {{baseUrl}}/login`**

```json
{
  "email": "{{email}}",
  "password": "{{password}}"
}
```

✅ Réponse 200 avec `{ user, token }`. Le token est sauvegardé automatiquement.

---

### Étape 3 — Se connecter (username)
**`POST {{baseUrl}}/login`**

```json
{
  "username": "{{username}}",
  "password": "{{password}}"
}
```

✅ Vérifie que le login fonctionne aussi par username.

---

### Étape 4 — Récupérer son profil
**`GET {{baseUrl}}/me`**

Headers :
```
Authorization: Bearer {{token}}
```

✅ Réponse 200
```json
{
  "id": "...",
  "username": "testuser",
  "email": "test@example.com"
}
```

> ⚠️ Note : le `password` ne doit **jamais** apparaître dans la réponse.

---

### Étape 5 — Créer une tâche publique
**`POST {{baseUrl}}/tasks`**

```json
{
  "title": "Préparer la présentation",
  "description": "Slides + démo de l'application",
  "dueDate": "2026-12-15",
  "private": false
}
```

✅ Réponse 201 avec la tâche créée, populée avec le créateur. `taskId` sauvegardé automatiquement.

---

### Étape 6 — Créer une tâche privée
**`POST {{baseUrl}}/tasks`**

```json
{
  "title": "Note personnelle",
  "description": "Pense à appeler le dentiste",
  "private": true
}
```

✅ Réponse 201, `private: true`.

---

### Étape 7 — Lister les tâches
**`GET {{baseUrl}}/tasks`**

✅ Réponse 200 — un tableau contenant :
- toutes les tâches **publiques** (peu importe le créateur)
- toutes vos tâches **privées**
- ❌ jamais les tâches privées **d'un autre utilisateur**

---

### Étape 8 — Détails d'une tâche
**`GET {{baseUrl}}/tasks/{{taskId}}`**

✅ Réponse 200 avec tous les champs (title, description, dueDate, completed, private, createdBy populé, status virtual).

---

### Étape 9 — Mettre à jour
**`PUT {{baseUrl}}/tasks/{{taskId}}`**

```json
{
  "title": "Préparer la présentation (v2)",
  "description": "Slides + démo + Q&A",
  "dueDate": "2026-12-20",
  "completed": false,
  "private": false
}
```

✅ Réponse 200 avec la tâche mise à jour.

---

### Étape 10 — Marquer comme terminée
**`PATCH {{baseUrl}}/tasks/{{taskId}}/completed`**

```json
{
  "completed": true
}
```

> 💡 Si vous envoyez un body vide `{}`, le statut est inversé (toggle).

✅ Réponse 200 avec `completed: true` et `status: "terminé"`.

---

### Étape 11 — Changer la visibilité
**`PATCH {{baseUrl}}/tasks/{{taskId}}/private`**

```json
{
  "private": true
}
```

> 💡 Body vide `{}` = toggle.

✅ Réponse 200.

---

### Étape 12 — Supprimer
**`DELETE {{baseUrl}}/tasks/{{taskId}}`**

✅ Réponse 200
```json
{
  "message": "Tâche supprimée"
}
```

---

## 🛡️ Tests de sécurité

### Test A — Requête sans token
**`GET {{baseUrl}}/tasks`** sans header `Authorization`

❌ Réponse 401
```json
{
  "message": "Non autorisé : token manquant"
}
```

### Test B — Token invalide
**`GET {{baseUrl}}/tasks`** avec `Authorization: Bearer faketoken`

❌ Réponse 401
```json
{
  "message": "Token invalide ou expiré"
}
```

### Test C — Modifier la tâche d'un autre utilisateur
1. Créer un compte `user1` → créer une tâche
2. Créer un compte `user2` → tenter de PUT/DELETE/PATCH la tâche de `user1`

❌ Réponse 403
```json
{
  "message": "Seul le créateur peut modifier cette tâche"
}
```

### Test D — Accéder à une tâche privée d'un autre utilisateur
1. `user1` crée une tâche avec `private: true` → note son `taskId`
2. Connectez-vous en `user2` → `GET /tasks/:id`

❌ Réponse 403
```json
{
  "message": "Accès refusé"
}
```

### Test E — Username déjà pris
**`POST {{baseUrl}}/register`** avec un username existant

❌ Réponse 400
```json
{
  "message": "Email ou nom d'utilisateur déjà utilisé"
}
```

### Test F — Validation des inputs
**`POST {{baseUrl}}/register`** avec un email invalide
```json
{ "username": "ab", "email": "pas-un-email", "password": "123" }
```

❌ Réponse 400 avec tableau d'erreurs `express-validator`
```json
{
  "errors": [
    { "msg": "Username (min 3 caractères) requis", "path": "username", ... },
    { "msg": "Email invalide", "path": "email", ... },
    { "msg": "Mot de passe (min 6 caractères) requis", "path": "password", ... }
  ]
}
```

---

## 📊 Tableau récapitulatif des codes de réponse

| Code | Signification | Cas typiques |
|------|---------------|--------------|
| `200` | OK | GET/PUT/PATCH/DELETE réussi |
| `201` | Created | POST register / POST tasks réussi |
| `400` | Bad Request | Données invalides, email/username déjà pris |
| `401` | Unauthorized | Token manquant/invalide/expiré, mauvais identifiants |
| `403` | Forbidden | Tentative d'agir sur une ressource d'un autre user |
| `404` | Not Found | Route inexistante, tâche introuvable |
| `500` | Server Error | Erreur serveur (logs à consulter) |

---

## 🔁 Workflow Postman recommandé

```
1. Register             → token sauvegardé
2. Get me               → vérifier le profil
3. POST tasks (public)  → taskId sauvegardé
4. POST tasks (privé)
5. GET tasks            → voir les 2 tâches
6. GET tasks/:id        → détails
7. PUT tasks/:id        → modifier
8. PATCH .../completed  → marquer terminée
9. PATCH .../private    → basculer visibilité
10. DELETE tasks/:id    → supprimer
11. Tests sécurité      → 401, 403
```

---

## 🛠️ Tests automatisés Postman

Chaque requête de la collection inclut des **scripts de test** qui vérifient automatiquement :
- Le code HTTP attendu
- La présence des champs critiques (`token`, `user`, etc.)
- L'absence du `password` dans toutes les réponses
- Le bon format JSON

Pour lancer **toute la suite en un clic** :

1. Clic droit sur la collection **TaskFlow API** → **Run collection**
2. Cocher toutes les requêtes (dans l'ordre)
3. Cliquer sur **Run TaskFlow API**
4. Postman affiche un rapport avec ✅ / ❌ pour chaque test

---

## 🎯 Exemples cURL équivalents

Si vous préférez le terminal :

```bash
# Register
curl -X POST http://localhost:5000/api/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"password123"}'

# Login
curl -X POST http://localhost:5000/api/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Get tasks (remplacer TOKEN)
curl http://localhost:5000/api/tasks \
  -H "Authorization: Bearer TOKEN"

# Create task
curl -X POST http://localhost:5000/api/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{"title":"Ma tâche","description":"Détails","private":false}'
```

---

## 📌 FAQ

### Comment je récupère mon token rapidement ?
Lancez la requête **Login** → le script de test enregistre automatiquement la variable `{{token}}`. Toutes les autres requêtes l'utilisent.

### Pourquoi mes requêtes Tasks renvoient 401 ?
- Vous n'avez pas l'environnement sélectionné en haut à droite
- Le token a expiré (par défaut 7 jours) → relancez **Login**
- L'en-tête `Authorization` n'est pas activé

### Le serveur renvoie une erreur MongoDB
Vérifiez :
- `backend/.env` → `MONGO_URI` valide
- Votre IP est whitelistée sur MongoDB Atlas
- Le cluster est actif

### Comment tester avec 2 utilisateurs ?
Dupliquez l'environnement (clic droit → Duplicate) puis modifiez les variables `username`/`email`. Switchez d'environnement avant chaque login.

---

✍️ *Document généré pour TaskFlow.*
