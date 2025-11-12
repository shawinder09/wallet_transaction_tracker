# Ethereum Wallet Transaction Tracker

A full-stack web application for tracking Ethereum wallet transactions. Built with Next.js, NestJS, Prisma, and Web3 technologies.

## Features

- 🔗 Connect Ethereum wallet (MetaMask)
- 💰 View wallet balance
- 📊 Display recent transactions with filtering (sent/received)
- 🔍 View detailed transaction information
- 💾 Transaction caching in PostgreSQL database
- 🔄 Sync transactions from blockchain

## Tech Stack

### Frontend
- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **ethers.js** for Web3 integration

### Backend
- **NestJS**
- **TypeScript**
- **Prisma ORM**
- **PostgreSQL**
- **ethers.js** for blockchain queries

### Infrastructure
- **Turborepo** for monorepo management
- **pnpm** for package management

## Prerequisites

- Node.js 18+ and pnpm (or npm/yarn)
- PostgreSQL database (or use SQLite for simplicity)
- MetaMask browser extension (for testing)
- Ethereum testnet account (Sepolia recommended)

## Setup Instructions

### 1. Clone the Repository

```bash
git clone <repository-url>
cd eth-wallet-transaction-tracker
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Database Setup

#### Option A: PostgreSQL (Recommended)

1. Create a PostgreSQL database:
```bash
createdb wallet_tracker
```

2. Update the database URL in `apps/backend/.env`:
```
DATABASE_URL="postgresql://user:password@localhost:5432/wallet_tracker"
```

#### Option B: SQLite (Simpler)

1. Update `apps/backend/prisma/schema.prisma`:
```prisma
datasource db {
  provider = "sqlite"
  url      = "file:./dev.db"
}
```

### 4. Environment Variables

#### Backend (`apps/backend/.env`)

Create `apps/backend/.env` from the example:
```bash
cp apps/backend/.env.example apps/backend/.env
```

Update with your values:
```
DATABASE_URL="postgresql://user:password@localhost:5432/wallet_tracker"
ETHEREUM_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY
PORT=3001
```

**Note:** Get a free RPC URL from:
- [Alchemy](https://www.alchemy.com/)
- [Infura](https://www.infura.io/)
- Or use public RPC endpoints

#### Frontend (`apps/frontend/.env.local`)

Create `apps/frontend/.env.local` from the example:
```bash
cp apps/frontend/.env.example apps/frontend/.env.local
```

Update with your values:
```
NEXT_PUBLIC_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY
NEXT_PUBLIC_CHAIN_ID=11155111
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

### 5. Database Migrations

Generate Prisma Client and run migrations:

```bash
cd apps/backend
pnpm prisma:generate
pnpm prisma:migrate
```

Or from the root:
```bash
pnpm --filter backend prisma:generate
pnpm --filter backend prisma:migrate
```

### 6. Start the Applications

#### Start Both (Recommended)

From the root directory:
```bash
pnpm dev
```

#### Start Separately

**Backend:**
```bash
pnpm dev:backend
```

**Frontend:**
```bash
pnpm dev:frontend
```

The applications will be available at:
- Frontend: http://localhost:3000
- Backend: http://localhost:3001

## API Endpoints

### Wallet Endpoints

#### GET `/api/wallet/:address/balance`
Get the balance of a wallet address.

**Response:**
```json
{
  "address": "0x...",
  "balance": "1.2345"
}
```

### Transaction Endpoints

#### GET `/api/wallet/:address/transactions`
Get transactions for a wallet address.

**Query Parameters:**
- `type` (optional): `all`, `sent`, or `received` (default: `all`)
- `limit` (optional): Number of transactions to return (default: 20)

**Response:**
```json
{
  "transactions": [
    {
      "id": "...",
      "hash": "0x...",
      "fromAddress": "0x...",
      "toAddress": "0x...",
      "amount": "0.1",
      "blockNumber": "12345",
      "gasUsed": "21000",
      "gasPrice": "20000000000",
      "timestamp": "2024-01-01T00:00:00.000Z",
      "status": "success"
    }
  ],
  "synced": 10,
  "total": 10
}
```

#### GET `/api/transaction/:hash`
Get detailed information about a specific transaction.

**Response:**
```json
{
  "hash": "0x...",
  "fromAddress": "0x...",
  "toAddress": "0x...",
  "amount": "0.1",
  "blockNumber": "12345",
  "blockHash": "0x...",
  "gasUsed": "21000",
  "gasPrice": "20000000000",
  "nonce": 0,
  "transactionIndex": 0,
  "timestamp": "2024-01-01T00:00:00.000Z",
  "status": "success",
  "confirmations": 100
}
```

#### POST `/api/transactions/sync`
Sync transactions from the blockchain to the database.

**Request Body:**
```json
{
  "address": "0x...",
  "limit": 20,
  "type": "all"
}
```

**Response:**
```json
{
  "synced": 10,
  "total": 10
}
```

## Project Structure

```
eth-wallet-transaction-tracker/
├── apps/
│   ├── frontend/          # Next.js application
│   │   ├── src/
│   │   │   ├── app/       # App Router pages
│   │   │   ├── components/
│   │   │   └── contexts/
│   │   └── package.json
│   └── backend/           # NestJS API
│       ├── src/
│       │   ├── wallet/
│       │   ├── transaction/
│       │   └── prisma/
│       ├── prisma/
│       └── package.json
├── packages/
│   ├── types/             # Shared TypeScript types
│   └── config/            # Shared configuration
├── turbo.json             # Turborepo configuration
├── pnpm-workspace.yaml    # pnpm workspace configuration
└── package.json           # Root package.json
```

## Testing Scenarios

### 1. Wallet Connection
- Connect MetaMask wallet
- Display wallet address and balance
- Disconnect and reconnect
- Switch accounts in MetaMask

### 2. Transaction List
- View recent transactions
- Filter by sent/received
- Navigate to transaction detail
- Handle wallet with no transactions

### 3. Transaction Details
- View full transaction information
- Navigate back to transaction list

## Development

### Build

```bash
pnpm build
```

### Lint

```bash
pnpm lint
```

### Format

```bash
pnpm format
```

## Database Management

### Prisma Studio

View and edit your database:
```bash
pnpm --filter backend prisma:studio
```

### Reset Database

```bash
pnpm --filter backend prisma migrate reset
```

## Troubleshooting

### MetaMask Connection Issues
- Ensure MetaMask is installed and unlocked
- Check that you're on the correct network (Sepolia testnet)
- Clear browser cache and try again

### RPC Rate Limiting
- Use your own Alchemy/Infura API key
- Public RPC endpoints have rate limits

### Database Connection Issues
- Verify PostgreSQL is running
- Check DATABASE_URL in `.env` file
- Ensure database exists

## Assumptions and Decisions

1. **Network**: Defaults to Sepolia testnet for safety during development
2. **Transaction Fetching**: Fetches from last 1000 blocks to balance performance and completeness
3. **Caching**: Transactions are cached in the database to reduce RPC calls
4. **UI Library**: Custom components built with Tailwind CSS (no external UI libraries)
5. **Database**: PostgreSQL recommended, but SQLite can be used for simplicity

## Future Enhancements

- [ ] WalletConnect support
- [ ] Real-time transaction updates via WebSocket
- [ ] Transaction export (CSV/JSON)
- [ ] Multi-chain support
- [ ] Unit and integration tests
- [ ] Docker setup
- [ ] API rate limiting
- [ ] Swagger/OpenAPI documentation

## License

MIT

