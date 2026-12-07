# ReachFound CSV Import Format Specification

ReachFound supports importing and updating Indian startups and founders via UTF-8 CSV files.

## 1. Startups CSV (`sample_startups.csv`)

| Column | Required | Format / Notes |
| --- | --- | --- |
| `startup_code` | Yes | Unique stable identifier (e.g., `ST-AI-001`) |
| `name` | Yes | Official startup name |
| `website` | No | Official URL (`https://...`) |
| `industry` | Yes | e.g., `Artificial Intelligence`, `SaaS`, `Fintech`, `Healthtech`, `Developer Tools`, `E-commerce` |
| `headquarters` | No | City, State, Country |
| `founded_year` | No | 4-digit year (1990–2030) |
| `description` | Yes | Factual company summary |
| `technologies` | No | Semicolon-separated list (`Python;FastAPI;PostgreSQL`) |
| `stage` | No | e.g., `Seed`, `Series A`, `Bootstrapped / Mature` |
| `careers_url` | No | Official careers page URL |
| `hiring_info_verified` | No | `true` or `false` (only `true` when verified from an official careers page) |
| `source_url` | Yes | Public verification URL (company website, YC directory, etc.) |
| `verification_date` | No | `YYYY-MM-DD` |

## 2. Founders CSV (`sample_founders.csv`)

| Column | Required | Format / Notes |
| --- | --- | --- |
| `founder_code` | Yes | Unique stable identifier (e.g., `FND-001`) |
| `startup_code` | Yes | Must match an existing `startup_code` in the database |
| `name` | Yes | Founder full name |
| `designation` | Yes | e.g., `Co-founder & CEO`, `Co-founder & CTO` |
| `linkedin_url` | No | Public LinkedIn profile URL |
| `public_email` | No | Publicly documented professional email ONLY (leave blank if unavailable; never fabricate or guess) |
| `email_verification_status` | No | One of: `Not checked`, `Syntax valid`, `Domain valid`, `Provider verified`, `Catch-all`, `Risky`, `Invalid`, `Bounced`, `Unavailable` |
| `email_source` | No | Where the email was found or why it is unavailable |
| `verification_date` | No | `YYYY-MM-DD` |
| `background` | No | Publicly documented founder background |
| `skills_interests` | No | Semicolon-separated list (`Python;Developer Tools;Open Source`) |

