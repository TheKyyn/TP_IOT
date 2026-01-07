# Topics MQTT - IoT Météo

## Prefix
`classroom/<deviceId>`

Où `<deviceId>` est l'identifiant unique de chaque ESP32 (ex: `esp32-001`, `esp32-002`, etc.)

## Topics disponibles

### 1. telemetry
**Topic complet**: `classroom/<deviceId>/telemetry`

Données de télémétrie envoyées périodiquement par les capteurs météo.

Contient:
- Température (°C)
- Humidité (%)
- Niveau de batterie (%)

### 2. events
**Topic complet**: `classroom/<deviceId>/events`

Événements ponctuels générés par les devices (alertes, changements d'état).

### 3. cmd
**Topic complet**: `classroom/<deviceId>/cmd`

Commandes envoyées aux devices (configuration, reset, etc.).

### 4. status
**Topic complet**: `classroom/<deviceId>/status`

Statut de connexion du device (online/offline, last will and testament).

## Wildcard patterns - Classroom

- `classroom/+/telemetry` - Toutes les données de télémétrie
- `classroom/+/events` - Tous les événements
- `classroom/#` - Tous les messages de tous les devices

---

# Topics MQTT - Flipper (Bonus)

## Prefix
`flipper/<deviceId>`

Où `<deviceId>` est l'identifiant du flipper (ex: `flip01`, `flip02`, etc.)

## Topics disponibles

### 1. Actions utilisateur
**Topic complet**: `flipper/<deviceId>/<action>`

Événements générés par les interactions utilisateur sur le flipper.

Actions possibles:
- `button` - Appui sur un bouton générique
- `press` - Pression d'un bouton
- `release` - Relâchement d'un bouton
- `left` - Bouton/flipper gauche
- `right` - Bouton/flipper droit
- `start` - Bouton start/lancement
- `score` - Événement de score

## Wildcard patterns - Flipper

- `flipper/+/+` - Tous les événements de tous les flippers
- `flipper/#` - Tous les messages flipper
