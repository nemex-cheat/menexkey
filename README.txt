MENEX KEY SYSTEM PANEL v3

Files:
- index.html: panel UI
- style.css: responsive styling
- app.js: API client and automatic startup health check
- config.js: public Worker URL only

Worker URL is configured as:
https://menex-key-api.otocofex.workers.dev

The page calls GET /health automatically on startup. It displays online/offline state. Registration/login and panel actions use user sessions. The browser does not contain CONNECT_SECRET.

Deploy all four files to the Vercel project root and redeploy. If Vercel has a build cache, redeploy with cache disabled or use the updated ?v=3 asset query strings.
