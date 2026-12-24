import { useCallback, useEffect, useRef, useState } from "react";
import { Link, placePath, profilePath } from "../lib/router.jsx";
import { timeLabel } from "../lib/time.js";
import { Avatar, Icon, LikeButton, Menu } from "./ui.jsx";

/** Báo cho khung xem ảnh biết ảnh này đang nằm ở đâu trên trang, để bay lên từ đúng chỗ. */
function useThumb(id, thumbs) {
  return useCallback((element) => {
    thumbs.current.set(id, element);
    return () => thumbs.current.delete(id);
  }, [id, thumbs]);
}

export const ownerItems = (post, onAct) => [
  { label: "Sửa bài đăng", onSelect: () => onAct("edit", post) },
  { label: "Xóa ảnh", danger: true, onSelect: () => onAct("delete", post) },
];

export function Post({ post, eager, thumbs, onLike, onAct }) {
  const [ready, setReady] = useState(false);
  const [burst, setBurst] = useState(0);
  const waiting = useRef(0);
  const keep = useThumb(post.id, thumbs);

  // Chạm một lần: xem lớn. Chạm hai lần: thả tim.
  function tap(e) {
    if (e.detail === 0) return onAct("view", post); // mở bằng bàn phím
    if (waiting.current) {
      clearTimeout(waiting.current);
      waiting.current = 0;
      setBurst((n) => n + 1);
      if (!post.liked) onLike(post);
      return;
    }
    waiting.current = setTimeout(() => {
      waiting.current = 0;
      onAct("view", post);
    }, 260);
  }
  useEffect(() => () => clearTimeout(waiting.current), []);

  const loading = eager ? "eager" : "lazy";
  const profile = profilePath(post.author);
  return (
    <article className="post">
      <header className="post-head">
        <Link to={profile} tabIndex={-1} aria-hidden="true"><Avatar name={post.author} src={post.author_avatar} size={40} /></Link>
        <div className="post-who">
          <p><Link to={profile}>{post.author}</Link><time dateTime={post.created_at}>{timeLabel(post.created_at)}</time></p>
          {post.location && <Link to={placePath(post.location)} className="post-place">{post.location}</Link>}
        </div>
        {post.mine && <Menu label="Tùy chọn cho ảnh này" className="dots" trigger={<Icon name="more" size={22} />} items={ownerItems(post, onAct)} />}
      </header>
      {/* Ảnh dọc dài hơn 3:4 được cắt bớt ở đây, bấm vào sẽ thấy đủ */}
      <button type="button" className={`media${ready ? " ready" : ""}`} ref={keep} style={{ aspectRatio: Math.max(3 / 4, post.width / post.height) }} aria-label={`Xem lớn ảnh của ${post.author}`} onClick={tap}>
        {/* Bản mờ phía sau: ảnh tỏa màu của chính nó xuống nền */}
        <img className="glow" src={post.image_url} alt="" loading={loading} />
        <img className="photo" src={post.image_url} alt={post.caption || `Ảnh của ${post.author}`} loading={loading} onLoad={() => setReady(true)} />
        {burst > 0 && <span key={burst} className="burst"><Icon name="heart" size={110} /></span>}
      </button>
      <div className="actions">
        <LikeButton post={post} onToggle={onLike} />
        <CommentButton post={post} onAct={onAct} />
      </div>
      {post.caption && <p className="caption"><Link to={profile}>{post.author}</Link> {post.caption}</p>}
      {post.comment_count > 0 && (
        <button type="button" className="see-comments" onClick={() => onAct("comments", post)}>
          {post.comment_count === 1 ? "Xem 1 bình luận" : `Xem cả ${post.comment_count} bình luận`}
        </button>
      )}
    </article>
  );
}

export const CommentButton = ({ post, onAct }) => (
  <button type="button" className="like press" aria-label={`Bình luận, ${post.comment_count} bình luận`} onClick={() => onAct("comments", post)}>
    <Icon name="comment" size={25} /><span>{post.comment_count}</span>
  </button>
);

export function Tile({ post, thumbs, onAct }) {
  const keep = useThumb(post.id, thumbs);
  return (
    <li>
      <button type="button" className="tile-photo" ref={keep} aria-label={`Xem lớn: ${post.caption || `ảnh của ${post.author}`}`} onClick={() => onAct("view", post)}>
        <img src={post.image_url} alt="" loading="lazy" />
        <span className="tile-counts" aria-hidden="true"><Icon name="heart" />{post.like_count}<Icon name="comment" />{post.comment_count}</span>
      </button>
    </li>
  );
}
