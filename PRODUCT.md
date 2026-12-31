# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js 16 (App Router, TypeScript), Tailwind CSS v4, Prisma 7 ORM with SQLite (`prisma/dev.db`), pnpm.

## Users

- **Admin**: Institutional library administrator responsible for staff accounts (`USERS`), catalog and category administration (`BOOKS`, `CATEGORIES`), circulation policy configuration, and operational reports.
- **Librarian**: Front-desk library staff responsible for rapid book search, member registration and maintenance (`MEMBERS`), borrowing and return transactions (`LOANS`, `LOAN_DETAILS`), live fine calculation, and printing borrow/return slips.

## Product Purpose

Replace manual circulation ledgers, stock discrepancies, miscalculated overdue fines, lost member/loan records, and slow manual reporting with a fast, role-protected library desk application aligned strictly with the 6-table relational ERD in `Library_Management_System_Project.pdf`.

## Positioning

A desk-ready academic Library Management System built strictly on the 6-table relational ERD (`USERS`, `CATEGORIES`, `BOOKS`, `MEMBERS`, `LOANS`, `LOAN_DETAILS`) with multi-book atomic loan transactions, live pre-confirmation fine calculation, visual shelf-copy health indicators, keyboard command lookup, and print-ready slips and reports.

## Operating Context

Daily indoor university library circulation desk under bright daylight and overhead LED lighting, used across desktop monitors and tablets throughout full shifts.

## Capabilities and Constraints

- Strict 6-table SQLite ERD (`USERS`, `CATEGORIES`, `BOOKS`, `MEMBERS`, `LOANS`, `LOAN_DETAILS`).
- Editable circulation policy (`loanPeriodDays`, `fineRatePerDay`, `libraryName`) stored in `config/library-policy.json` to preserve the 6-table database schema.
- Enforced business rules: `AvailableCopies > 0` before borrow, `Member.Status === 'active'`, `DueDate = LoanDate + loanPeriodDays`, `FineAmount = max(0, overdueDays) * fineRatePerDay`, `AvailableCopies` increments only on completed return, RBAC protection on all protected endpoints and screens.
- Verified against specification test cases `TC01`–`TC10`.

## Product Principles

- **Operational clarity over decoration**: Availability, overdue urgency, and fine math must be legible in under a second.
- **Atomic data integrity**: Every borrow and return updates inventory and loan records transactionally; impossible states are rejected server-side.
- **Keyboard and desk speed**: Instant search (`Ctrl+K`), slide-over editing without losing list context, and 1-click printable slips keep the circulation queue moving.
- **Role honesty**: Admin and Librarian permissions are enforced identically in the UI and on the server.
