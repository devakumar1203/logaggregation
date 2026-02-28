# Infrastructure Monitor & Telemetry System

A lightweight, real-time infrastructure monitoring solution designed for high-performance telemetry ingestion and visualization. This system consists of a **Java-based Telemetry Agent** that collects system metrics and a **Node.js/Express Backend** that processes, stores, and serves data to a modern **Web Dashboard**.

## Key Features

- **Real-Time Telemetry**: Agents transmit CPU and RAM metrics via UDP for minimal overhead.
- **Dedicated Alerting System**: Instant detection of critical system states (CPU > 90%, RAM > 95%) with dedicated database storage.
- **Enterprise-Grade Dashboard**: A high-contrast, professional interface for monitoring multi-node health.
- **Server-Side Authentication**: Secure gateway to the dashboard using standard credential validation.
- **Automated Lifecycle Management**: Nightly database pruning via cron jobs to maintain performance and prevent disk overflow.

## Tech Stack

- **Frontend**: HTML5, Vanilla CSS, JavaScript (Fetch API, Polling)
- **Backend**: Node.js, Express.js, MongoDB (Mongoose)
- **Agent**: Java (UDP Sockets, /proc/stat, /proc/meminfo)
- **Scheduling**: node-cron

## Project Structure

```bash
├── MonitorAgent.java    # Java agent (Linux-compatible)
├── server.js            # Express API & UDP Ingestion Gateway
├── login.html           # System Gateway Login Page
├── dashboard.html       # Real-time Monitoring Interface
├── .gitignore           # Git version control exclusions
└── README.md            # Project documentation
```

## Setup & Installation

### 1. Prerequisites
- **Node.js** (v14+ recommended)
- **MongoDB** (Running locally on `127.0.0.1:27017`)
- **Java JDK** (v8+ for the agent)

### 2. Backend Configuration
Install the required Node.js dependencies:
```bash
npm install express mongoose node-cron cors
```

Start the monitoring server:
```bash
node server.js
```
The RESTful API will be accessible at `http://localhost:3002`.

### 3. Agent Configuration
The Java agent is designed to run on Linux systems (reads from `/proc`).

Compile the agent:
```bash
javac MonitorAgent.java
```

Run the agent:
```bash
java MonitorAgent
```

## Configuration Details

- **UDP Port**: `5002` (Telemetry Ingestion)
- **API Port**: `3002` (Dashboard & REST API)
- **Default Credentials**: `admin` / `admin`

## API Reference

### Telemetry Data
`GET /api/metrics`
Returns the most recent 50 telemetry logs from all active agents.

### System Alerts
`GET /api/alerts`
Returns unresolved critical alerts (CPU > 90% or RAM > 95%).

### Authentication
`POST /authe`
Validates system credentials and returns a secure redirect status.

