# Orbit Invoice Pilot

[![CI](https://github.com/lyantran/orbit-invoice-pilot/actions/workflows/ci.yml/badge.svg)](https://github.com/lyantran/orbit-invoice-pilot/actions/workflows/ci.yml)

**Live demo:** https://lyantran.github.io/orbit-invoice-pilot/

**Repository:** https://github.com/lyantran/orbit-invoice-pilot

**Demo video:** [demo.mp4](demo.mp4)

**Get paid on Stellar with one QR, then prove it onchain.**

Orbit Invoice Pilot is a non custodial invoice tool for freelancers and small teams. It creates a SEP-7 payment request, watches Stellar testnet through Horizon, verifies destination, asset code and issuer, exact amount in stroops and invoice memo, then produces a SHA-256 receipt proof.

![Orbit Invoice Pilot](screenshot.png)

## Why this is different

Most crypto invoice demos stop at showing an address. Orbit Invoice Pilot closes the loop:

1. The freelancer creates an invoice with a unique memo.
2. The client scans one SEP-7 QR or opens the share link and signs in their own wallet.
3. The app watches Horizon and only marks paid when destination, asset code and issuer, exact amount and memo all match.
4. The freelancer receives a transaction link and a SHA-256 receipt proof for accounting.

No backend. No custody. No seed phrase. No false paid state from an unrelated transfer.

## Features

- SEP-7 payment QR generated locally in the browser and wallet URI on Stellar testnet
- Circle testnet USDC with issuer pinned in SEP-7 and payment matching, so fake USDC cannot mark an invoice paid
- Client, description and due date carried in share links, history, receipt JSON and CSV
- Reproducible canonical receipt proof with one click verification after export
- Share link with destination, invoice ID, amount and asset in URL parameters
- Automatic form loading and payment watching when a complete share link opens
- Stellar account format and CRC16 checksum validation
- Clear validation for invoice ID, memo length and amount precision
- Invoice lifecycle states: `issued`, `waiting` and `paid`
- Local invoice history in browser `localStorage`, with one click reload and resume watching
- Copy payment URI, share link and SHA-256 receipt proof
- Export the current receipt as JSON
- Export local invoice history as CSV for accounting
- Real Horizon payment matching by destination, asset code and issuer, exact stroop amount and exact memo, paging through up to 2,000 recent payments

## Live proof on Stellar testnet

- Receiver: `GDJT4FCTC7UNCS64FGCTQFEESBWNPTAMBDBAWXBJRXM6IOPDWAL3NZ56`
- Payer: `GDVGEAQXR4ODNVG7AAGRU6KK3I7IZ3LSNIN5FUSVZPHYWRZRE7WKF4OG`
- Amount: `12.5 XLM`
- Memo: `INV-FREELANCE001`
- Ledger: `6433162`
- Transaction: https://stellar.expert/explorer/testnet/tx/b51ea65e29a652e0edf010081b306f2ef8af0a82a25327136471ebbaaffd0e7f

Open the [live demo](https://lyantran.github.io/orbit-invoice-pilot/), choose **Load verified demo**, and the app finds this real testnet payment through Horizon. The same proof is stored in [proof.json](proof.json).

Circle testnet USDC is implemented and tested, including issuer pinning and fake issuer rejection. The live proof above settles in XLM. A live USDC proof needs a payer wallet signature, so it is added only after that signed payment exists. It is never fabricated.

## Quick start

```bash
python3 -m http.server 8080
```

Open http://localhost:8080

## Test

```bash
node --test
```

Tests cover SEP-7 URI creation, Circle USDC issuer pinning and fake issuer rejection, Stellar checksum validation, exact stroop amount matching, Horizon paging, reproducible receipt proof verification, share link round trips, history status updates, receipt JSON fields and CSV escaping.

## Stellar integration

- SEP-7 `web+stellar:pay` URI with the Stellar testnet passphrase
- Horizon testnet account payments endpoint with joined transactions
- Exact memo, exact stroop amount and issued asset issuer verification before marking an invoice paid
- Stellar Expert testnet transaction link after verification
- SHA-256 receipt proof generated in the browser
- Payer wallet signs every payment; the app never requests private keys or seed phrases

## Market fit

Freelancers already send invoices and payment links every day. Stellar gives them fast low fee settlement, while Orbit Invoice Pilot gives them the missing invoice state: issued, waiting, paid and provable. Local history and accounting exports make the proof usable after the payment lands, without adding a backend or custody risk.

## Honest status

Functional Stellar testnet product prepared for Stellar Hacks Full Orbit. The QR, Horizon lookup, memo matching, local history, share links, exports and transaction proof are implemented. Mainnet mode, custom issued assets beyond Circle testnet USDC and cross device history sync are next steps. History is intentionally local to the browser in this version.

## License

MIT
