# Cali

Cali is a clean modern social media web app with a very light orange + white visual style and an infinite coordinate-based tile board.

## Features

- Infinite pan and zoom board for shared posts.
- Tile-based posting: text, image, video, audio, or any combination.
- Post comments and like/unlike.
- Coordinate jump tool (go directly to x,y).
- Profile board mode where only the profile owner can post.
- Profile stats: followers, total likes, post count.
- Optimized viewport fetching: only requests posts in visible coordinate bounds.

## Stack

- Frontend: React + Vite.
- Backend: Express + SQLite (better-sqlite3).
- Uploads: multer with local storage.

## Run locally

```bash
npm install
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:4000

