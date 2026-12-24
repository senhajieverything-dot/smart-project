require('dotenv').config();

const requises = ['MONGO_URI', 'JWT_SECRET', 'MQTT_URL', 'MQTT_USERNAME', 'MQTT_PASSWORD'];
for (const nom of requises) {
  if (!process.env[nom]) {
    console.error('Variable manquante dans .env : ' + nom);
    process.exit(1);
  }
}

module.exports = {
  port: process.env.PORT || 3000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpires: process.env.JWT_EXPIRES || '8h',
  mqttUrl: process.env.MQTT_URL,
  mqttUser: process.env.MQTT_USERNAME,
  mqttPass: process.env.MQTT_PASSWORD,
  prefix: process.env.MQTT_PREFIX || 'kit-esp32/01/B/team01',
  offlineAfterSec: Number(process.env.OFFLINE_AFTER_SEC || 40),
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173').split(',')
};
