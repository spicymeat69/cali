import cors from 'cors';
import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import db from './db.js';

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const upload = multer({ dest: path.join(__dirname, '../uploads') });

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

const getUser = db.prepare('SELECT * FROM users WHERE id = ?');
const getLikesCount = db.prepare('SELECT COUNT(*) as count FROM likes WHERE post_id = ?');
const getComments = db.prepare(`
  SELECT c.*, u.username FROM comments c
  JOIN users u ON u.id = c.user_id
  WHERE c.post_id = ? ORDER BY c.created_at DESC
`);

app.post('/api/auth/login', (req, res) => {
  const { username } = req.body;
  if (!username?.trim()) return res.status(400).json({ error: 'Username required' });
  db.prepare('INSERT OR IGNORE INTO users(username) VALUES(?)').run(username.trim());
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username.trim());
  res.json({ user });
});

app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  res.json({ url: `/uploads/${req.file.filename}` });
});

app.get('/api/posts', (req, res) => {
  const { minX = -5, maxX = 5, minY = -5, maxY = 5, board = 'main', ownerId } = req.query;
  const params = [board, minX, maxX, minY, maxY];
  let sql = `
    SELECT p.*, u.username,
    (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) as likeCount,
    (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) as commentCount
    FROM posts p JOIN users u ON u.id = p.user_id
    WHERE p.board = ? AND p.x BETWEEN ? AND ? AND p.y BETWEEN ? AND ?
  `;
  if (board === 'profile' && ownerId) {
    sql += ' AND p.user_id = ?';
    params.push(ownerId);
  }
  sql += ' ORDER BY p.created_at DESC';
  const posts = db.prepare(sql).all(...params);
  res.json({ posts });
});

app.post('/api/posts', (req, res) => {
  const { userId, x, y, board = 'main', ownerId, textContent, imageUrl, videoUrl, audioUrl } = req.body;
  if (!userId && userId !== 0) return res.status(400).json({ error: 'userId required' });
  if (board === 'profile' && Number(ownerId) !== Number(userId)) {
    return res.status(403).json({ error: 'Only owner can post on profile board' });
  }
  db.prepare(`
    INSERT INTO posts(user_id, x, y, board, text_content, image_url, video_url, audio_url)
    VALUES(?,?,?,?,?,?,?,?)
  `).run(userId, x, y, board, textContent || null, imageUrl || null, videoUrl || null, audioUrl || null);
  res.json({ ok: true });
});

app.get('/api/posts/:id', (req, res) => {
  const post = db.prepare(`
    SELECT p.*, u.username FROM posts p
    JOIN users u ON u.id = p.user_id
    WHERE p.id = ?
  `).get(req.params.id);
  if (!post) return res.status(404).json({ error: 'Not found' });
  res.json({
    post: {
      ...post,
      likeCount: getLikesCount.get(post.id).count,
      comments: getComments.all(post.id)
    }
  });
});

app.post('/api/posts/:id/like', (req, res) => {
  const { userId } = req.body;
  const existing = db.prepare('SELECT 1 FROM likes WHERE user_id = ? AND post_id = ?').get(userId, req.params.id);
  if (existing) {
    db.prepare('DELETE FROM likes WHERE user_id = ? AND post_id = ?').run(userId, req.params.id);
  } else {
    db.prepare('INSERT INTO likes(user_id, post_id) VALUES(?,?)').run(userId, req.params.id);
  }
  res.json({ liked: !existing });
});

app.post('/api/posts/:id/comments', (req, res) => {
  const { userId, text } = req.body;
  if (!text?.trim()) return res.status(400).json({ error: 'Comment text required' });
  db.prepare('INSERT INTO comments(post_id, user_id, text) VALUES(?,?,?)').run(req.params.id, userId, text.trim());
  res.json({ ok: true });
});

app.get('/api/profile/:id', (req, res) => {
  const user = getUser.get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const followers = db.prepare('SELECT COUNT(*) as count FROM follows WHERE following_id = ?').get(req.params.id).count;
  const postCount = db.prepare('SELECT COUNT(*) as count FROM posts WHERE user_id = ?').get(req.params.id).count;
  const totalLikes = db.prepare(`
    SELECT COUNT(*) as count FROM likes l
    JOIN posts p ON p.id = l.post_id
    WHERE p.user_id = ?
  `).get(req.params.id).count;
  res.json({ profile: { ...user, followers, postCount, totalLikes } });
});

app.post('/api/profile/:id/follow', (req, res) => {
  const { followerId } = req.body;
  db.prepare('INSERT OR IGNORE INTO follows(follower_id, following_id) VALUES(?,?)').run(followerId, req.params.id);
  res.json({ ok: true });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Cali backend running on ${PORT}`));
