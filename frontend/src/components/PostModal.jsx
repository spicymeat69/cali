import { useEffect, useState } from 'react';

const API = 'http://localhost:4000/api';

export default function PostModal({ tile, user, board, ownerId, onClose, onPosted }) {
  const [textContent, setTextContent] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [videoFile, setVideoFile] = useState(null);
  const [audioFile, setAudioFile] = useState(null);
  const [detail, setDetail] = useState(tile.post || null);
  const [comment, setComment] = useState('');

  useEffect(() => {
    if (!tile.post?.id) return;
    fetch(`${API}/posts/${tile.post.id}`).then((r) => r.json()).then((d) => setDetail(d.post));
  }, [tile]);

  const upload = async (file) => {
    if (!file) return null;
    const fd = new FormData();
    fd.append('file', file);
    const resp = await fetch(`${API}/upload`, { method: 'POST', body: fd });
    const data = await resp.json();
    return `http://localhost:4000${data.url}`;
  };

  const submitPost = async () => {
    const [imageUrl, videoUrl, audioUrl] = await Promise.all([
      upload(imageFile),
      upload(videoFile),
      upload(audioFile)
    ]);

    await fetch(`${API}/posts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: user.id,
        ownerId,
        x: tile.x,
        y: tile.y,
        board,
        textContent,
        imageUrl,
        videoUrl,
        audioUrl
      })
    });
    onPosted();
  };

  const likePost = async () => {
    await fetch(`${API}/posts/${detail.id}/like`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: user.id })
    });
    const refreshed = await fetch(`${API}/posts/${detail.id}`).then((r) => r.json());
    setDetail(refreshed.post);
  };

  const addComment = async () => {
    await fetch(`${API}/posts/${detail.id}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: user.id, text: comment })
    });
    setComment('');
    const refreshed = await fetch(`${API}/posts/${detail.id}`).then((r) => r.json());
    setDetail(refreshed.post);
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>
          Tile {tile.x},{tile.y}
        </h3>

        {detail ? (
          <div className="post-view">
            <p>{detail.text_content}</p>
            {detail.image_url && <img src={detail.image_url} alt="post" />}
            {detail.video_url && <video src={detail.video_url} controls />}
            {detail.audio_url && <audio src={detail.audio_url} controls />}
            <div className="row">
              <button onClick={likePost}>Like ({detail.likeCount})</button>
            </div>
            <div className="row">
              <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Write comment" />
              <button onClick={addComment}>Send</button>
            </div>
            <ul>
              {detail.comments?.map((c) => (
                <li key={c.id}>
                  <strong>@{c.username}</strong>: {c.text}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="composer">
            <textarea value={textContent} onChange={(e) => setTextContent(e.target.value)} placeholder="Text content" />
            <label>
              Image <input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
            </label>
            <label>
              Video <input type="file" accept="video/*" onChange={(e) => setVideoFile(e.target.files?.[0] || null)} />
            </label>
            <label>
              Audio <input type="file" accept="audio/*" onChange={(e) => setAudioFile(e.target.files?.[0] || null)} />
            </label>
            <button onClick={submitPost}>Publish to tile</button>
          </div>
        )}
      </div>
    </div>
  );
}
