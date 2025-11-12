# Album Backend

Node.js + Express API that talks to the MySQL database used by the Album frontend. The stack intentionally matches your PhpMyAdmin/MySQL setup.

## Getting started

1. Copy `.env.example` to `.env` and fill in the database credentials that are already working in PhpMyAdmin.
2. Install dependencies with `npm install`.
3. Start the API with `npm run dev` (auto restarts) or `npm start`.

The server listens on `PORT` (default 5000) and exposes routes under `/api`.

## Available routes

- `GET /api/health` - sanity-check API status and database connectivity.
- `GET /api/albums` - fetch albums ordered by `created_at`.
- `GET /api/albums/:id` - fetch a single album row.
- `POST /api/albums` - create an album (title + optional fields).
- `PUT /api/albums/:id` - update album metadata.
- `DELETE /api/albums/:id` - remove an album.

The SQL assumes you have an `albums` table with at least the columns used inside `routes/albums.routes.js`. Adjust the column names or queries to match your actual schema.

## Project structure

```
backend/
|-- config/
|   `-- db.js
|-- src/
|   |-- app.js
|   |-- server.js
|   |-- middleware/
|   |   `-- validateRequest.js
|   `-- routes/
|       |-- albums.routes.js
|       |-- health.routes.js
|       `-- index.js
|-- .env.example
|-- package.json
`-- README.md
```

Tweak or extend the routes/controllers as needed for the rest of your project.
