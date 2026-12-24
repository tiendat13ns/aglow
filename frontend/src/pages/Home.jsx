import { useCallback, useEffect, useRef, useState } from "react";
import ListEnd from "../components/ListEnd.jsx";
import { Post, Tile } from "../components/Post.jsx";
import Suggestions from "../components/Suggestions.jsx";
import { Avatar, Icon, Logo } from "../components/ui.jsx";
import Viewer from "../components/Viewer.jsx";
import ChangePassword from "../dialogs/ChangePassword.jsx";
import Comments from "../dialogs/Comments.jsx";
import ConfirmDelete from "../dialogs/ConfirmDelete.jsx";
import EditPost from "../dialogs/EditPost.jsx";
import FollowList from "../dialogs/FollowList.jsx";
import Upload from "../dialogs/Upload.jsx";
import { usePeople } from "../hooks/usePeople.js";
import { usePhotos } from "../hooks/usePhotos.js";
import { api } from "../lib/api.js";
import { go, Link, profilePath } from "../lib/router.jsx";
import { calm } from "../lib/spring.js";
import People from "./People.jsx";
import Profile from "./Profile.jsx";

/** Đường dẫn nào thì hiện trang nào, lọc ảnh ra sao. */
function readPath(path) {
  const [, first, ...rest] = path.split("/");
  let value = rest.join("/");
  try {
    value = decodeURIComponent(value);
  } catch {
    // đường dẫn gõ sai: cứ để nguyên, trang sẽ báo không có gì
  }
  if (first === "u" && value) return { name: "profile", value, query: `author=${encodeURIComponent(value)}` };
  if (first === "dia-diem" && value) return { name: "place", value, query: `place=${encodeURIComponent(value)}` };
  if (first === "moi-nguoi") return { name: "people", query: null };
  if (first === "theo-doi") return { name: "following", query: "following=1" };
  return { name: "feed", query: "" };
}

export default function Home({ user, path, onUser, onLeave }) {
  const me = user.username;
  const route = readPath(path);
  const page = useRef(null);
  const thumbs = useRef(new Map());
  const [overlay, setOverlay] = useState(null); // { kind, post | id | list }
  const [toast, setToast] = useState(null);

  const say = useCallback((text) => setToast({ text, key: performance.now() }), []);
  const fail = useCallback((e) => (e.status === 401 ? onLeave(e.message) : say(e.message)), [onLeave, say]);
  const photos = usePhotos(route.query, onLeave);
  const { list } = photos;
  const { people, load: loadPeople, merge, follow: toggleFollow } = usePeople(me, fail);

  useEffect(() => {
    loadPeople();
  }, [loadPeople]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);
  const title = { profile: route.value, place: route.value, people: "Mọi người", following: "Đang theo dõi" }[route.name];
  useEffect(() => {
    document.title = title ? `${title} · aglow` : "aglow";
  }, [title]);

  const close = useCallback(() => setOverlay(null), []);
  const act = useCallback((kind, post) => setOverlay(kind === "view" ? { kind, id: post.id } : { kind, post }), []);
  const like = useCallback((post) => photos.toggleLike(post, fail), [photos.toggleLike, fail]);
  const follow = useCallback((person) => {
    toggleFollow(person).then(() => photos.forget((key) => key === "following=1"));
  }, [toggleFollow, photos.forget]);
  const logout = useCallback(() => api("auth/logout", { method: "POST" }).then(() => onLeave(), fail), [onLeave, fail]);

  const setAvatar = useCallback(async (file) => {
    const form = new FormData();
    if (file) form.append("image", file);
    try {
      const next = (await api("me/avatar", file ? { method: "PUT", form } : { method: "DELETE" })).user;
      onUser(next);
      photos.change((p) => p.author === me, () => ({ author_avatar: next.avatar }));
      merge([{ ...people[me], avatar: next.avatar }]);
    } catch (e) {
      fail(e);
    }
  }, [people, me, onUser, photos.change, merge, fail]);

  const goHome = () => {
    if (route.name !== "feed") return go("/");
    if (scrollY < 10) return photos.load("");
    scrollTo({ top: 0, behavior: calm() ? "instant" : "smooth" });
  };
  const upload = () => setOverlay({ kind: "upload" });
  const more = <ListEnd list={list} onLoad={(next) => photos.load(route.query, next)} />;
  const grid = list.posts?.length > 0 && (
    <ul className="grid">{list.posts.map((post) => <Tile key={post.id} post={post} thumbs={thumbs} onAct={act} />)}</ul>
  );
  const nav = (label, icon, active, onClick) => (
    <button type="button" className={`nav-item press${active ? " on" : ""}`} aria-current={active ? "page" : undefined} aria-label={label} onClick={onClick}>
      {icon}<span className="wide-only">{label}</span>
    </button>
  );
  const isMe = route.name === "profile" && route.value === me;
  const links = (
    <>
      {nav("Trang ảnh", <Icon name="home" size={26} />, route.name === "feed" || route.name === "following", goHome)}
      {nav("Mọi người", <Icon name="people" size={26} />, route.name === "people", () => go("/moi-nguoi"))}
    </>
  );

  return (
    <>
      <div className="page" ref={page}>
        <div className="sky" />
        <header className="topbar narrow-only"><Link to="/" aria-label="aglow, về trang ảnh"><Logo size={28} /></Link></header>
        <nav className="side wide-only" aria-label="Chính">
          <Link to="/" aria-label="aglow, về trang ảnh"><Logo size={28} /></Link>
          {links}
          {nav("Đăng ảnh", <i className="plus"><Icon name="plus" size={18} /></i>, false, upload)}
          <div className="side-end">{nav(me, <Avatar name={me} src={user.avatar} size={30} />, isMe, () => go(profilePath(me)))}</div>
        </nav>
        <div className="layout">
          {(route.name === "feed" || route.name === "following") && (
            <>
              <main className="feed">
                <h1 className="hidden">{route.name === "feed" ? "Ảnh mới của nhóm" : "Ảnh của người bạn theo dõi"}</h1>
                <nav className={`segment${route.name === "following" ? " following" : ""}`} aria-label="Lọc ảnh">
                  <Link to="/" aria-current={route.name === "feed" ? "page" : undefined}>Tất cả</Link>
                  <Link to="/theo-doi" aria-current={route.name === "following" ? "page" : undefined}>Đang theo dõi</Link>
                </nav>
                {list.posts?.length === 0 && (route.name === "feed" ? <Empty onUpload={upload} /> : (
                  <div className="nothing">
                    <h2>Chưa có ảnh nào ở đây</h2>
                    <p>Theo dõi vài người, ảnh của họ sẽ hiện ở trang này.</p>
                    <button type="button" className="cta press" onClick={() => go("/moi-nguoi")}>Tìm người để theo dõi</button>
                  </div>
                ))}
                {list.posts?.map((post, i) => <Post key={post.id} post={post} eager={i < 2} thumbs={thumbs} onLike={like} onAct={act} />)}
                {more}
              </main>
              <Suggestions people={people} me={me} onFollow={follow} />
            </>
          )}
          {route.name === "people" && <People people={people} me={me} onFollow={follow} />}
          {route.name === "profile" && (
            <Profile
              key={route.value} username={route.value} me={me} people={people} merge={merge}
              onFollow={follow} onAvatar={setAvatar} onLogout={logout} onUpload={upload} say={say}
              onPassword={() => setOverlay({ kind: "password" })} onList={(kind) => setOverlay({ kind: "follows", list: kind })}
              posts={list.posts} onExpired={onLeave}
            >
              {grid}{more}
            </Profile>
          )}
          {route.name === "place" && (
            <main className="wide">
              <header className="place-head">
                <span><Icon name="pin" size={34} /></span>
                <h1>{route.value}</h1>
              </header>
              {list.posts?.length === 0 && <div className="nothing"><p>Chưa có ảnh nào chụp ở đây.</p></div>}
              {grid}{more}
            </main>
          )}
        </div>
      </div>
      <nav className="tabs narrow-only" aria-label="Chính">
        {links}
        <button type="button" className="cta tab-add press" aria-label="Đăng ảnh" onClick={upload}><Icon name="plus" size={24} /></button>
        {nav("Trang của tôi", <Avatar name={me} src={user.avatar} size={32} />, isMe, () => go(profilePath(me)))}
      </nav>
      {toast && <p key={toast.key} role="status" className="toast">{toast.text}</p>}

      {overlay?.kind === "upload" && (
        <Upload page={page} onClose={close} onExpired={onLeave} onDone={(post) => {
          photos.add(post);
          loadPeople();
          if (!isMe) go("/");
          else scrollTo(0, 0);
        }} />
      )}
      {overlay?.kind === "view" && list.posts?.some((p) => p.id === overlay.id) && (
        <Viewer posts={list.posts} id={overlay.id} thumbs={thumbs} onMove={(id) => setOverlay({ kind: "view", id })} onClose={close} onLike={like} onAct={act} />
      )}
      {overlay?.kind === "comments" && (
        <Comments page={page} post={overlay.post} onClose={close} onExpired={onLeave} onCount={(step) => photos.change((p) => p.id === overlay.post.id, (p) => ({ comment_count: p.comment_count + step }))} />
      )}
      {overlay?.kind === "edit" && (
        <EditPost page={page} post={overlay.post} onClose={close} onExpired={onLeave} onDone={(post) => {
          photos.change((p) => p.id === post.id, () => ({ caption: post.caption, location: post.location }));
          if (post.location !== overlay.post.location) photos.forget((key) => key.startsWith("place="));
        }} />
      )}
      {overlay?.kind === "delete" && (
        <ConfirmDelete post={overlay.post} onClose={close} onExpired={onLeave} onDone={() => {
          photos.remove(overlay.post.id);
          loadPeople();
        }} />
      )}
      {overlay?.kind === "password" && <ChangePassword page={page} onClose={close} onDone={() => say("Đã đổi mật khẩu.")} />}
      {overlay?.kind === "follows" && (
        <FollowList page={page} username={route.value} kind={overlay.list} me={me} people={people ?? {}} onFollow={follow} onClose={close} />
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
      <h2>Chưa có ảnh nào</h2>
      <p>Đăng tấm đầu tiên để mọi người cùng xem.</p>
      <button type="button" className="cta press" onClick={onUpload}><Icon name="plus" size={18} />Đăng ảnh</button>
    </div>
  );
}
