import { useCallback, useEffect, useState } from "react";
import { api } from "./lib/api.js";
import { go, usePath } from "./lib/router.jsx";
import { Login, Register } from "./pages/Door.jsx";
import Home from "./pages/Home.jsx";

export default function App() {
  const [user, setUser] = useState(undefined); // undefined: chưa biết, null: chưa đăng nhập
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const path = usePath();

  const load = useCallback(() => {
    setError("");
    api("me").then((data) => setUser(data.user), (e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const enter = useCallback((next) => {
    setNotice("");
    setUser(next);
    // Mở link ảnh hay trang cá nhân mà chưa đăng nhập: vào xong thì ở lại đúng trang đó
    if (location.pathname === "/dang-ky") go("/");
  }, []);

  const leave = useCallback((why = "") => {
    setNotice(why);
    setUser(null);
    if (!why) go("/");
  }, []);

  if (error) {
    return (
      <main className="full-message">
        <p role="alert">{error}</p>
        <button type="button" className="cta press" onClick={load}>Thử lại</button>
      </main>
    );
  }
  if (user === undefined) return null;
  if (user) return <Home key={user.username} user={user} path={path} onUser={setUser} onLeave={leave} />;
  if (path === "/dang-ky") return <Register onEnter={enter} />;
  return <Login onEnter={enter} notice={notice} />;
}
