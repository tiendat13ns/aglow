import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api.js";
import { timeLabel } from "./time.js";
import { Avatar, Logo, Plus } from "./ui.jsx";
import Upload from "./Upload.jsx";

export default function Feed({ user, onLeave }) {
  const page = useRef(null);
  const [posts, setPosts] = useState(null);
  const [next, setNext] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const fail = useCallback((e) => {
    if (e.status === 401) onLeave(e.message);
    else setError(e.message);
  }, [onLeave]);

  const load = useCallback(async (query = "") => {
    setLoading(true);
    setError("");
    try {
      const data = await api(`posts?${query}`);
      setPosts((old) => (query ? [...old, ...data.posts] : data.posts));
      setNext(data.next);
    } catch (e) {
      fail(e);
    }
    setLoading(false);
  }, [fail]);

  useEffect(() => {
    document.title = "aglow";
    load();
  }, [load]);

  const change = useCallback((id, edit) => {
    setPosts((old) => old.map((post) => (post.id === id ? { ...post, ...edit(post) } : post)));
  }, []);

  const logout = () => api("auth/logout", { method: "POST" }).then(() => onLeave(), fail);
  const openUpload = () => setUploading(true);

  return (
    <>
      <div className="page" ref={page}>
        <header className="bar">
          <div className="bar-inner">
            <a href="/" aria-label="aglow, về trang ảnh"><Logo /></a>
            <button type="button" className="cta small press wide-only" onClick={openUpload}><Plus />Đăng ảnh</button>
            <span className="me wide-only"><Avatar name={user.username} size={36} />{user.username}</span>
            <button type="button" className="text-button" onClick={logout}>Đăng xuất</button>
          </div>
        </header>
        <main className="feed">
          <h1>Ảnh mới của nhóm</h1>
          {error && <p role="alert" className="alert">{error}</p>}
          {!posts && loading && <p className="quiet">Đang tải ảnh…</p>}
          {!posts && !loading && <button type="button" className="soft press" onClick={() => load()}>Thử lại</button>}
          {posts?.length === 0 && (
            <div className="empty">
              <h2>Chưa có ảnh nào</h2>
              <p>Đăng tấm đầu tiên để mọi người cùng xem.</p>
              <button type="button" className="cta press" onClick={openUpload}><Plus />Đăng ảnh</button>
            </div>
          )}
          {posts?.map((post, i) => (
            <Post key={post.id} post={post} eager={i < 2} change={change} onError={fail} onDelete={() => setDeleting(post)} />
          ))}
          {next && (
            <button type="button" className="soft press more" disabled={loading} onClick={() => load(next)}>
              {loading ? "Đang tải…" : "Xem ảnh cũ hơn"}
            </button>
          )}
          {posts?.length > 0 && !next && <p className="quiet">Bạn đã xem hết ảnh.</p>}
        </main>
      </div>
      {posts?.length !== 0 && (
        <button type="button" className="cta press floating narrow-only" onClick={openUpload}><Plus />Đăng ảnh</button>
      )}
      {uploading && (
        <Upload
          page={page}
          onClose={() => setUploading(false)}
          onExpired={onLeave}
          onDone={(post) => {
            setPosts((old) => [post, ...(old ?? [])]);
            scrollTo(0, 0);
          }}
        />
      )}
      {deleting && (
        <ConfirmDelete
          post={deleting}
          onClose={() => setDeleting(null)}
          onExpired={onLeave}
          onDone={() => setPosts((old) => old.filter((post) => post.id !== deleting.id))}
        />
      )}
    </>
  );
}

function Post({ post, eager, change, onError, onDelete }) {
  const queue = useRef(Promise.resolve());
  const [touched, setTouched] = useState(false);
  const ratio = post.width / post.height;

  function toggleLike() {
    const liked = !post.liked;
    const apply = (value) => change(post.id, (p) => (p.liked === value ? {} : { liked: value, like_count: p.like_count + (value ? 1 : -1) }));
    setTouched(true);
    apply(liked); // hiện ngay, không đợi máy chủ
    // Bấm nhanh nhiều lần: gửi lần lượt, để lần bấm cuối luôn là kết quả cuối
    queue.current = queue.current
      .then(() => api(`posts/${post.id}/like`, { method: liked ? "PUT" : "DELETE" }))
      .catch((e) => {
        apply(!liked);
        onError(e);
      });
  }

  return (
    <article className="post">
      <img
        className="photo"
        src={post.image_url}
        alt={post.caption || `Ảnh của ${post.author}`}
        loading={eager ? "eager" : "lazy"}
        style={{ "--ratio": ratio }}
      />
      <div className="post-info">
        <div className="who">
          <Avatar name={post.author} />
          <div>
            <strong>{post.author}</strong>
            <time dateTime={post.created_at}>{timeLabel(post.created_at)}</time>
          </div>
        </div>
        {post.caption && <p className="caption">{post.caption}</p>}
        <div className="actions">
          <button type="button" className={`like press${post.liked ? " on" : ""}${touched ? " touched" : ""}`} aria-pressed={post.liked} aria-label={`Thích, ${post.like_count} lượt`} onClick={toggleLike}>
            <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24">
              <path d="M12 20.5 4.2 12.8a5 5 0 0 1 7.1-7.1l.7.7.7-.7a5 5 0 0 1 7.1 7.1Z" />
            </svg>
            {post.liked ? "Đã thích" : "Thích"}<span>{post.like_count}</span>
          </button>
          {post.mine && <button type="button" className="danger press" onClick={onDelete}>Xóa ảnh</button>}
        </div>
      </div>
    </article>
  );
}

function ConfirmDelete({ post, onClose, onDone, onExpired }) {
  const dialog = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
  }, []);

  async function remove() {
    setBusy(true);
    setError("");
    try {
      await api(`posts/${post.id}`, { method: "DELETE" });
    } catch (e) {
      if (e.status === 401) return onExpired(e.message);
      if (e.status !== 404) {
        setError(e.message);
        return setBusy(false);
      }
    }
    onDone();
    onClose();
  }

  return (
    <dialog ref={dialog} className="confirm" aria-labelledby="confirm-title" onClose={onClose}>
      <img src={post.image_url} alt="" />
      <h2 id="confirm-title">Xóa ảnh này?</h2>
      <p>Ảnh và các lượt thích sẽ mất hẳn, không lấy lại được.</p>
      {error && <p role="alert" className="alert">{error}</p>}
      <div className="confirm-buttons">
        <button type="button" className="soft press" autoFocus onClick={() => dialog.current.close()}>Giữ lại</button>
        <button type="button" className="danger solid press" disabled={busy} onClick={remove}>{busy ? "Đang xóa…" : "Xóa ảnh"}</button>
      </div>
    </dialog>
  );
}
