# Blockchain Risk Intelligence Platform

A full-stack Ethereum wallet analytics and risk scoring platform — a simplified demonstration of blockchain analytics concepts similar to Elliptic or Chainalysis.

**CV-ready description:** Built a Blockchain Risk Intelligence Platform using NestJS, PostgreSQL, Redis/BullMQ, Neo4j and React to ingest Ethereum wallet transactions, model wallet relationships as graphs, generate rule-based risk scores and surface alerts for suspicious activity.

## Why This Project

Demonstrates skills relevant to **fintech / blockchain software engineering** roles:

- Async transaction ingestion pipelines with retries and idempotency
- Multi-database architecture (relational + graph + queue)
- Rule-based risk engines with transparent scoring factors
- Real-time alerting via SSE
- Clean modular NestJS backend with DTO validation
- Interactive graph visualization for wallet relationship exploration

## Architecture

```
┌─────────────┐     REST/SSE      ┌──────────────────────────────────┐
│  Next.js    │ ◄──────────────► │  NestJS API                       │
│  Dashboard  │                   │  Auth │ Wallet │ Risk │ Alert   │
└─────────────┘                   └───────┬──────────────────────────┘
                                          │
                    ┌─────────────────────┼─────────────────────┐
                    ▼                     ▼                     ▼
              PostgreSQL              Redis/BullMQ           Neo4j
              (wallets, txs,          (ingestion queue)     (graph edges)
               risk scores)
                                          │
                                          ▼
                                   Etherscan API
                                   (Sepolia testnet)
```

## Data Flow

1. User searches a wallet address on the dashboard
2. API upserts wallet stub and enqueues a BullMQ ingestion job
3. Worker fetches transactions from Etherscan (paginated, with retry)
4. Transactions stored in PostgreSQL (hash uniqueness prevents duplicates)
5. Wallet nodes and SENT edges written to Neo4j
6. Risk engine computes score from 6 rule-based factors
7. Alerts created if score exceeds threshold or risky label contact detected
8. Dashboard displays profile, transactions, risk breakdown, and graph

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | NestJS + TypeScript |
| Frontend | Next.js 15 + Tailwind CSS |
| Database | PostgreSQL + TypeORM |
| Queue | Redis + BullMQ |
| Graph DB | Neo4j |
| Auth | JWT |
| Blockchain | Etherscan API (Sepolia) |
| Visualization | React Flow |
| Package Manager | Bun workspaces |
| Testing | Jest |

## Risk Scoring Rules

| Factor | Max Score | Logic |
|--------|-----------|-------|
| Large volume | 20 | Total sent+received vs ETH threshold |
| Risky counterparty | 30 | Direct tx with SCAM/HACK/SANCTIONED/MIXER/DARKNET |
| Wallet age | 10 | New wallets (<30 days) score higher |
| Rapid movement | 15 | High tx count in 24h window |
| Counterparty count | 10 | Many unique addresses |
| 2-hop proximity | 15 | Neo4j path to labeled risky wallet |

**Categories:** 0–24 LOW · 25–49 MEDIUM · 50–74 HIGH · 75–100 CRITICAL

## API Endpoints

```bash
# Auth
POST /auth/register   { "email", "password" }
POST /auth/login      { "email", "password" }

# Wallets (JWT required)
POST /wallets/search  { "address": "0x..." }
GET  /wallets/recent
GET  /wallets/:address
GET  /wallets/:address/transactions?page=1&limit=20
GET  /wallets/:address/graph?depth=1
POST /wallets/:address/ingest
GET  /wallets/:address/risk

# Alerts
GET  /alerts?page=1&limit=20
GET  /alerts/stream?token=<jwt>

# Jobs
GET  /ingestion-jobs/:id
```

### Example requests

```bash
# Register and obtain JWT
curl -X POST http://localhost:3001/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@test.com","password":"password123"}'

TOKEN=$(curl -s -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@test.com","password":"password123"}' | jq -r .accessToken)

# Search a Sepolia wallet (triggers async ingestion)
curl -X POST http://localhost:3001/wallets/search \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"address":"0xYourSepoliaAddress"}'

# Poll ingestion job
curl http://localhost:3001/ingestion-jobs/<jobId> \
  -H "Authorization: Bearer $TOKEN"

# Get wallet profile and risk
curl http://localhost:3001/wallets/0xYourSepoliaAddress \
  -H "Authorization: Bearer $TOKEN"

curl http://localhost:3001/wallets/0xYourSepoliaAddress/risk \
  -H "Authorization: Bearer $TOKEN"
```

## Local Development

### Prerequisites

- [Bun](https://bun.sh) 1.x
- Docker & Docker Compose
- Etherscan API key ([free tier](https://etherscan.io/apis))

### Setup

```bash
# Clone and install
cp .env.example .env
# Edit .env — set ETHERSCAN_API_KEY and JWT_SECRET

# Start infrastructure (Postgres uses host port 5434 to avoid conflicts)
docker compose up postgres redis neo4j -d

# Install dependencies
bun install

# Start API + web together (or use dev:api / dev:web separately)
bun run dev

# Or start individually:
# bun run dev:api
# bun run dev:web

# Seed risky wallet labels
bun run seed
```

Open http://localhost:3000 — register, then search a Sepolia wallet address.

**Production / Docker:** run TypeORM migrations instead of relying on synchronize:

```bash
bun run migration:run
```

### Run Tests

```bash
bun run test
```

### Full Docker Stack

```bash
docker compose up --build
```

## Database Schema

| Entity | Key Fields |
|--------|-----------|
| User | email, passwordHash |
| Wallet | address (unique), balance, firstSeen, lastSeen, totals, currentRiskScore |
| Transaction | hash (unique), fromAddress, toAddress, value, timestamp |
| RiskScore | walletId, score, category, factors (jsonb), computedAt |
| RiskLabel | walletAddress, label (enum), source |
| Alert | walletAddress, severity, reason, createdAt |
| IngestionJob | walletAddress, status, progress, error |

## Trade-offs

- **Etherscan vs RPC providers:** Uses Etherscan API V2 (`chainid=11155111` for Sepolia); tx history out of the box. Adapter interface allows swapping to Alchemy/Infura later
- **Rule-based vs ML scoring:** Transparent and testable; no training data needed — better for portfolio demos
- **Neo4j + PostgreSQL:** PG for transactional queries; Neo4j for multi-hop graph traversal
- **SSE vs WebSockets:** One-way alert push is simpler; no sticky sessions
- **Bun:** Faster installs and native TS in dev; Jest retained for NestJS test compatibility

## Future Improvements

- ML-based anomaly detection
- Multi-chain support (Polygon, BSC)
- Chainalysis-style address clustering
- WebSocket alerts with room-based subscriptions
- Rate limiting and API key management
- GCP Cloud Run / Fly.io deployment configs

## Screenshots

> Add screenshots of the dashboard, wallet profile, risk gauge, and graph visualization after running locally.

## License

MIT
