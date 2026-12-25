# DoraHacks submission draft

## Project name
Orbit Invoice Pilot

## One line pitch
Freelancers issue a Stellar invoice QR and receive automatic onchain proof when the exact payment lands.

## Description
Orbit Invoice Pilot is a non custodial Stellar invoice tool for freelancers and small teams. It creates a SEP-7 payment request, watches Stellar testnet through Horizon, verifies destination, asset, amount and invoice memo, then produces a SHA-256 receipt proof. The client signs in their own wallet. The freelancer never shares a seed phrase and never needs a backend.

## Stellar proof
Receiver GDJT4FCTC7UNCS64FGCTQFEESBWNPTAMBDBAWXBJRXM6IOPDWAL3NZ56
Transaction b51ea65e29a652e0edf010081b306f2ef8af0a82a25327136471ebbaaffd0e7f
Explorer https://stellar.expert/explorer/testnet/tx/b51ea65e29a652e0edf010081b306f2ef8af0a82a25327136471ebbaaffd0e7f

## Judging checklist
Working product 30: live SEP-7 QR, Horizon watching, exact memo match, real testnet tx, tests pass.
Innovation 25: invoice state machine closed by onchain memo proof plus SHA-256 receipt, no backend and no custody.
Market fit 25: freelancers and small teams who already send invoices and payment links.
Code quality 20: small auditable modules, tests, CI, MIT license, clear README and honest limits.
