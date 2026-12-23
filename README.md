# Smart Irrigation Management System — Mini-projet IoT ESP32

**Sujet 01 · Équipe B · team01** — Développement d'application IoT (IDAI), Pr. Mohamed BEN AHMED.
Binôme : **Abdelouahid Senhaji ** · ** MELLOUL AYOUB **

Système d'irrigation connecté : un ESP32 mesure l'humidité du sol, la température et l'humidité de l'air, décide localement d'arroser (mode AUTO) ou obéit aux commandes à distance (mode MANUAL). Une LED représente la pompe. Le backend enregistre les mesures dans MongoDB, gère les seuils, les alertes, les cycles d'irrigation et les commandes ; l'interface React affiche le tout en temps réel, pour deux profils : **ADMIN** et **USER**.
Valeur ajoutée : estimation de la durée d'irrigation et recommandation par parcelle.

## Liens

| Livrable | Lien |
|---|---|
| Dépôt GitHub | https://github.com/senhajieverything-dot/smart-project |
| Documentation API (Postman, publique) | https://www.postman.com/senhajieverything-6921464/workspace/smart-irrigation-api-sujet-01-equipe-b/collection/60978457-0c53ebcb-a462-4771-ad83-3dc4b471c238 |
| Collection Postman (JSON) | `documentation/postman/` |
| Vidéo de démonstration | https://drive.google.com/file/d/1J6s6VeND2n-B6WxzcAV3US-H2wLArIE4/view?usp=drive_link |
| Rapports (fonctionnel, conceptuel, technique) | `documentation/rapports/` |

## Architecture

![Architecture](documentation/diagrammes/02-architecture-generale.png)

| Couche | Technologies |
|---|---|
| 1. Objet connecté | ESP32 DevKit V1, DHT22, capteur d'humidité du sol, 2 LED, Arduino IDE / C++ |
| 2. Communication | MQTT sur TLS 8883 (EMQX Serverless), télémétrie, commandes + ack, Last Will |
| 3. Backend | Node.js, Express 5, MQTT.js, JWT, bcrypt, express-validator, helmet, rate limit |
| 4. Persistance | MongoDB : collection Time Series (TTL 90 j), index composés, agrégations |
| 5. Frontend | React 19, Vite, React Router, Recharts, responsive (PC et smartphone) |

**Seul écart par rapport à l'énoncé** : HiveMQ Cloud n'a plus d'offre gratuite, le broker est donc **EMQX Serverless** (gratuit, TLS 8883, utilisateurs / mots de passe distincts ESP32 et backend).

## Structure du dépôt

```
smart-project/
├── esp32/          firmware (src/main.ino), config/, README.md
├── backend/        API Express (src/{config,models,controllers,routes,services,middleware,mqtt}), server.js, .env.example
├── frontend/       application React (src/{components,pages,services,contexts}), App.jsx
├── database/       collections-et-index.md, seed.js, documentation.md
├── documentation/  rapports/, diagrammes/, photos-prototype/, captures/, postman/
└── README.md
```

## Installation et lancement

Prérequis : Node.js 20+, MongoDB Community (local, port 27017), Arduino IDE 2, un compte EMQX Serverless avec **deux** utilisateurs MQTT (ESP32 et backend).

**1. ESP32** — voir [`esp32/README.md`](esp32/README.md) (câblage, `secrets.h`, téléversement).

**2. Backend**
```bash
cd backend
npm install
cp .env.example .env      # puis remplir MONGO_URI, JWT_SECRET, MQTT_*, SEED_ADMIN_*
npm run seed              # crée le premier ADMIN, l'ESP32 esp32-irr-01 et la parcelle 1
npm run dev               # API sur http://localhost:3000/api
```
Sous Windows : `backend/preparer.bat` fait `npm install` et crée le `.env`.

**3. Frontend**
```bash
cd frontend
npm install
npm run dev -- --host     # http://localhost:5173 (et http://<IP du PC>:5173 sur le téléphone)
```
Sous Windows : `frontend/preparer.bat` puis `frontend/demarrer.bat`.

**4. Postman** — importer `documentation/postman/*.json`, renseigner `adminPassword` dans l'environnement, lancer le Collection Runner (dossiers 0 à 10). Résultat obtenu : 69 tests réussis sur 69.

## Fonctionnalités

| Profil | Fonctions |
|---|---|
| USER | tableau de bord temps réel (rafraîchi toutes les 2 s), détail d'une parcelle, historique avec filtre de période (5 min à 30 j), commande de la pompe et du mode, acquittement des alertes, journal des cycles, recommandation, profil |
| ADMIN | tout ce que fait un USER sur toutes les parcelles + gestion des utilisateurs, parcelles (seuils, utilisateurs autorisés), équipements ESP32, statistiques, journal d'audit |

- Mode simulation : `SIMULATION_MODE true` dans `esp32/config/config.h` ; les mesures portent `source: "simulated"` et un badge « Simulé » s'affiche dans l'interface.
- Détection hors ligne : Last Will MQTT (`status: offline`, retenu) **et** heartbeat (aucune mesure depuis 40 s) → alerte `DEVICE_OFFLINE`.

## Contrat MQTT (résumé)

Préfixe : `kit-esp32/01/B/team01`

| Topic | Sens | Exemple |
|---|---|---|
| `/telemetry` | ESP32 → backend | `{"deviceId":"esp32-irr-01","timestamp":"…","source":"real","values":{"temperature":19.3,"airHumidity":63.4,"soilMoisture":23.1,"soilRaw":3441},"pump":"OFF","mode":"MANUAL"}` |
| `/status` | ESP32 → backend (retenu, LWT) | `{"deviceId":"esp32-irr-01","status":"offline"}` |
| `/command` | backend → ESP32 | `{"commandId":"…","deviceId":"esp32-irr-01","action":"PUMP","value":"ON"}` |
| `/ack` | ESP32 → backend | `{"deviceId":"esp32-irr-01","commandId":"…","status":"OK"}` |

Détail complet : [`esp32/README.md`](esp32/README.md).

## API REST (principales routes, préfixe `/api`)

| Méthode | Route | Accès |
|---|---|---|
| POST | `/auth/login` | public (rate limit) |
| GET / PUT | `/auth/me` | connecté |
| GET / POST / PUT / DELETE | `/users` | ADMIN |
| GET / POST / PUT / DELETE | `/devices` | ADMIN |
| GET | `/parcels`, `/parcels/:id` | USER (ses parcelles) / ADMIN |
| POST / PUT / DELETE | `/parcels` | ADMIN |
| GET | `/parcels/:id/latest`, `/measurements`, `/history?period=`, `/cycles`, `/recommendation` | USER autorisé / ADMIN |
| POST | `/parcels/:id/commands` | USER autorisé / ADMIN |
| GET | `/commands` | connecté |
| GET / PATCH | `/alerts`, `/alerts/:id/ack` | connecté |
| GET | `/admin/stats`, `/admin/audit` | ADMIN |

Codes : 400 données invalides, 401 non authentifié, 403 interdit, 404 introuvable, 409 conflit, 503 broker MQTT indisponible.

## Sécurité

- Mots de passe hachés avec **bcrypt**, jamais renvoyés par l'API ; JWT (HS256, expiration 8 h).
- Rôles vérifiés côté backend (middleware) + contrôle d'accès par parcelle pour les USER.
- Premier ADMIN créé uniquement par `npm run seed`.
- Secrets dans `backend/.env` et `esp32/config/secrets.h`, **non versionnés** ; modèles `.env.example` et `secrets.example.h`.
- Utilisateurs MQTT distincts ESP32 / backend, TLS 8883.
- Validation des entrées côté serveur (express-validator, schémas Mongoose, validation de la télémétrie) et côté ESP32 (commandes) ; helmet, CORS limité, rate limit sur le login ; journal d'audit des actions sensibles.

## Documentation

- Diagrammes : `documentation/diagrammes/` (cas d'utilisation, architecture, séquences mesure et commande, classes, collections / index).
- Persistance : `database/documentation.md`, `database/collections-et-index.md`.
- Problèmes rencontrés et solutions : `documentation/rapports/journal-problemes-et-solutions.md`.
