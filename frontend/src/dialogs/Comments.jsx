import { useCallback, useEffect, useRef, useState } from "react";
import SheetDialog from "../components/SheetDialog.jsx";
import { Avatar } from "../components/ui.jsx";
import { api } from "../lib/api.js";
import { go, Link, profilePath } from "../lib/router.jsx";
import { timeLabel } from "../lib/time.js";

export default function Comments({ page, post, onClose, onCount, onExpired }) {
  const [comments, setComments] = useState(null);
  const [next, setNext] = useState(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(null); // bình luận đang hỏi "xóa hẳn?"
  const [error, setError] = useState("");
  const input = useRef(null);

  const fail = useCallback((e) => {
    if (e.status === 401) onExpired(e.message);
    else setError(e.message);
  }, [onExpired]);

  const load = useCallback((query = "") => {
    setError("");
    return api(`posts/${post.id}/comments?${query}`).then((data) => {
      setComments((old) => {
        const have = new Set(query ? old.map((c) => c.id) : []);
        return [...(query ? old : []), ...data.comments.filter((c) => !have.has(c.id))];
      });
      setNext(data.next);
    }, fail);
  }, [post.id, fail]);
  useEffect(() => {
    load();
  }, [load]);

  async function send(e) {
    e.preventDefault();
    if (busy || !text.trim()) return;
    setBusy(true);
    setError("");
    try {
      const made = await api(`posts/${post.id}/comments`, { method: "POST", json: { text } });
      setComments((old) => [made, ...(old ?? [])]);
      setText("");
      onCount(1);
    } catch (e) {
      fail(e);
    }
    setBusy(false);
    input.current?.focus();
  }

  async function remove(comment) {
    setAsking(null);
    try {
      await api(`comments/${comment.id}`, { method: "DELETE" });
    } catch (e) {
      if (e.status !== 404) return fail(e);
    }
    setComments((old) => old.filter((c) => c.id !== comment.id));
    onCount(-1);
  }

  return (
    <SheetDialog page={page} title="Bình luận" className="with-photo comments" onClose={onClose}>
      {(close) => {
        const visit = (name) => () => close().then(() => go(profilePath(name)));
        return (
          <>
            <div className="picker wide-only">
              <img className="backdrop" src={post.image_url} alt="" />
              <img className="preview" src={post.image_url} alt={post.caption || `Ảnh của ${post.author}`} />
            </div>
            <div className="panel-side">
              <ul className="comment-list">
                {comments?.map((comment) => (
                  <li key={comment.id}>
                    <Avatar name={comment.author} src={comment.author_avatar} size={36} />
                    <div>
                      <p><Link to={profilePath(comment.author)} onClick={visit(comment.author)}>{comment.author}</Link> {comment.text}</p>
                      <small>
                        <time dateTime={comment.created_at}>{timeLabel(comment.created_at)}</time>
                        {comment.can_delete && (asking === comment.id
                          ? <button type="button" className="bad" onClick={() => remove(comment)}>Bấm lần nữa để xóa</button>
                          : <button type="button" aria-label={`Xóa bình luận của ${comment.author}`} onClick={() => setAsking(comment.id)}>Xóa</button>)}
                      </small>
                    </div>
                  </li>
                ))}
                {comments?.length === 0 && <li className="quiet">Chưa có bình luận nào. Bạn viết câu đầu tiên nhé.</li>}
                {!comments && !error && <li className="quiet">Đang tải…</li>}
                {next && <li><button type="button" className="soft small press" onClick={() => load(next)}>Xem bình luận cũ hơn</button></li>}
              </ul>
              <div className="comment-foot">
                {error && <p role="alert" className="alert">{error}</p>}
                <form className="comment-form" onSubmit={send}>
                  <input ref={input} aria-label="Viết bình luận" placeholder="Viết bình luận" value={text} maxLength={300} autoComplete="off" enterKeyHint="send" onChange={(e) => setText(e.target.value)} />
                  <button className="press" disabled={busy || !text.trim()}>Gửi</button>
                </form>
              </div>
            </div>
          </>
        );
      }}
    </SheetDialog>
  );
}
