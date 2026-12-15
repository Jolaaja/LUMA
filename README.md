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

## Send verification email through Gmail (local development)

The default `.env` uses Laravel's `log` mailer, which saves messages to `storage/logs/laravel.log` and does not send email. To deliver verification links to Gmail, use a Google App Password with Gmail SMTP:

1. Enable 2-Step Verification on the Gmail account that LUMA will send from.
2. Create an App Password at [Google App Passwords](https://myaccount.google.com/apppasswords). Google only offers this for eligible accounts with 2-Step Verification enabled; never use your regular Gmail password here.
3. Put these values in the project root `.env` (replace the example values; remove spaces from the App Password):

   ```dotenv
   MAIL_MAILER=smtp
   MAIL_SCHEME=smtp
   MAIL_HOST=smtp.gmail.com
   MAIL_PORT=587
   MAIL_USERNAME=your-account@gmail.com
   MAIL_PASSWORD=your-16-character-app-password
   MAIL_FROM_ADDRESS=your-account@gmail.com
   MAIL_FROM_NAME="${APP_NAME}"
   ```

4. Run `php artisan config:clear` from the project root, then restart `php artisan serve`.
5. Sign in to LUMA and use **Resend verification email**. Check Gmail's Inbox and Spam folders.

Keep the App Password in `.env` only. Do not commit it or paste it into source files, screenshots, or chat. Gmail's SMTP server uses `smtp.gmail.com`; Google documents TLS/STARTTLS on port 587 in [Gmail's official SMTP settings](https://support.google.com/mail/answer/7104828?hl=en).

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
