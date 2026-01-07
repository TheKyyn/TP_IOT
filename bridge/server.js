import mqtt from 'mqtt';
import { WebSocketServer } from 'ws';

const MQTT_BROKER = 'mqtt://captain.dev0.pandor.cloud:1884';
const WS_PORT = 8081;
const TOPICS = ['classroom/+/telemetry', 'flipper/+/+'];

const wsClients = new Set();

console.log(`Connexion au broker MQTT: ${MQTT_BROKER}`);
const mqttClient = mqtt.connect(MQTT_BROKER);

mqttClient.on('connect', () => {
    console.log('Connecté au broker MQTT');

    TOPICS.forEach(topic => {
        mqttClient.subscribe(topic, (err) => {
            if (err) {
                console.error(`Erreur abonnement ${topic}:`, err);
            } else {
                console.log(`Abonné au topic: ${topic}`);
            }
        });
    });
});

mqttClient.on('message', (topic, message) => {
    try {
        const payload = message.toString();
        console.log(`[MQTT] ${topic}: ${payload}`);

        const parts = topic.split('/');

        const messageType = parts[0];
        const deviceId = parts[1];

        let data;
        try {
            data = JSON.parse(payload);
        } catch {
            data = { raw: payload };
        }

        let enrichedData;

        if (messageType === 'flipper') {
            const action = parts[2];
            enrichedData = {
                type: 'flipper',
                topic,
                deviceId,
                action,
                timestamp: Date.now(),
                ...data
            };
        } else {
            enrichedData = {
                type: 'telemetry',
                topic,
                deviceId,
                timestamp: Date.now(),
                ...data
            };
        }

        const jsonMessage = JSON.stringify(enrichedData);
        wsClients.forEach(client => {
            if (client.readyState === 1) {
                client.send(jsonMessage);
            }
        });

    } catch (error) {
        console.error('Erreur traitement message MQTT:', error);
    }
});

mqttClient.on('error', (error) => {
    console.error('Erreur MQTT:', error);
});

mqttClient.on('close', () => {
    console.log('Connexion MQTT fermée');
});

const wss = new WebSocketServer({ port: WS_PORT });

wss.on('listening', () => {
    console.log(`Serveur WebSocket démarré sur ws://localhost:${WS_PORT}`);
});

wss.on('connection', (ws, req) => {
    const clientIP = req.socket.remoteAddress;
    console.log(`Nouveau client WebSocket connecté: ${clientIP}`);
    wsClients.add(ws);

    ws.on('close', () => {
        console.log(`Client WebSocket déconnecté: ${clientIP}`);
        wsClients.delete(ws);
    });

    ws.on('error', (error) => {
        console.error(`Erreur WebSocket client ${clientIP}:`, error);
        wsClients.delete(ws);
    });
});

wss.on('error', (error) => {
    console.error('Erreur serveur WebSocket:', error);
});

process.on('SIGINT', () => {
    console.log('\nArrêt du bridge...');
    mqttClient.end();
    wss.close(() => {
        console.log('Bridge arrêté proprement');
        process.exit(0);
    });
});

console.log('Bridge MQTT -> WebSocket démarré');
console.log(`En attente de messages sur les topics: ${TOPICS.join(', ')}`);
