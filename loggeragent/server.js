const dgram = require('dgram');
const express = require('express');
const mongoose = require('mongoose');
const cron = require('node-cron');
const path = require("path")
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(express.static(__dirname));
app.use(cors());

const udp_port = 5002;
const api_port = 3002;
const MONGO_URI = 'mongodb://127.0.0.1:27017/telemetryDB';

mongoose.connect(MONGO_URI)
    .then(() => console.log('Connected to MongoDB Local'))
    .catch(err => console.error('MongoDB Connection Error:', err));

const metricSchema = new mongoose.Schema({
    agent_id: String,
    timestamp: Number,
    metrics: {
        cpu_usage_percent: Number,
        memory_usage_percent: Number,
        memory_total_kb: Number,
        memory_free_kb: Number
    },
    status: String
});
const Metric = mongoose.model('Metric', metricSchema);

const alertSchema = new mongoose.Schema({
    agent_id: String,
    timestamp: Number,
    factor: String,
    value: Number,
    resolved: { type: Boolean, default: false }
});
const Alert = mongoose.model('Alert', alertSchema);

let metricsBuffer = [];
const BATCH_LIMIT = 10;

const udpServer = dgram.createSocket('udp4');

udpServer.on('message', (msg, rinfo) => {
    try {
        const data = JSON.parse(msg.toString());

        let isAlert = false;
        let alertFactor = '';
        let alertValue = 0;

        if (data.metrics.cpu_usage_percent > 90.0) {
            isAlert = true;
            alertFactor = 'CPU';
            alertValue = data.metrics.cpu_usage_percent;
            console.log(`[CRITICAL ALERT] CPU at ${alertValue}% on ${data.agent_id}`);
        } else if (data.metrics.memory_usage_percent > 95.0) {
            isAlert = true;
            alertFactor = 'RAM';
            alertValue = data.metrics.memory_usage_percent;
            console.log(`[CRITICAL ALERT] RAM at ${alertValue}% on ${data.agent_id}`);
        }

        if (isAlert) {
            const newAlert = new Alert({
                agent_id: data.agent_id,
                timestamp: data.timestamp,
                factor: alertFactor,
                value: alertValue
            });
            newAlert.save().catch(err => console.error("Failed to save alert:", err));
        }

        metricsBuffer.push(data);

        if (metricsBuffer.length >= BATCH_LIMIT) {
            const batchToSave = [...metricsBuffer];
            metricsBuffer = [];

            Metric.insertMany(batchToSave)
                .then(() => console.log(`Successfully bulk-inserted ${BATCH_LIMIT} logs.`))
                .catch(err => console.error("Database Write Error:", err));
        }

    } catch (error) {
        console.error("Failed to parse incoming UDP packet:", error);
    }
});

udpServer.bind(udp_port, '0.0.0.0', () => {
    console.log(`UDP is listening on port ${udp_port}`);
});

cron.schedule('0 2 * * *', async () => {
    console.log('Running nightly database pruning job...');
    const sevenDaysAgo = Math.floor(Date.now() / 1000) - (7 * 24 * 60 * 60);
    try {
        const result = await Metric.deleteMany({ timestamp: { $lt: sevenDaysAgo } });
        console.log(`Pruned ${result.deletedCount} old telemetry records.`);
    } catch (err) {
        console.error("Cron Job Error:", err);
    }
});

app.get('/api/metrics', async (req, res) => {
    try {
        const recentLogs = await Metric.find().sort({ timestamp: -1 }).limit(50);
        res.json(recentLogs);
    } catch (err) {
        res.status(500).json({ error: "Failed to fetch historical data" });
    }
});

app.get('/api/alerts', async (req, res) => {
    try {
        const activeAlerts = await Alert.find({ resolved: false }).sort({ timestamp: -1 }).limit(20);
        res.json(activeAlerts);
    } catch (err) {
        res.status(500).json({ error: "Failed to fetch alerts" });
    }
});

app.post("/authe", (req, res) => {
    const { username, password } = req.body;
    if (username === "admin" && password === "admin") {
        res.json({ success: true, redirect: "/dashboard.html" });
    } else {
        res.status(401).json({ success: false, message: "Invalid credentials" });
    }
});

app.get("/", async (req, res) => {
    res.sendFile(path.join(__dirname, "no.html"));
});

app.listen(api_port, () => {
    console.log(`RESTful API Server running on port ${api_port}`);
});