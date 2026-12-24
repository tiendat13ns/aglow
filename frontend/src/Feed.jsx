import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api.js";
import { leave, lockPage } from "./dialog.js";
import { calm } from "./spring.js";
import { timeLabel } from "./time.js";
import { Avatar, Icon, LikeButton, Logo, Menu } from "./ui.jsx";
import Upload from "./Upload.jsx";
import Viewer from "./Viewer.jsx";

export default function Feed({ user, onLeave }) {
  const page = useRef(null);
  const thumbs = useRef(new Map());
  const likes = useRef(new Map());
  const bottom = useRef(null);
  const [posts, setPosts] = useState(null);
  const [next, setNext] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [viewing, setViewing] = useState(null);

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

  // Cuộn gần tới cuối thì tự tải tiếp, như Instagram
  useEffect(() => {
    if (!next || error) return;
    const watcher = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watcher.disconnect();
      load(next);
    }, { rootMargin: "1200px" });
    watcher.observe(bottom.current);
    return () => watcher.disconnect();
  }, [next, error, load]);

  const toggleLike = useCallback(({ id, liked: before }) => {
    const liked = !before;
    const apply = (value) => setPosts((old) => old.map((p) => (p.id === id && p.liked !== value ? { ...p, liked: value, like_count: p.like_count + (value ? 1 : -1) } : p)));
    apply(liked); // hiện ngay, không đợi máy chủ
    // Bấm nhanh nhiều lần: gửi lần lượt, để lần bấm cuối luôn là kết quả cuối
    const sent = (likes.current.get(id) ?? Promise.resolve())
      .then(() => api(`posts/${id}/like`, { method: liked ? "PUT" : "DELETE" }))
      .catch((e) => {
        apply(before);
        fail(e);
      });
    likes.current.set(id, sent);
  }, [fail]);

  const logout = () => api("auth/logout", { method: "POST" }).then(() => onLeave(), fail);
  const openUpload = () => setUploading(true);
  const toTop = () => scrollTo({ top: 0, behavior: calm() ? "instant" : "smooth" });
  const account = (size, name) => (
    <Menu
      label={`Tài khoản ${user.username}`}
      className="nav-item me"
      trigger={<><Avatar name={user.username} size={size} />{name && <span>{name}</span>}</>}
      items={[{ label: "Đăng xuất", onSelect: logout }]}
    />
  );

  return (
    <>
      <div className="page" ref={page}>
        <div className="sky" />
        <header className="topbar narrow-only"><Logo size={28} /></header>
        <nav className="side wide-only" aria-label="Chính">
          <Logo size={28} />
          <button type="button" className="nav-item press on" onClick={toTop}><Icon name="home" size={26} /><span>Trang ảnh</span></button>
          <button type="button" className="nav-item press" onClick={openUpload}><i className="plus"><Icon name="plus" size={18} /></i><span>Đăng ảnh</span></button>
          {account(30, user.username)}
        </nav>
        <main className="feed">
          <h1 className="hidden">Ảnh mới của nhóm</h1>
          {posts?.length === 0 && <Empty onUpload={openUpload} />}
          {posts?.map((post, i) => (
            <Post key={post.id} post={post} eager={i < 2} thumbs={thumbs} onOpen={setViewing} onLike={toggleLike} onDelete={setDeleting} />
          ))}
          {loading && <div className="ghost" role="status" aria-label="Đang tải ảnh"><i /><b /></div>}
          <div ref={bottom} />
          {error && (
            <div className="trouble">
              <p role="alert" className="alert">{error}</p>
              {(!posts || next) && !loading && <button type="button" className="soft press" onClick={() => load(posts ? next : "")}>Thử lại</button>}
            </div>
          )}
          {posts?.length > 0 && !next && !loading && (
            <div className="caught-up"><i><Icon name="check" size={34} /></i><p>Bạn đã xem hết ảnh</p></div>
          )}
        </main>
      </div>
      <nav className="tabs narrow-only" aria-label="Chính">
        <button type="button" className="nav-item press on" aria-label="Trang ảnh" onClick={toTop}><Icon name="home" size={27} /></button>
        <button type="button" className="cta tab-add press" aria-label="Đăng ảnh" onClick={openUpload}><Icon name="plus" size={24} /></button>
        {account(32)}
      </nav>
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
      {viewing && <Viewer posts={posts} id={viewing} thumbs={thumbs} onMove={setViewing} onClose={() => setViewing(null)} onLike={toggleLike} />}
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

function Empty({ onUpload }) {
  return (
    <div className="empty">
      <div className="fan" aria-hidden="true">
        {["thuyen", "hoang-hon", "hoa"].map((name) => <img key={name} src={`/mau/${name}.jpg`} alt="" />)}
      </div>
      <h1>Chưa có ảnh nào</h1>
      <p>Đăng tấm đầu tiên để mọi người cùng xem.</p>
      <button type="button" className="cta press" onClick={onUpload}><Icon name="plus" size={18} />Đăng ảnh</button>
    </div>
  );
}

function Post({ post, eager, thumbs, onOpen, onLike, onDelete }) {
  const [ready, setReady] = useState(false);
  const [burst, setBurst] = useState(0);
  const waiting = useRef(0);
  const keep = useCallback((element) => {
    thumbs.current.set(post.id, element);
    return () => thumbs.current.delete(post.id);
  }, [post.id, thumbs]);

  // Chạm một lần: xem lớn. Chạm hai lần: thả tim.
  function tap(e) {
    if (e.detail === 0) return onOpen(post.id); // mở bằng bàn phím
    if (waiting.current) {
      clearTimeout(waiting.current);
      waiting.current = 0;
      setBurst((n) => n + 1);
      if (!post.liked) onLike(post);
      return;
    }
    waiting.current = setTimeout(() => {
      waiting.current = 0;
      onOpen(post.id);
    }, 260);
  }
  useEffect(() => () => clearTimeout(waiting.current), []);

  const loading = eager ? "eager" : "lazy";
  return (
    <article className="post">
      <header className="post-head">
        <Avatar name={post.author} size={38} />
        <strong>{post.author}</strong>
        <time dateTime={post.created_at}>{timeLabel(post.created_at)}</time>
        {post.mine && (
          <Menu label="Tùy chọn cho ảnh này" className="dots" trigger={<Icon name="more" size={22} />} items={[{ label: "Xóa ảnh", danger: true, onSelect: () => onDelete(post) }]} />
        )}
      </header>
      {/* Ảnh dọc dài hơn 3:4 được cắt bớt ở đây, bấm vào sẽ thấy đủ */}
      <button type="button" className={`media${ready ? " ready" : ""}`} ref={keep} style={{ aspectRatio: Math.max(3 / 4, post.width / post.height) }} aria-label={`Xem lớn ảnh của ${post.author}`} onClick={tap}>
        {/* Bản mờ phía sau: ảnh tỏa màu của chính nó xuống nền */}
        <img className="glow" src={post.image_url} alt="" loading={loading} />
        <img className="photo" src={post.image_url} alt={post.caption || `Ảnh của ${post.author}`} loading={loading} onLoad={() => setReady(true)} />
        {burst > 0 && <span key={burst} className="burst"><Icon name="heart" size={110} /></span>}
      </button>
      <div className="actions"><LikeButton post={post} onToggle={onLike} /></div>
      {post.caption && <p className="caption"><strong>{post.author}</strong> {post.caption}</p>}
    </article>
  );
}

function ConfirmDelete({ post, onClose, onDone, onExpired }) {
  const dialog = useRef(null);
  const panel = useRef(null);
  const scrim = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
    return lockPage();
  }, []);

  const close = () => leave(panel.current, scrim.current).then(onClose);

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
    await leave(panel.current, scrim.current);
    onDone();
    onClose();
  }

  return (
    <dialog ref={dialog} className="modal" aria-labelledby="confirm-title" onClose={onClose} onCancel={(e) => {
      e.preventDefault();
      close();
    }}>
      <div className="scrim" ref={scrim} onClick={close} />
      <div className="confirm" ref={panel}>
        <img src={post.image_url} alt="" />
        <h2 id="confirm-title">Xóa ảnh này?</h2>
        <p>Ảnh và các lượt thích sẽ mất hẳn, không lấy lại được.</p>
        {error && <p role="alert" className="alert">{error}</p>}
        <div className="confirm-buttons">
          <button type="button" className="soft press" autoFocus onClick={close}>Giữ lại</button>
          <button type="button" className="cta bad press" disabled={busy} onClick={remove}>{busy ? "Đang xóa…" : "Xóa ảnh"}</button>
        </div>
      </div>
    </dialog>
  );
}
