import { useEffect, useRef } from "react";
import { Icon } from "./ui.jsx";

/** Cuối danh sách ảnh: tự tải tiếp khi cuộn gần tới, báo lỗi, hoặc báo đã hết. */
export default function ListEnd({ list: { posts, next, loading, error }, onLoad }) {
  const mark = useRef(null);
  const load = useRef(onLoad);
  useEffect(() => {
    load.current = onLoad;
  });
  useEffect(() => {
    if (!next || error || loading) return;
    const watcher = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watcher.disconnect();
      load.current(next);
    }, { rootMargin: "1200px" });
    watcher.observe(mark.current);
    return () => watcher.disconnect();
  }, [next, error, loading]);
  return (
    <div className="list-end" ref={mark}>
      {loading && <div className="ghost" role="status" aria-label="Đang tải ảnh"><i /><b /></div>}
      {error && (
        <div className="trouble">
          <p role="alert" className="alert">{error}</p>
          <button type="button" className="soft press" onClick={() => onLoad(posts ? next : undefined)}>Thử lại</button>
        </div>
      )}
      {posts?.length > 0 && !next && !loading && !error && (
        <div className="caught-up"><i><Icon name="check" size={34} /></i><p>Bạn đã xem hết ảnh</p></div>
      )}
    </div>
  );
}
