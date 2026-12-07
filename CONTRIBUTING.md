# Contributing to ReachFound

Thank you for helping improve ReachFound.

## Architecture Principles

- **Backend (`backend/app/`)**: Modular Monolith with unidirectional dependencies (`api/` -> `services/` -> `repositories/` -> `models/`). Keep FastAPI handlers thin and keep domain logic inside `services/`.
- **Frontend (`frontend/src/`)**: Feature-based layout (`features/<domain>/`). Keep UI copy approachable and free of internal algorithm names or backend implementation details.
- **Database**: All schema updates must ship with an Alembic migration inside `backend/alembic/versions/`.
- **Safe Outreach Guarantee**: Never relax the backend lock requiring `/api/emails/test-send` recipients to match the authenticated user's verified email address.

## Local Development Checks

Run all quality checks before opening a pull request:

```bash
# Backend lint & tests
cd backend
.venv/bin/ruff check app tests
.venv/bin/pytest -v tests

# Frontend lint, tests & production build
cd ../frontend
npm run lint
npm test
npm run build
```

## Commit Style

Use Conventional Commits:
- `feat(scope): ...`
- `fix(scope): ...`
- `refactor(scope): ...`
- `test(scope): ...`
- `docs: ...`
- `ci: ...`
