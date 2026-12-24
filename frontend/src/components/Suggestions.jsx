import { useState } from "react";
import { Link } from "../lib/router.jsx";
import { Person } from "./ui.jsx";

/** Cột bên phải trên màn hình rộng: vài người chưa theo dõi. */
export default function Suggestions({ people, me, onFollow }) {
  // Chốt danh sách lúc mở trang, để bấm theo dõi xong người đó không biến mất ngay
  const [names, setNames] = useState(null);
  if (people && !names) {
    const others = Object.values(people).filter((p) => p.username !== me && !p.followed);
    others.sort((a, b) => b.follows_me - a.follows_me || b.post_count - a.post_count);
    setNames(others.slice(0, 5).map((p) => p.username));
  }
  if (!names?.length) return <aside className="rail" />;
  return (
    <aside className="rail">
      <h2>Gợi ý cho bạn</h2>
      <ul className="people">{names.map((name) => people[name] && <Person key={name} person={people[name]} me={me} onFollow={onFollow} />)}</ul>
      <Link to="/moi-nguoi">Xem mọi người</Link>
    </aside>
  );
}
