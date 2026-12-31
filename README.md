# Library Management System (SETEC — Group SW8)

A full-stack **Next.js 16 + TypeScript + Tailwind CSS v4 + Prisma 7 + SQLite** Library Management System built strictly on the 6-table relational ERD (`USERS`, `CATEGORIES`, `BOOKS`, `MEMBERS`, `LOANS`, `LOAN_DETAILS`).

## Quick Setup

### Prerequisites
- **Node.js** `20.19+` / `22.12+` / `24+` (tested on Node 26)
- **pnpm** (`npm install -g pnpm`)

### 1. Install dependencies & approve native SQLite build
```bash
pnpm install
pnpm approve-builds --all -y
```

### 2. Configure environment
Copy `.env.example` to `.env` (already included for local dev):
```bash
cp .env.example .env
```

### 3. Generate Prisma Client, apply migrations & seed sample data
```bash
pnpm db:generate
pnpm prisma migrate dev
pnpm db:seed
```

### 4. Start the app
```bash
pnpm dev
```
Open **http://localhost:3000** and sign in with:
- **Admin**: `admin` / `admin123`
- **Librarian**: `librarian` / `librarian123`
- **Member (demo)**: `sokha.chan@setec.edu.kh` / `member123` — opens the read-only member portal at `/my`

## Useful Commands
- `pnpm test` — Run unit & integration tests (covers `TC01`–`TC10`)
- `pnpm typecheck` — Run TypeScript strict checks
- `pnpm lint` — Run ESLint
- `pnpm build` — Build for production (`pnpm start` to serve)

## Demo Member Portal
Members are plain `MEMBERS` rows (the ERD stays at 6 tables, no credential column), so demo members sign in with their **registered e-mail** and the shared demo password `member123`. Only *active* members can sign in.

- `/my` — books on loan, due dates, overdue status, accruing fines, and returned history
- `/my/catalog` — searchable, read-only catalog with live availability
- Member sessions cannot open staff pages or call staff APIs (and staff are redirected away from `/my`).
- Controlled by `DEMO_MEMBER_LOGIN` (`on`/`off`); defaults to on in development and **off in production**.

`pnpm db:seed` also adds demo members covering each case (safe to re-run): Sokha Chan (overdue + history), Chenda Rith (overdue), Rathana Sok (on-time), Bopha Keo (overdue + late fine), Kosal Heng (due today), Piseth Ngov (no history), Lina Chhorn (inactive). Try `chenda.rith@setec.edu.kh`, `kosal.heng@setec.edu.kh`, `piseth.ngov@student.edu`, etc.
