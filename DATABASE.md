# MongoDB configuration

The API supports local MongoDB and MongoDB Atlas through `MONGODB_URI`.

## Development

The API uses `apps/api/.env.development` by default:

```text
MONGODB_URI=mongodb://127.0.0.1:27017/Books
```

Start MongoDB locally, then run:

```bash
NODE_ENV=development pnpm --dir apps/api run start:dev
```

## Testing

```bash
NODE_ENV=testing pnpm --dir apps/api run test
```

The testing configuration uses `Books_test` and must point to an isolated MongoDB database.

## Production

Set `NODE_ENV=production` and provide `MONGODB_URI`, `JWT_ACCESS_SECRET`, and `WEB_ORIGIN` through the deployment environment or secret manager. Never commit credentials.

Atlas example:

```text
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/Books?retryWrites=true&w=majority
```

URI credentials are not logged. The health endpoint reports availability only:

```text
GET /api/health/database
```

A successful response is:

```json
{"status":"healthy","service":"mongodb"}
```

Startup waits for MongoDB, retries availability checks, and stops gracefully if the database remains unavailable.
