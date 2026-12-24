import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../lib/api.js";

const NEW = { posts: null, next: null, loading: true, error: "" };

/**
 * Các danh sách ảnh đã mở, nhớ theo câu lọc ("" là trang chính, "author=linh" là trang của linh).
 * Quay lại trang cũ thì có ngay, và thả tim ở trang này thì trang kia cũng đổi theo.
 */
export function usePhotos(query, onExpired) {
  const [lists, setLists] = useState({});
  const asked = useRef(new Set());
  const likes = useRef(new Map());

  const load = useCallback(async (key, more) => {
    const put = (change) => setLists((old) => ({ ...old, [key]: { ...(old[key] ?? NEW), ...change(old[key] ?? NEW) } }));
    put(() => ({ loading: true, error: "" }));
    try {
      const data = await api(`posts?${more ?? key}`);
      put((list) => {
        if (!more) return { ...data, loading: false };
        const have = new Set(list.posts.map((p) => p.id));
        return { posts: [...list.posts, ...data.posts.filter((p) => !have.has(p.id))], next: data.next, loading: false };
      });
    } catch (e) {
      if (e.status === 401) return onExpired(e.message);
      put(() => ({ loading: false, error: e.message }));
    }
  }, [onExpired]);

  useEffect(() => {
    if (query === null || asked.current.has(query)) return;
    asked.current.add(query);
    load(query);
  }, [query, load, lists]);

  const change = useCallback((match, edit) => {
    setLists((old) => Object.fromEntries(Object.entries(old).map(([key, list]) => [key, list.posts ? { ...list, posts: list.posts.map((p) => (match(p) ? { ...p, ...edit(p) } : p)) } : list])));
  }, []);

  /** Quên các danh sách không còn đúng, lần sau mở sẽ tải lại. */
  const forget = useCallback((match) => {
    for (const key of [...asked.current]) if (match(key)) asked.current.delete(key);
    setLists((old) => Object.fromEntries(Object.entries(old).filter(([key]) => !match(key))));
  }, []);

  const add = useCallback((post) => {
    const mine = ["", `author=${post.author}`];
    setLists((old) => Object.fromEntries(Object.entries(old).map(([key, list]) => [key, mine.includes(key) && list.posts ? { ...list, posts: [post, ...list.posts] } : list])));
    forget((key) => key.startsWith("place="));
  }, [forget]);

  const remove = useCallback((id) => {
    setLists((old) => Object.fromEntries(Object.entries(old).map(([key, list]) => [key, list.posts ? { ...list, posts: list.posts.filter((p) => p.id !== id) } : list])));
  }, []);

  const toggleLike = useCallback(({ id, liked: before }, onError) => {
    const liked = !before;
    const apply = (value) => change((p) => p.id === id && p.liked !== value, (p) => ({ liked: value, like_count: p.like_count + (value ? 1 : -1) }));
    apply(liked); // hiện ngay, không đợi máy chủ
    // Bấm nhanh nhiều lần: gửi lần lượt, để lần bấm cuối luôn là kết quả cuối
    const sent = (likes.current.get(id) ?? Promise.resolve())
      .then(() => api(`posts/${id}/like`, { method: liked ? "PUT" : "DELETE" }))
      .catch((e) => {
        apply(before);
        onError(e);
      });
    likes.current.set(id, sent);
  }, [change]);

  return { list: lists[query] ?? NEW, load, change, forget, add, remove, toggleLike };
}
