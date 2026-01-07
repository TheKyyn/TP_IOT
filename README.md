# TP IoT - Dashboard Temps Reel

Dashboard de visualisation en temps reel pour capteurs IoT (meteo ESP32) et evenements Flipper.

## Architecture

```
┌─────────────┐     MQTT      ┌─────────────┐   WebSocket   ┌─────────────┐
│   ESP32     │──────────────▶│   Bridge    │◀─────────────▶│  Frontend   │
│  Capteurs   │               │  (Node.js)  │               │ (SvelteKit) │
└─────────────┘               └─────────────┘               └─────────────┘
                                    ▲
┌─────────────┐     MQTT            │
│   Flipper   │─────────────────────┘
│   Devices   │
└─────────────┘
```

## Fonctionnalites

**Dashboard Meteo**
- Affichage temps reel des donnees des capteurs ESP32
- Temperature, humidite, niveau de batterie
- Statistiques moyennes
- Filtrage par lieu/device
- Indicateur de statut online/offline

**Dashboard Flipper**
- Visualisation des evenements en temps reel
- Compteurs par bouton/action
- Timeline des derniers evenements
- Support des actions: button, press, release, left, right, start, score

## Demarrage rapide

### 1. Lancer le bridge MQTT -> WebSocket

```bash
cd bridge
npm install
npm start
```

Le bridge se connecte au broker MQTT et expose un serveur WebSocket sur `ws://localhost:8081`.

### 2. Lancer le frontend

```bash
cd front
npm install
npm run dev
```

Le dashboard est accessible sur `http://localhost:5173`.

## Topics MQTT

### Capteurs Meteo (ESP32)

| Topic | Description |
|-------|-------------|
| `classroom/<deviceId>/telemetry` | Donnees de telemetrie (temp, humidite, batterie) |
| `classroom/<deviceId>/events` | Evenements ponctuels |
| `classroom/<deviceId>/status` | Statut de connexion |

### Flipper

| Topic | Description |
|-------|-------------|
| `flipper/<deviceId>/<action>` | Evenements utilisateur (button, press, left, right, etc.) |

## Structure du projet

```
TP_IOT/
├── bridge/           # Serveur Node.js MQTT -> WebSocket
│   ├── server.js
│   └── package.json
├── front/            # Frontend SvelteKit
│   └── src/
│       └── routes/
│           ├── +page.svelte        # Dashboard meteo
│           └── flipper/+page.svelte # Dashboard flipper
└── contracts/        # Documentation des topics MQTT
    └── topics.md
```

## Technologies

- **Frontend**: SvelteKit 5, Svelte 5
- **Bridge**: Node.js, MQTT.js, ws
- **Protocoles**: MQTT, WebSocket
