# Rehab Passport

**Trust-first routine rewards for assisted living housing.**

Built at a hackathon for [OwnMerit](https://ownmerit.org) - a charity supporting people transitioning out of the criminal justice system into assisted living.

## The Problem

People in assisted living often face systems that feel like surveillance - tracking failures, logging incidents, reinforcing a cycle of distrust. Existing tools are centralised, controlled by organisations, and the individual has no ownership of their own progress.

## The Solution

Rehab Passport flips this on its head. It's a **positive-only** rewards system where tenants record their own achievements. Every credit earned is cryptographically signed and stored on their device. No tracking of negative behaviour. No central database. The tenant owns their data.

### How It Works

1. **Earn credits** - Scan a QR code or tap a task card when you've done something positive (cleaned the kitchen, attended a check-in, helped a neighbour)
2. **Build your passport** - Each achievement is signed as a [POD (Provable Object Data)](https://zupass.org) using Ed25519 cryptography. It's verifiable by anyone, tamper-proof, and portable
3. **Own your profile** - Your nickname and profile photo are stored on [Ethereum Swarm](https://ethswarm.org), a decentralised peer-to-peer storage network. No company server holds your data
4. **Create campaigns** - Anyone can define new positive tasks, sign them as PODs, and publish them to the decentralised network
5. **Export your passport** - Download a portable JSON file of all your verified achievements to share with housing providers, employers, or support workers

## Tech Stack

- **Svelte 5** + **Vite** - Frontend framework
- **Ed25519** (tweetnacl) - Cryptographic signing of credentials (PODs)
- **Ethereum Swarm** (bee-js) - Decentralised storage for profiles and campaigns
- **Swarm Feeds** - Mutable pointers to immutable data, keyed by user identity

### Architecture

```
┌─────────────────────────────────────────────┐
│                  Tenant Device              │
│                                             │
│  Ed25519 Keypair ──┬── Signs credentials    │
│  (user-owned)      └── Identity for feeds   │
│                                             │
│  Credentials ────── Stored in localStorage  │
│  (signed PODs)      Exportable as JSON      │
│                                             │
├─────────────────────────────────────────────┤
│              Ethereum Swarm                  │
│                                             │
│  Profile Feed ──── nickname, avatar         │
│  Campaign Feed ─── published task PODs      │
│                                             │
│  Platform Signer ── Ethereum key signs      │
│  (feed writer)      feed updates on behalf  │
│                     of users                │
└─────────────────────────────────────────────┘
```

**Key principle:** The user's Ed25519 key signs their own credentials (self-sovereign). The platform's Ethereum key only handles Swarm feed writes (storage layer). These are separate concerns - the platform cannot forge credentials.

## Getting Started

### Prerequisites

- Node.js 18+
- Access to a Bee gateway (Ethereum Swarm node)
- A postage batch ID with sufficient balance

### Installation

```bash
git clone https://github.com/your-username/rehab-passport.git
cd rehab-passport
npm install
```

### Configuration

Copy the example environment file and fill in your values:

```bash
cp .env.example .env
```

| Variable | Description |
|---|---|
| `VITE_SWARM_GATEWAY` | URL of your Bee gateway |
| `VITE_SWARM_BATCH_ID` | Postage batch ID for Swarm uploads |
| `VITE_PLATFORM_SIGNER` | Ethereum private key for signing feed updates |

### Running

```bash
npm run dev
```

## Features

| Feature | Tech |
|---|---|
| Earn credits for positive actions | Ed25519-signed PODs |
| Verify any credential cryptographically | `nacl.sign.detached.verify` |
| Export portable passport | JSON download |
| Profile photo & nickname | Stored on Ethereum Swarm |
| Create custom task campaigns | Signed PODs published to Swarm |
| QR code scanning (simulated) | Ready for real camera integration |
| Levelling system | Gamification based on total credits |

## Future Development

- **Real QR scanning** - Camera-based scanning at task locations
- **Peer endorsements** - Housemates or support workers co-sign credentials
- **Reward redemption** - Trade credits for shop vouchers, gym passes, or rent discounts
- **Cross-housing portability** - Import passport when moving to new accommodation
- **Zero-knowledge proofs** - Prove reputation without revealing individual data
- **Multi-org federation** - Multiple charities share a trust network without sharing personal data

## Hackathon Context

This project was built in approximately 1.5 hours at a hackathon. The challenge was to create something innovative to support [OwnMerit](https://ownmerit.org) using decentralised web3 technology. The core insight: people rebuilding their lives deserve to own their progress, not have it held by an institution that could lose it, revoke it, or shut down.

## Licence

MIT
