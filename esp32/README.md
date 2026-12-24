# ESP32 : firmware Smart Irrigation

**Sujet 01 · Équipe B · team01**

Ce dossier contient la couche 1 du projet (l'objet connecté).

- **Matériel :** ESP32 DevKit V1, DHT22, capteur d'humidité du sol, LED « pompe », LED « alerte »
- **Logiciel :** Arduino IDE 2, C++
- **Communication :** Wi-Fi et MQTT sur TLS (port 8883, broker EMQX Serverless)

## Contenu du dossier

```
esp32/
├── src/main.ino               firmware
├── config/config.h            réglages (versionné)
├── config/secrets.example.h   modèle des secrets (versionné, sans valeurs)
├── config/secrets.h           secrets Wi-Fi / MQTT (NON versionné, .gitignore)
├── ouvrir-dans-arduino.bat    copie le sketch dans build/main/ et l'ouvre
└── README.md
```

## 1. Câblage

| Composant | Broches du composant | Branchement sur l'ESP32 |
|---|---|---|
| DHT22 | + / OUT / − | 3V3 / **GPIO 4 (D4)** / GND |
| Capteur d'humidité du sol | VCC / AO / GND | 3V3 / **GPIO 34 (D34)** / GND (DO non utilisée) |
| LED jaune « POMPE » | anode → résistance 220 Ω | **GPIO 18 (D18)**, cathode → GND |
| LED rouge « ALERTE » | anode → résistance 220 Ω | **GPIO 19 (D19)**, cathode → GND |

- L'ensemble est alimenté en 3,3 V.
- GPIO 34 est une entrée ADC1, utilisable avec le Wi-Fi (les broches ADC2 ne le sont pas).
- La LED « POMPE » représente la pompe d'irrigation : allumée, la pompe est en marche.
- La LED « ALERTE » s'allume si la température dépasse `TEMP_MAX` ou si une mesure est rejetée.

## 2. Logiciels nécessaires

- **Paquet de cartes :** esp32 by Espressif Systems
- **Carte :** ESP32 Dev Module
- **Moniteur série :** 115200 bauds
- **Bibliothèques :** PubSubClient, ArduinoJson v7, DHT sensor library (Adafruit), Adafruit Unified Sensor

## 3. Configuration

1. Copier `config/secrets.example.h` en `config/secrets.h`.
2. Remplir le Wi-Fi (2,4 GHz), puis l'hôte, l'utilisateur et le mot de passe MQTT **de l'ESP32** (différents de ceux du backend).
3. Ajuster si besoin `config/config.h` :

| Constante | Valeur | Rôle |
|---|---|---|
| `DEVICE_ID` | `esp32-irr-01` | identifiant de l'ESP32 |
| `SUJET` / `EQUIPE_TYPE` / `EQUIPE` | `01` / `B` / `team01` | préfixe des topics |
| `SIMULATION_MODE` | `false` | `true` = valeurs simulées, `source: "simulated"` |
| `PUBLISH_MS` | `2000` | période d'envoi de la télémétrie (ms) |
| `MESURE_MS` | `2000` | période de mesure (ms) |
| `SOIL_SEC` / `SOIL_HUMIDE` | `4095` / `1300` | étalonnage du capteur de sol (valeur brute sec / mouillé) |
| `SOL_MIN` / `SOL_MAX` / `TEMP_MAX` | 35 / 60 / 35 | seuils par défaut (remplacés par ceux de la parcelle envoyés par le backend) |
| `DESACTIVER_BROWNOUT` | `true` | évite les redémarrages en boucle quand l'alimentation USB est faible |

## 4. Téléversement

1. Double-cliquer sur `ouvrir-dans-arduino.bat`. Arduino IDE exige un dossier `main` : le script copie donc `src/main.ino`, `config/config.h` et `config/secrets.h` dans `build/main/`.
2. Choisir la carte **ESP32 Dev Module** et le bon port COM, puis **Téléverser**. Si « Connecting… » bloque, maintenir le bouton BOOT.
3. Ouvrir le moniteur série à 115200 bauds. Il affiche la cause du dernier reset, la connexion Wi-Fi / MQTT et une ligne par mesure.

## 5. Topics MQTT

Préfixe imposé `{P}` = `kit-esp32/01/B/team01`

| Topic | Sens | QoS / retenu | Contenu |
|---|---|---|---|
| `{P}/telemetry` | ESP32 → backend | 0 / non | mesures toutes les 2 s (sert aussi de heartbeat) |
| `{P}/status` | ESP32 → backend | 1 / **oui** | `online` à la connexion, **`offline` = Last Will** |
| `{P}/command` | backend → ESP32 | abonnement QoS 1 | commandes PUMP, MODE, THRESHOLDS |
| `{P}/ack` | ESP32 → backend | 0 / non | résultat de chaque commande |

### Télémétrie

```json
{"deviceId":"esp32-irr-01","timestamp":"2026-12-20T17:45:12Z","source":"real",
 "values":{"temperature":19.3,"airHumidity":63.4,"soilMoisture":23.1,"soilRaw":3441},
 "pump":"OFF","mode":"MANUAL"}
```

### Statut (Last Will, retenu)

```json
{"deviceId":"esp32-irr-01","status":"offline"}
```

### Commandes

```json
{"commandId":"<uuid>","deviceId":"esp32-irr-01","action":"PUMP","value":"ON"}
{"commandId":"<uuid>","deviceId":"esp32-irr-01","action":"MODE","value":"AUTO"}
{"commandId":"<uuid>","deviceId":"esp32-irr-01","action":"THRESHOLDS","soilMin":35,"soilMax":60}
```

### Acquittement

```json
{"deviceId":"esp32-irr-01","commandId":"<uuid>","status":"OK","timestamp":"..."}
{"deviceId":"esp32-irr-01","commandId":"<uuid>","status":"REJECTED","reason":"MODE_AUTO_ACTIF","timestamp":"..."}
```

### Raisons de refus (validation côté ESP32)

| Raison | Signification |
|---|---|
| `PAYLOAD_TROP_GRAND` | message de plus de 300 octets |
| `JSON_INVALIDE` | JSON illisible |
| `COMMANDID_INVALIDE` | identifiant vide ou de plus de 40 caractères |
| `DEVICE_INCONNU` | appareil non reconnu |
| `MODE_AUTO_ACTIF` | la pompe n'est pilotée qu'en mode MANUAL |
| `VALEUR_INVALIDE` | valeur non acceptée |
| `SEUILS_INVALIDES` | les seuils doivent être entre 0 et 100, avec un écart d'au moins 5 |
| `ACTION_INCONNUE` | action non reconnue |

## 6. Logique embarquée

- **Mode AUTO :** si l'humidité du sol est inférieure à `soilMin`, la pompe s'allume ; si elle dépasse `soilMax`, la pompe s'éteint. L'écart entre les deux seuils (hystérésis) évite les marches et arrêts rapides. La décision est locale : elle continue sans Wi-Fi.
- **Mode MANUAL :** la pompe ne change que sur commande.
- Après chaque commande acceptée, une télémétrie est envoyée immédiatement pour mettre l'interface à jour.

## 7. Robustesse

- Aucun `delay()` dans `loop()` : tout est cadencé avec `millis()`.
- Reconnexion Wi-Fi toutes les 10 s.
- Reconnexion MQTT non bloquante, avec attente croissante (de 5 s à 60 s).
- Filtrage des mesures : rejet des NaN, des valeurs hors bornes (−10 à 60 °C, 0 à 100 %) et des sauts de plus de 10 °C, puis moyenne mobile sur 5 mesures.
- Heure NTP : aucune mesure n'est publiée tant que l'heure n'est pas synchronisée, le timestamp est donc toujours valide.
- La cause du redémarrage (mise sous tension, brownout, watchdog…) est affichée au démarrage.

## 8. Sécurité

- Les secrets sont uniquement dans `config/secrets.h`, ignoré par Git.
- L'ESP32 a son propre utilisateur MQTT, distinct de celui du backend (deux utilisateurs EMQX).
- La connexion MQTT utilise TLS (port 8883).
- **Limite connue :** le firmware utilise `setInsecure()`. Le trafic est chiffré, mais le certificat du broker n'est pas vérifié. La vérification avec le certificat CA d'EMQX (`setCACert`) est l'amélioration prévue.
