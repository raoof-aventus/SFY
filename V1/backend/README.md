# Album Backend

Node.js + Express API that talks to the MySQL database used by the Album frontend. The stack intentionally matches your PhpMyAdmin/MySQL setup.

## Getting started

1. Copy `.env.example` to `.env` and fill in the database credentials that are already working in PhpMyAdmin.
2. Install dependencies with `npm install`.
3. Start the API with `npm run dev` (auto restarts) or `npm start`.

### CMS uploads directory

CMS routes that accept image uploads used to write into the frontend repo, which triggered permission errors on many hosts. Uploads now default to `backend/uploads/occasions` (the folder is created automatically). You can override the target directory by setting the optional `../frontend/src/assets/occasions-uploads/..` variable in `.env` to any path that the backend process can write to; Express will serve `/cms/occasions/assets/*` out of that directory.

If your database is hosted remotely or your network introduces occasional latency, the bootstrapping logic can now retry the connection several times before giving up. Adjust the optional `DB_CONNECT_TIMEOUT_MS`, `DB_CONNECT_RETRIES`, `DB_CONNECT_RETRY_DELAY_MS`, and `DB_KEEP_ALIVE_INITIAL_DELAY_MS` variables if the defaults (10 s timeout, three attempts, 2 s spacing) are not enough for your environment.

The server listens on `PORT` (default 5000) and exposes routes under `/api`.

## Available routes

- `GET /api/health` - sanity-check API status and database connectivity.
- `GET /api/albums` - fetch albums ordered by `created_at`.
- `GET /api/albums/:id` - fetch a single album row.
- `POST /api/albums` - create an album (title + optional fields).
- `PUT /api/albums/:id` - update album metadata.
- `DELETE /api/albums/:id` - remove an album.
- `GET /api/project-drafts?userId=123` - list autosaved projects for a user (optional `projectType` filter).
- `GET /api/project-drafts/:id?userId=123` - fetch a specific draft owned by the requesting user.
- `POST /api/project-drafts` - create/update a draft payload (`userId`, `projectType`, `step`, `payload`).
- `PUT /api/project-drafts/:id` - update fields for an existing draft (requires `userId` in the body).
- `DELETE /api/project-drafts/:id?userId=123` - remove a draft.
- `GET /api/data/users` - lightweight public roster for the marketing site.
- `GET /api/data/admin/users` - admin-only roster that surfaces device, location and status fields (requires `x-admin-scopes` to contain `data:read`).
- `GET /api/data/admin/orders` - compact order feed for dashboards (requires `x-admin-scopes` to contain `data:orders`).
- `GET /api/data/admin/users/:id/activity` - most recent activity log entries for a user (requires `x-admin-scopes` to contain `data:activity`).

> **Admin scopes:**  
> Admin tooling calls must send the `x-admin-scopes` header with the scopes they were granted.  
> For the new data routes, make sure your tokens/session provider includes `data:read`, `data:orders` and `data:activity` so the Express middleware lets the request through.

> **Database schema hint:**  
> The draft routes expect a `project_drafts` table similar to:
>
> ```sql
> CREATE TABLE project_drafts (
>   id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
>   user_id BIGINT UNSIGNED NOT NULL,
>   project_key VARCHAR(64) NOT NULL,
>   project_type ENUM('album','book') NOT NULL,
>   step INT UNSIGNED NOT NULL DEFAULT 1,
>   title VARCHAR(255) NULL,
>   cover_image_url TEXT NULL,
>   payload LONGTEXT NULL,
>   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
>   updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
>   UNIQUE KEY project_drafts_key_unique (project_key),
>   KEY project_drafts_user_idx (user_id),
>   CONSTRAINT project_drafts_user_fk FOREIGN KEY (user_id) REFERENCES `user`(id)
> );
> ```
>
> Adjust the column names/types to match your production schema if it differs.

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
