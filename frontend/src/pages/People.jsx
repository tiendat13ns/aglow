import { useState } from "react";
import { Person } from "../components/ui.jsx";
import { plain } from "../lib/places.js";

export default function People({ people, me, onFollow }) {
  const [text, setText] = useState("");
  const list = Object.values(people ?? {}).filter((p) => plain(p.username).includes(plain(text)));
  return (
    <main className="feed people-page">
      <h1>Mọi người</h1>
      <input className="search" type="search" aria-label="Tìm theo tên" placeholder="Tìm theo tên" value={text} onChange={(e) => setText(e.target.value)} />
      <ul className="people card">{list.map((person) => <Person key={person.username} person={person} me={me} onFollow={onFollow} />)}</ul>
      {people && !list.length && <p className="quiet">Không có ai tên như vậy.</p>}
    </main>
  );
}
