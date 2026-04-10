import { useEffect, useMemo, useState } from 'react';
import InfiniteBoard from './components/InfiniteBoard';
import PostModal from './components/PostModal';

const API = 'http://localhost:4000/api';

export default function App() {
  const [username, setUsername] = useState('');
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('main');
  const [refreshSeed, setRefreshSeed] = useState(0);
  const [selectedTile, setSelectedTile] = useState(null);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    if (!user) return;
    fetch(`${API}/profile/${user.id}`).then((r) => r.json()).then((d) => setProfile(d.profile));
  }, [user, refreshSeed]);

  const boardConfig = useMemo(() => {
    if (tab === 'main') return { board: 'main' };
    return { board: 'profile', ownerId: user?.id };
  }, [tab, user]);

  const login = async () => {
    const resp = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username })
    });
    const data = await resp.json();
    setUser(data.user);
  };

  if (!user) {
    return (
      <div className="login-shell">
        <div className="card">
          <h1>Cali</h1>
          <p>Infinite social coordinate board.</p>
          <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Choose username" />
          <button onClick={login}>Enter</button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header>
        <h2>Cali</h2>
        <nav>
          <button className={tab === 'main' ? 'active' : ''} onClick={() => setTab('main')}>Main Board</button>
          <button className={tab === 'profile' ? 'active' : ''} onClick={() => setTab('profile')}>My Board</button>
        </nav>
        <div className="stats">
          <span>@{user.username}</span>
          <span>Followers: {profile?.followers ?? 0}</span>
          <span>Total Likes: {profile?.totalLikes ?? 0}</span>
          <span>Posts: {profile?.postCount ?? 0}</span>
        </div>
      </header>

      <InfiniteBoard
        user={user}
        board={boardConfig.board}
        ownerId={boardConfig.ownerId}
        onOpenTile={setSelectedTile}
        refreshSeed={refreshSeed}
      />

      {selectedTile && (
        <PostModal
          tile={selectedTile}
          user={user}
          board={boardConfig.board}
          ownerId={boardConfig.ownerId}
          onClose={() => setSelectedTile(null)}
          onPosted={() => {
            setSelectedTile(null);
            setRefreshSeed((v) => v + 1);
          }}
        />
      )}
    </div>
  );
}
