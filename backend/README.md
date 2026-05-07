# DeepScroll Backend

## Setup

```bash
cd backend
npm install
cp .env.example .env
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```

## Routes

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/profile`
- `PATCH /api/profile`
- `PUT /api/interests`
- `POST /api/save-url`
- `POST /api/save-text`
- `POST /api/save-pdf`
- `GET /api/library-feed`
- `GET /api/discover-feed`
- `POST /api/feed-events`
- `POST /api/highlight`
- `GET /api/highlights`
