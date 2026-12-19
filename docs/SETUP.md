# Project setup and notes

## Structure

```text
todo-app/
├── docs/SETUP.md
├── src/
│   ├── App.jsx
│   ├── main.jsx
│   └── styles.css
├── .dockerignore
├── Dockerfile
├── docker-compose.yml
├── index.html
├── package.json
├── start.bat
└── vite.config.js
```

## Development

- React 18 and Vite provide the single-page application and fast local development.
- Vite requires Node.js 20.19+ or 22.12+.
- `npm run dev` starts the development server.
- `npm run build` generates the production site in `dist/`.
- The Docker image builds the static site and serves it with Nginx.

## Data and notifications

Tasks are stored in the browser's `localStorage` under `daymark.tasks.v1`; they do not sync across browsers or devices. Notification permission must be granted by the user. Due reminders are checked every 15 seconds while the app is open. The browser does not guarantee web-page notifications after the page or browser is closed; background delivery would need a push-enabled service worker and a server.
