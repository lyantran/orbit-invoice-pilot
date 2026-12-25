# Orbit Invoice Pilot

**Get paid on Stellar with one QR, then prove it onchain.**

Orbit Invoice Pilot is a non custodial invoice tool for freelancers and small teams. It creates a SEP-7 payment request, watches Stellar testnet through Horizon, verifies destination, asset, amount and invoice memo, then produces a SHA-256 receipt proof.

![Orbit Invoice Pilot](screenshot.png)

## Why this is different

Most crypto invoice demos stop at showing an address. Orbit Invoice Pilot closes the loop:

1. The freelancer creates an invoice with a unique memo.
2. The client scans one SEP-7 QR and signs in their own wallet.
3. The app watches Horizon and only marks paid when destination, asset, amount and memo all match.
4. The freelancer receives a transaction link and a SHA-256 receipt proof for accounting.

No backend. No custody. No seed phrase. No false paid state from an unrelated transfer.

## Live proof on Stellar testnet

- Receiver: `GDJT4FCTC7UNCS64FGCTQFEESBWNPTAMBDBAWXBJRXM6IOPDWAL3NZ56`
- Payer: `GDVGEAQXR4ODNVG7AAGRU6KK3I7IZ3LSNIN5FUSVZPHYWRZRE7WKF4OG`
- Amount: `12.5 XLM`
- Memo: `INV-FREELANCE001`
- Ledger: `6433162`
- Transaction: https://stellar.expert/explorer/testnet/tx/b51ea65e29a652e0edf010081b306f2ef8af0a82a25327136471ebbaaffd0e7f

Open the demo, choose **Load verified demo**, and the app finds this real testnet payment through Horizon.

## Quick start

```bash
python3 -m http.server 8080
```

Open http://localhost:8080

## Test

```bash
node --test
```

## Stellar integration

- SEP-7 `web+stellar:pay` URI with the Stellar testnet passphrase
- Horizon testnet account payments endpoint with joined transactions
- Exact memo verification before marking an invoice paid
- Stellar Expert testnet transaction link after verification
- SHA-256 receipt proof generated in the browser
- Payer wallet signs every payment; the app never requests private keys

## Market fit

Freelancers already send invoices and payment links every day. Stellar gives them fast low fee settlement, while Orbit Invoice Pilot gives them the missing invoice state: issued, waiting, paid and provable.

## Honest status

Functional Stellar testnet product prepared for Stellar Hacks Full Orbit. Mainnet mode, issued asset issuer selection, invoice history sync and accounting exports are next steps. Nothing in the current demo is mocked: the QR, Horizon lookup, memo matching and transaction proof use live Stellar testnet data.

## License

MIT
