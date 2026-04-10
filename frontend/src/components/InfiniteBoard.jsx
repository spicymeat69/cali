import { useEffect, useMemo, useState } from 'react';

const API = 'http://localhost:4000/api';
const TILE = 140;

export default function InfiniteBoard({ board, ownerId, onOpenTile, refreshSeed }) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [dragStart, setDragStart] = useState(null);
  const [posts, setPosts] = useState([]);
  const [gotoX, setGotoX] = useState('0');
  const [gotoY, setGotoY] = useState('0');

  const viewport = useMemo(() => {
    const w = window.innerWidth;
    const h = window.innerHeight - 96;
    const minX = Math.floor((-offset.x - w / 2) / (TILE * zoom)) - 2;
    const maxX = Math.ceil((-offset.x + w / 2) / (TILE * zoom)) + 2;
    const minY = Math.floor((-offset.y - h / 2) / (TILE * zoom)) - 2;
    const maxY = Math.ceil((-offset.y + h / 2) / (TILE * zoom)) + 2;
    return { minX, maxX, minY, maxY };
  }, [offset, zoom]);

  useEffect(() => {
    const params = new URLSearchParams({
      ...Object.fromEntries(Object.entries(viewport).map(([k, v]) => [k, String(v)])),
      board
    });
    if (ownerId) params.set('ownerId', ownerId);
    fetch(`${API}/posts?${params}`).then((r) => r.json()).then((d) => setPosts(d.posts));
  }, [viewport, board, ownerId, refreshSeed]);

  const tilePosts = useMemo(() => {
    const map = new Map();
    posts.forEach((p) => map.set(`${p.x},${p.y}`, p));
    return map;
  }, [posts]);

  const tiles = [];
  for (let x = viewport.minX; x <= viewport.maxX; x += 1) {
    for (let y = viewport.minY; y <= viewport.maxY; y += 1) {
      tiles.push({ x, y });
    }
  }

  return (
    <div
      className="board"
      onWheel={(e) => {
        e.preventDefault();
        const next = Math.min(2.2, Math.max(0.35, zoom - e.deltaY * 0.001));
        setZoom(next);
      }}
      onMouseDown={(e) => setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y })}
      onMouseUp={() => setDragStart(null)}
      onMouseLeave={() => setDragStart(null)}
      onMouseMove={(e) => {
        if (!dragStart) return;
        setOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
      }}
    >
      <div className="goto">
        <input value={gotoX} onChange={(e) => setGotoX(e.target.value)} placeholder="x" />
        <input value={gotoY} onChange={(e) => setGotoY(e.target.value)} placeholder="y" />
        <button
          onClick={() => {
            const x = Number(gotoX);
            const y = Number(gotoY);
            if (Number.isNaN(x) || Number.isNaN(y)) return;
            setOffset({ x: -x * TILE * zoom, y: -y * TILE * zoom });
          }}
        >
          Go to
        </button>
      </div>

      <div className="grid-layer" style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})` }}>
        {tiles.map((tile) => {
          const post = tilePosts.get(`${tile.x},${tile.y}`);
          return (
            <button
              key={`${tile.x},${tile.y}`}
              className={`tile ${post ? 'filled' : ''}`}
              style={{ left: tile.x * TILE, top: tile.y * TILE, width: TILE - 8, height: TILE - 8 }}
              onClick={() => onOpenTile({ ...tile, post })}
            >
              <strong>
                {tile.x},{tile.y}
              </strong>
              {post && (
                <>
                  <p>{post.text_content?.slice(0, 60) || 'Media post'}</p>
                  <small>❤ {post.likeCount} · 💬 {post.commentCount}</small>
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
