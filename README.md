# 🎮 ChainClash - Rock Paper Scissors on OneChain

> A fully decentralized Rock Paper Scissors game built on OneChain blockchain using Move smart contracts.

[![OneChain](https://img.shields.io/badge/OneChain-Testnet-blue)](https://onescan.cc/testnet)
[![Next.js](https://img.shields.io/badge/Next.js-15-black)](https://nextjs.org/)
[![Move](https://img.shields.io/badge/Move-Smart%20Contract-orange)](https://github.com/move-language/move)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and start playing! 🎲

## ✨ Features

- 🎮 **Play Against Bot** - Fair, on-chain randomness
- 💰 **Low Stakes** - Only 0.0001 OCT per game
- 🏆 **Win Rewards** - Get 0.0002 OCT when you win (2x bet)
- 🤝 **Draw Refunds** - Automatic refund on draws
- 📊 **Live Stats** - Track your wins, losses, and draws
- 🔗 **Transaction History** - View all games on OneScan
- ⚡ **Fast Gameplay** - Results in seconds
- 🎨 **Beautiful UI** - Clean, responsive design
- 🔐 **Fully On-Chain** - All logic runs on OneChain

## 🎯 Game Rules

| Result | You Pay | You Get | Net Profit/Loss |
|--------|---------|---------|-----------------|
| **WIN** | 0.0001 OCT | 0.0002 OCT | +0.0001 OCT ✅ |
| **DRAW** | 0.0001 OCT | 0.0001 OCT | ±0 OCT 🤝 |
| **LOSE** | 0.0001 OCT | 0 OCT | -0.0001 OCT ❌ |

## 🔧 Tech Stack

- **Frontend:** Next.js 15, React 19, Tailwind CSS 4
- **Blockchain:** OneChain (Sui-based)
- **Smart Contract:** Move language
- **Wallet:** Sui Wallet Kit
- **Token:** OCT (OneChain native token)

## 📦 Project Structure

```
ChainClash/
├── app/                    # Next.js app
│   ├── page.js            # Main game UI
│   ├── layout.js          # Root layout with wallet providers
│   └── globals.css        # Tailwind styles
├── contracts/             # Move smart contracts
│   ├── sources/           # Move source files
│   │   └── rock_paper_scissors.move
│   └── Move.toml          # Move package config
├── .env.local             # Environment variables
├── DEPLOYED_INFO.md       # Deployment details
└── GAME_FLOW.md          # Complete game flow documentation
```

## 🌐 Live Deployment

| Network | Status | Details |
|---------|--------|---------|
| **OneChain Testnet** | 🟢 Live | [View on OneScan](https://onescan.cc/testnet/object/0x120204a3d498ec0aa13142d1418c5b52141570c414982fa8459a5286fcf60115) |

**Contract Details:**
- **Package ID:** `0x3f7ff6f0384084ab1a49bc074ad0490eb3a097fa6ad4733aa692a6b00a419fd1`
- **Game Object:** `0x120204a3d498ec0aa13142d1418c5b52141570c414982fa8459a5286fcf60115`
- **Module:** `game`
- **Language:** Move

## 🎮 How to Play

### Step-by-Step Guide

1. **💼 Connect Wallet**
   - Click "Connect Wallet" button
   - Select your OneChain-compatible wallet (Sui Wallet, Phantom, etc.)
   - Approve the connection

2. **🎯 Choose Your Move**
   - Click Rock 🪨, Paper 📄, or Scissors ✂️
   - Confirm the transaction (0.0001 OCT)

3. **⏳ Wait for Result**
   - Transaction processes on OneChain (~2-5 seconds)
   - Bot makes its move on-chain

4. **🎊 See Outcome**
   - Big result card shows WIN/LOSE/DRAW
   - View your winnings or losses
   - Click transaction link to see on OneScan

5. **🔄 Play Again**
   - Keep playing to build your stats
   - Track your win rate over time

## 💻 Development

```bash
# Build Move contract
cd contracts
one move build

# Test Move contract
one move test

# Deploy to OneChain
one client publish --gas-budget 100000000
```

## 📚 Documentation

- [DEPLOYED_INFO.md](./DEPLOYED_INFO.md) - Contract addresses and deployment details
- [GAME_FLOW.md](./GAME_FLOW.md) - Complete game mechanics and flow
- [DEPLOYMENT.md](./DEPLOYMENT.md) - Step-by-step deployment guide
- [onechaindocs.md](./onechaindocs.md) - OneChain developer documentation

## 🔐 Security

- Smart contract is immutable once deployed
- All game logic runs on-chain
- Pseudo-random bot moves using blockchain epoch
- Owner-only withdrawal function

## 🛠️ Scripts

```bash
npm run dev      # Start development server
npm run build    # Build for production
npm start        # Start production server
npm run lint     # Run ESLint
```

## 🎯 Why ChainClash?

### For Players
- 🎲 **Fair & Transparent** - All game logic on-chain, verifiable
- 💸 **Low Risk** - Only 0.0001 OCT per game
- ⚡ **Instant Results** - No waiting, play immediately
- 📱 **Mobile Friendly** - Play anywhere, anytime

### For Developers
- 🔧 **Open Source** - Learn from the code
- 📚 **Well Documented** - Complete guides included
- 🏗️ **Modern Stack** - Next.js 15, React 19, Move
- 🎨 **Clean Code** - Easy to understand and modify

## 🤝 Contributing

We welcome contributions! Here's how you can help:

1. 🐛 **Report Bugs** - Open an issue with details
2. 💡 **Suggest Features** - Share your ideas
3. 🔧 **Submit PRs** - Fix bugs or add features
4. 📖 **Improve Docs** - Help others understand the project

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [OneChain](https://github.com/one-chain-labs/onechain) - Blockchain platform
- [Sui](https://sui.io/) - Move language and framework
- [Next.js](https://nextjs.org/) - React framework
- [Tailwind CSS](https://tailwindcss.com/) - Styling

## 📞 Support

- 📧 **Issues:** [GitHub Issues](https://github.com/yourusername/ChainClash/issues)
- 💬 **Discussions:** [GitHub Discussions](https://github.com/yourusername/ChainClash/discussions)
- 📚 **Docs:** See [GAME_FLOW.md](./GAME_FLOW.md) and [DEPLOYMENT.md](./DEPLOYMENT.md)

## 🔗 Links

- 🎮 [Play Now](http://localhost:3000)
- 🔍 [View Contract on OneScan](https://onescan.cc/testnet/object/0x120204a3d498ec0aa13142d1418c5b52141570c414982fa8459a5286fcf60115)
- 📖 [OneChain Docs](./onechaindocs.md)
- 🎯 [Game Flow](./GAME_FLOW.md)

---

<div align="center">

**Built with ❤️ on OneChain**

⭐ Star this repo if you like it! ⭐

[Play Now](http://localhost:3000) • [Report Bug](https://github.com/yourusername/ChainClash/issues) • [Request Feature](https://github.com/yourusername/ChainClash/issues)

</div>
