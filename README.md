# plUSD Instant Redemption App

Production-ready application for redeeming plUSD tokens to USDT0 on Plasma Mainnet.

## Quick Start

```bash
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

## Features

- ✅ Correct contract interface: `redeemInstant(tokenOut, amountMTokenIn, minReceiveAmount, [recipient])`
- ✅ Slippage protection with adjustable tolerance
- ✅ Instant & Standard redemptions
- ✅ Custom recipient support
- ✅ Real-time fee display
- ✅ Minimum amount validation
- ✅ Smart approval flow

## Contract Addresses (Plasma Mainnet)

- **plUSD Token**: `0xf91c31299E998C5127Bc5F11e4a657FC0cF358CD`
- **Redemption Vault**: `0x24e49D2Ad8f0bcD0cF7F2A5Ab560Ca4319f6bd75`
- **USDT0 (Output)**: `0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb`

## How to Use

1. Connect wallet to **Plasma Mainnet** (Chain ID 9745)
2. Enter amount to redeem
3. Set slippage tolerance (default 0.5%)
4. Choose redemption mode (Instant or Standard)
5. Select recipient (Self or Custom address)
6. Approve plUSD spending (if needed)
7. Click Redeem!

## Network Details

- **Chain ID**: 9745
- **RPC**: https://rpc.plasma.to
- **Explorer**: https://plasmascan.to
- **Gas Token**: XPL

**Note**: You need XPL tokens for gas fees.

## Tech Stack

- React 18 + TypeScript
- Vite
- wagmi v2 + viem v2
- TanStack Query

Built for Plasma Mainnet with correct RedemptionVault integration.
