# DoraHacks submission

## Project name
Orbit Invoice Pilot

## Links
Live demo: https://lyantran.github.io/orbit-invoice-pilot/
Repository: https://github.com/lyantran/orbit-invoice-pilot
Demo video: https://github.com/lyantran/orbit-invoice-pilot/blob/main/demo.mp4

## One line pitch
Freelancers issue a Stellar invoice QR or share link and receive automatic onchain proof when the exact payment lands.

## Description
Orbit Invoice Pilot is a non custodial Stellar invoice tool for freelancers and small teams. It creates a SEP-7 payment request, watches Stellar testnet through Horizon, verifies destination, asset code and issuer, exact amount in stroops and invoice memo, then produces a SHA-256 receipt proof. Invoices move through issued, waiting and paid states, are saved in local browser history, can be shared through URL parameters that auto load on open, and can be exported as receipt JSON or history CSV for accounting. Stellar account checksum, amount precision and memo length are validated before an invoice is issued. The client signs in their own wallet. The freelancer never shares a seed phrase and never needs a backend.

## Stellar proof
Receiver GDJT4FCTC7UNCS64FGCTQFEESBWNPTAMBDBAWXBJRXM6IOPDWAL3NZ56
Payer GDVGEAQXR4ODNVG7AAGRU6KK3I7IZ3LSNIN5FUSVZPHYWRZRE7WKF4OG
Amount 12.5 XLM
Memo INV-FREELANCE001
Ledger 6433162
Transaction b51ea65e29a652e0edf010081b306f2ef8af0a82a25327136471ebbaaffd0e7f
Explorer https://stellar.expert/explorer/testnet/tx/b51ea65e29a652e0edf010081b306f2ef8af0a82a25327136471ebbaaffd0e7f

## Judging checklist
Working product 30: live demo, SEP-7 QR, share link auto load, Horizon watching, exact memo match, real testnet tx, local history and exports.
Innovation 25: invoice state machine closed by onchain memo proof plus SHA-256 receipt, no backend and no custody.
Market fit 25: freelancers and small teams who already send invoices and payment links, with accounting ready JSON and CSV records.
Code quality 20: small auditable modules, checksum and input validation, automated tests, CI badge and workflow, full MIT license, clear README and honest limits.

## Honest status
Functional on Stellar testnet. Mainnet mode, custom issued assets beyond Circle testnet USDC and cross device history sync are next steps. Invoice history is local to the browser in this version.
