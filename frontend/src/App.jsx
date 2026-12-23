import { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";
import { Login, Register } from "./Door.jsx";
import Feed from "./Feed.jsx";

export default function App() {
  const [user, setUser] = useState(undefined); // undefined: chưa biết, null: chưa đăng nhập
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [path, setPath] = useState(location.pathname);

  const load = useCallback(() => {
    setError("");
    api("me").then((data) => setUser(data.user), (e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  useEffect(() => {
    const onBack = () => setPath(location.pathname);
    addEventListener("popstate", onBack);
    return () => removeEventListener("popstate", onBack);
  }, []);

  const go = useCallback((to) => {
    history.pushState(null, "", to);
    setPath(to);
    scrollTo(0, 0);
  }, []);

  const enter = useCallback((next) => {
    setNotice("");
    setUser(next);
    go("/");
  }, [go]);

  const leave = useCallback((why = "") => {
    setNotice(why);
    setUser(null);
    go("/");
  }, [go]);

  if (error) {
    return (
      <main className="full-message">
        <p role="alert">{error}</p>
        <button type="button" className="cta press" onClick={load}>Thử lại</button>
      </main>
    );
  }
  if (user === undefined) return null;
  if (user) return <Feed user={user} onLeave={leave} />;
  if (path === "/dang-ky") return <Register onEnter={enter} go={go} />;
  return <Login onEnter={enter} go={go} notice={notice} />;
}
