# ReachFound API Reference

All application endpoints live under `/api` and return JSON. Protected endpoints require `Authorization: Bearer <token>`.

## Error Format

Domain, validation, and HTTP errors return both `detail` (for standard client compatibility) and structured `error` metadata with the request correlation ID:

```json
{
  "detail": "Founder not found",
  "error": {
    "code": "not_found",
    "message": "Founder not found",
    "details": null,
    "request_id": "c7b8f6a2-..."
  }
}
```

## Endpoint Groups

### Authentication (`/api/auth`)
| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Rate-limited (30/min). Creates user, default profile & settings. |
| `POST` | `/api/auth/login` | Public | Rate-limited (30/min). Issues HS256 JWT bearer token. |
| `GET` | `/api/auth/me` | Bearer | Returns active authenticated user profile. |

### Profile & Resume (`/api/profile`)
| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| `GET` | `/api/profile` | Bearer | Fetches or provisions candidate profile. |
| `PUT` | `/api/profile` | Bearer | Updates profile and recalculates completeness score. |
| `POST` | `/api/profile/resume` | Bearer | Validates PDF (<=5 MB, `%PDF` header), extracts text, updates profile & matches. |

### Startups & Research Review (`/api/startups`)
| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| `GET` | `/api/startups` | Bearer | Filter by `search`, `industry`, `stage`, `verification_status`. |
| `POST` | `/api/startups` | Bearer | Creates startup + `Manual Admin Entry` source. |
| `PUT` | `/api/startups/{id}` | Bearer | Updates startup fields. |
| `DELETE` | `/api/startups/{id}` | Bearer | Deletes startup and cascaded records. |
| `POST` | `/api/startups/import` | Bearer | Imports `startups`, `founders`, or `auto` detected UTF-8 CSV. |
| `POST` | `/api/startups/research/preview` | Bearer | Validates & previews CSVs, flags duplicates and missing evidence. |
| `POST` | `/api/startups/research/import` | Bearer | Controlled commit of reviewed non-duplicate records. |

### Founders (`/api/founders`)
| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| `GET` | `/api/founders` | Bearer | Filter by `search`, `industry`, `startup_id`, `saved_only`. |
| `GET` | `/api/founders/{id}` | Bearer | Returns founder details and source provenance. |
| `POST` / `PUT` / `DELETE` | `/api/founders` | Bearer | Create, update, or remove founder entries. |
| `POST` / `DELETE` | `/api/founders/{id}/save` | Bearer | Bookmark or unbookmark a founder for the current user. |

### Matching (`/api/matching`)
| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| `POST` | `/api/matching/discover` | Bearer | Computes normalized 35/25/25/15 scores and persists user matches. |
| `GET` | `/api/matching/results` | Bearer | Paginated query with `industry`, `min_score`, `saved_only`, `sort_by`. |

### Email Studio & Verification (`/api/emails`)
| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| `POST` | `/api/emails/generate` | Bearer | Generates grounded 80-150 word email using profile & match context. |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/emails/*` | Bearer | Full user-isolated draft CRUD. |
| `POST` | `/api/emails/test-send` | Bearer | **Safety-locked**: rejects `recipient_email != user.email` (HTTP 403) and unconfirmed sends (HTTP 400). Rate-limited (20/min). |
| `POST` | `/api/emails/verify` | Bearer | Syntax + DNS MX lookup check; writes `EmailVerification` audit row. |
| `POST` | `/api/emails/cost-calculator` | Bearer | Computes total and standardized cost per 1,000 founders. |

### Outreach, Dashboard & Settings (`/api`)
| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/outreach` | Bearer | User-scoped CRM tracking (`Draft`, `Test sent`, `Replied`, etc.). |
| `GET` | `/api/dashboard/stats` | Bearer | Overview metrics, top 5 matches, recent activity, SMTP mode flag. |
| `GET` / `PUT` | `/api/settings` | Bearer | User tone, daily goal, and preview banner preferences. |
