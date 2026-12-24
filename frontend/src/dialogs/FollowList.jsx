import { useEffect, useState } from "react";
import SheetDialog from "../components/SheetDialog.jsx";
import { Person } from "../components/ui.jsx";
import { api } from "../lib/api.js";
import { go } from "../lib/router.jsx";

/** Danh sách người theo dõi, hoặc người đang được theo dõi. */
export default function FollowList({ page, username, kind, me, people, onFollow, onClose }) {
  const [names, setNames] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api(`users/${username}/${kind}`).then((data) => setNames(data.users.map((u) => u.username)), (e) => setError(e.message));
  }, [username, kind]);
  const list = (names ?? []).map((name) => people[name]).filter(Boolean);
  return (
    <SheetDialog page={page} title={kind === "followers" ? "Người theo dõi" : "Đang theo dõi"} onClose={onClose}>
      {(close) => (
        <div className="stack">
          {error && <p role="alert" className="alert">{error}</p>}
          <ul className="people">
            {list.map((person) => (
              <Person key={person.username} person={person} me={me} onFollow={onFollow} onVisit={(to) => close().then(() => go(to))} />
            ))}
          </ul>
          {names?.length === 0 && <p className="quiet">Chưa có ai.</p>}
        </div>
      )}
    </SheetDialog>
  );
}
