# Daymark 2.0

A lightweight personal workspace with tasks, calendar events, desktop reminders, and daily reports.

## Run on Windows

1. Install Node.js 20.19 or later, or 22.12 or later.
2. Double-click [`start.bat`](./start.bat), or run the following from this folder:

   ```sh
   npm install
   npm run dev
   ```

3. Open the local URL printed by Vite (normally http://localhost:5173).

## Use reminders

Choose a future date and time while adding a task. Select **Enable** in the notification prompt and allow notifications in your browser. The app checks reminders while it is open and sends a desktop notification when a task is due. Tasks and reminder state are saved in this browser on this device.

Browsers require a secure context for notifications. `localhost` is supported; a deployed site should use HTTPS. This browser-only app cannot deliver reminders while the browser/app is closed, and clearing site data removes saved tasks.

## Run with Docker

From this folder, run:

```sh
docker compose up --build
```

Then open http://localhost:8080. Stop the container with `Ctrl+C`, or run `docker compose down`.

## Features

- Add, complete, and delete tasks.
- Optional date/time reminders using the browser Notifications API.
- All, Today, Upcoming, and Done filters.
- Interactive monthly calendar with colorful events and event reminders.
- Daily reports with date, title, reflection, mood, history, and deletion.
- Local browser storage, progress indicators, and responsive layout.
- No account, server, or external database required.

See [`docs/SETUP.md`](./docs/SETUP.md) for the project layout and technical notes.
