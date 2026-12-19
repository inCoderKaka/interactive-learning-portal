# Asha Rao
**Backend Engineer · Payments**

asha.rao@example.com · Pune, India

[Profile](https://example.com/in/asha) · [Code](https://example.org/asha) (made-up links)

## At a glance

| | |
|---|---|
| **Scale** | 40 million payments a month across 6 regions, with every retry, refund and reversal tracked from the first request to the final settlement |
| **Speed** | Checkout p95 900 ms to 180 ms |
| **Quality** | 310 automated tests |

## Experience

### Acme Payments · Pune
**Engineer → Senior Engineer** · Jan 2022 – Present

#### Ledger and settlement
- **Ledger rewrite (2023):** Replaced a nightly batch with a streaming ledger that now posts every entry within a minute of the payment.
  - Chose an append-only table over in-place updates, so that every balance can be rebuilt from its history.
  - Wrote the migration plan and ran it with no downtime.
- **Refunds:** Built an idempotent refunds service used by 30 merchants.
- **Reconciliation (2024):** Cut unmatched entries from 4% to 0.1% with a three-way match between the bank file, the ledger and the gateway.

#### Reliability
- **Alerts:** Moved paging from averages to percentiles, which halved the number of false alarms during the first quarter after launch.
  - Error budgets:
    - One budget for each service.
    - Reviewed every month.
- **On-call:** Led the rota for 8 people.

## Projects

| Project | What it is | Links |
|---|---|---|
| **Orbit: Job Tracker** | Keeps job applications, notes and reminders in one place, with a weekly summary sent by email | [Live](https://orbit.example.com) · [Code](https://example.org/asha/orbit) |
| **Tide** | Tide tables for small harbours | [Code](https://example.org/asha/tide) |
| **Loom** | Weaving patterns from photos | [Code](https://example.org/asha/loom) |

## Skills

| | |
|---|---|
| **Languages** | Java, Python, SQL |
| **Data** | PostgreSQL (partitioning, replication), Kafka, Redis |
| **Tools** | Docker, Git |

## Certifications

| Certification | Issuer | Year |
|---|---|---|
| [Cloud Basics](https://example.com/verify/abc) | Example Academy | 2021 |
| Databases | Example Academy | 2020 |
| Networks | City College | 2019 |
