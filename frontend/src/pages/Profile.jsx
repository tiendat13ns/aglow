import { useEffect, useRef, useState } from "react";
import { Avatar, FollowButton, Icon, Menu } from "../components/ui.jsx";
import { api } from "../lib/api.js";
import { checkPhoto } from "../lib/photo.js";
import { go } from "../lib/router.jsx";

const month = new Intl.DateTimeFormat("vi", { month: "long", year: "numeric" });

export default function Profile({ username, me, people, merge, posts, onFollow, onAvatar, onLogout, onUpload, onPassword, onList, onExpired, say, children }) {
  const [missing, setMissing] = useState(false);
  const input = useRef(null);
  const person = people?.[username];
  const mine = username === me;

  useEffect(() => {
    let current = true;
    api(`users/${encodeURIComponent(username)}`).then((data) => current && merge([data]), (e) => {
      if (!current) return;
      if (e.status === 401) onExpired(e.message);
      else if (e.status === 404) setMissing(true);
      else say(e.message);
    });
    return () => {
      current = false;
    };
  }, [username, merge, onExpired, say]);

  if (missing) {
    return (
      <main className="wide">
        <div className="nothing">
          <h1>Không có người này</h1>
          <p>Có thể tên bị gõ sai, hoặc tài khoản đã bị khóa.</p>
          <button type="button" className="cta press" onClick={() => go("/moi-nguoi")}>Xem mọi người</button>
        </div>
      </main>
    );
  }
  if (!person) return <main className="wide" />;

  const picture = <Avatar name={username} src={person.avatar} size={132} />;
  return (
    <main className="wide">
      <header className="profile">
        {mine ? (
          <>
            <Menu
              label="Đổi ảnh đại diện"
              className="avatar-button"
              trigger={<>{picture}<i><Icon name="camera" size={20} /></i></>}
              items={[
                { label: "Chọn ảnh mới", onSelect: () => input.current.click() },
                ...(person.avatar ? [{ label: "Gỡ ảnh đại diện", danger: true, onSelect: () => onAvatar(null) }] : []),
              ]}
            />
            <input ref={input} type="file" accept="image/jpeg,image/png" hidden onChange={(e) => {
              const file = e.target.files[0];
              e.target.value = "";
              if (!file) return;
              const wrong = checkPhoto(file);
              if (wrong) say(wrong);
              else onAvatar(file);
            }} />
          </>
        ) : picture}
        <div className="profile-text">
          <div className="profile-name">
            <h1>{username}</h1>
            {mine ? (
              <Menu label="Cài đặt tài khoản" className="dots" trigger={<Icon name="settings" size={24} />} items={[
                { label: "Đổi mật khẩu", onSelect: onPassword },
                { label: "Đăng xuất", onSelect: onLogout },
              ]} />
            ) : <FollowButton person={person} onFollow={onFollow} />}
          </div>
          <p className="stats">
            <span><b>{person.post_count}</b> ảnh</span>
            <button type="button" onClick={() => onList("followers")}><b>{person.follower_count}</b> người theo dõi</button>
            <button type="button" onClick={() => onList("following")}><b>{person.following_count}</b> đang theo dõi</button>
          </p>
          <p className="joined">{person.follows_me && !mine ? "Đang theo dõi bạn. " : ""}Tham gia {month.format(new Date(person.date_joined))}</p>
        </div>
      </header>
      {posts?.length === 0 && (
        <div className="nothing">
          <h2>Chưa có ảnh nào</h2>
          {mine ? <button type="button" className="cta press" onClick={onUpload}><Icon name="plus" size={18} />Đăng ảnh đầu tiên</button> : <p>{username} chưa đăng ảnh.</p>}
        </div>
      )}
      {children}
    </main>
  );
}
