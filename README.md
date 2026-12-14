# LUMA

LUMA is a personal life workspace. Its first working slice brings together daily tasks, weekly planning, habit tracking, notes, goals, and manual personal finance.

## Stack

- React + TypeScript + Vite (`frontend/`)
- Laravel JSON API (project root)
- MySQL (local Laragon setup)

## Run locally with Laragon

1. Start **MySQL** from Laragon.
2. Create an empty database named `luma` in HeidiSQL or phpMyAdmin. The default Laragon credentials in `.env` are `root` with a blank password; update them if yours differ.
3. From the LUMA project root, install PHP dependencies with `composer install` if they are not already installed.
4. Run `php artisan key:generate` once from the project root if `APP_KEY` is empty.
5. Run `php artisan migrate` from the project root to create all task, habit, note, goal, and finance tables.
6. From `frontend/`, run `npm install` and `npm run build`. This places the React app in Laravel's public folder.
7. In one terminal at the project root, run `php artisan serve` and open `http://127.0.0.1:8000`.

For live frontend reloads while developing, run `npm run dev` from `frontend/` and open the Vite URL shown in the terminal (usually `http://localhost:5173/app/`).

The Vite development server forwards `/api` requests to Laravel on `http://127.0.0.1:8000`.

## What's working in this first slice

- Overview, Today, Planner, Habits, Notes, Goals, Finance, Insights, Settings, and All tasks views
- Create, edit, complete, search, and delete tasks
- Optional due date, description, scheduled date/time, and duration; low, medium, and high priority
- Weekly date navigation and a daily timeline for scheduled tasks
- Weekly habit targets, daily check-ins, and streak tracking
- Notes with tags, categories, pinning, favorites, and archive
- Goals with status, target dates, milestones, and milestone-based progress
- Manual income and expense recording, category budgets, and IDR summaries
- Insights derived from task completion dates, habit check-ins, goals, and finance entries
- Cross-module search with Ctrl/Command+K and keyboard navigation
- Browser-saved workspace preferences and JSON data export
- Data stored in MySQL through Laravel's API
- Responsive layout with loading, empty, and API error states

No sample tasks or habits are inserted, so the app reflects only records you create.

## Current scope and privacy

This first local MVP has no authentication or multi-user access controls. Run it on your own machine and do not expose the API publicly with personal data. Before hosting it or adding accounts, implement authentication and enforce per-user authorization on every task and habit endpoint.

## Environment

Copy `.env.example` to `.env` for a fresh setup, then set `APP_KEY`, database name, user, and password. Frontend requests use the Vite proxy during local development; no secret keys belong in the frontend.
