# Quick Start Guide

This guide will help you get the Ethereum Wallet Transaction Tracker up and running quickly.

## Prerequisites Check

- [ ] Node.js 18+ installed (`node --version`)
- [ ] pnpm installed (`pnpm --version`) 
- [ ] PostgreSQL installed and running (or use SQLite)
- [ ] MetaMask browser extension installed

## 5-Minute Setup

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Set Up Database (Choose One)

#### Option A: SQLite (Easiest)

1. Edit `apps/backend/prisma/schema.prisma`:
   - Comment out the PostgreSQL datasource
   - Uncomment the SQLite datasource

2. No need to create a database - SQLite will create the file automatically

#### Option B: PostgreSQL

1. Create database:
```bash
createdb wallet_tracker
```

2. Keep PostgreSQL datasource in `schema.prisma`

### 3. Configure Environment Variables

**Backend** (`apps/backend/.env`):
```bash
# For SQLite:
DATABASE_URL="file:./dev.db"

# For PostgreSQL:
# DATABASE_URL="postgresql://user:password@localhost:5432/wallet_tracker"

# Get a free RPC URL from https://www.alchemy.com/ or https://www.infura.io/
ETHEREUM_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY
PORT=3001
```

**Frontend** (`apps/frontend/.env.local`):
```bash
NEXT_PUBLIC_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY
NEXT_PUBLIC_CHAIN_ID=11155111
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

### 4. Initialize Database

```bash
# Generate Prisma Client
pnpm --filter backend prisma:generate

# Run migrations
pnpm --filter backend prisma:migrate
```

### 5. Start the Applications

```bash
# Start both frontend and backend
pnpm dev
```

Or separately:
```bash
# Terminal 1 - Backend
pnpm dev:backend

# Terminal 2 - Frontend
pnpm dev:frontend
```

### 6. Open the Application

1. Open http://localhost:3000 in your browser
2. Make sure MetaMask is installed and unlocked
3. Switch to Sepolia testnet in MetaMask
4. Click "Connect MetaMask"
5. Approve the connection

## Troubleshooting

### "MetaMask is not installed"
- Install MetaMask browser extension
- Refresh the page

### "Failed to fetch balance"
- Check your RPC URL in `.env` files
- Make sure you're using a valid API key
- Try a different RPC provider

### Database connection errors
- For PostgreSQL: Check that the database exists and credentials are correct
- For SQLite: Make sure the `apps/backend/prisma/` directory is writable

### "Cannot find module" errors
- Run `pnpm install` again
- Delete `node_modules` and reinstall: `rm -rf node_modules && pnpm install`

## Next Steps

- Read the full [README.md](./README.md) for detailed documentation
- Check the API endpoints documentation
- Explore the code structure

## Getting Test ETH

To test transactions on Sepolia:
1. Visit a Sepolia faucet: https://sepoliafaucet.com/
2. Enter your wallet address
3. Request test ETH
4. Wait a few minutes for the transaction to confirm

Happy tracking! 🚀

