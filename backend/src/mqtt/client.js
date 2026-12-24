const mqtt = require('mqtt');
const crypto = require('crypto');
const cfg = require('../config/env');

let client = null;

exports.start = (onMessage) => {
  client = mqtt.connect(cfg.mqttUrl, {
    username: cfg.mqttUser,
    password: cfg.mqttPass,
    clientId: 'backend-' + crypto.randomBytes(4).toString('hex'),
    reconnectPeriod: 5000
  });

  client.on('connect', () => {
    console.log('MQTT connecte');
    const topics = ['telemetry', 'status', 'ack'].map((t) => cfg.prefix + '/' + t);
    client.subscribe(topics, { qos: 1 });
  });
  client.on('error', (e) => console.error('MQTT erreur:', e.message));
  client.on('close', () => console.log('MQTT deconnecte'));

  client.on('message', (topic, payload) => {
    let data;
    try {
      data = JSON.parse(payload.toString());
    } catch (e) {
      console.warn('JSON invalide sur', topic);
      return;
    }
    onMessage(topic.split('/').pop(), data);
  });
};

exports.isConnected = () => client !== null && client.connected;

exports.publish = (suffix, objet) => {
  client.publish(cfg.prefix + '/' + suffix, JSON.stringify(objet), { qos: 1 });
};
