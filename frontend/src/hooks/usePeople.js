import { useCallback, useState } from "react";
import { api } from "../lib/api.js";

/** Mọi người trong nhóm, tra theo tên. null: chưa tải xong. */
export function usePeople(me, onError) {
  const [people, setPeople] = useState(null);
  const merge = useCallback((list) => setPeople((old) => ({ ...old, ...Object.fromEntries(list.map((p) => [p.username, p])) })), []);
  const load = useCallback(() => api("users").then((data) => merge(data.users), onError), [merge, onError]);

  const follow = useCallback(async (person) => {
    const followed = !person.followed;
    const apply = (value, step) => setPeople((old) => {
      const them = old[person.username];
      const self = old[me];
      return {
        ...old,
        [person.username]: { ...them, followed: value, follower_count: them.follower_count + step },
        ...(self && { [me]: { ...self, following_count: self.following_count + step } }),
      };
    });
    const step = followed ? 1 : -1;
    apply(followed, step);
    try {
      merge([await api(`users/${person.username}/follow`, { method: followed ? "PUT" : "DELETE" })]);
    } catch (e) {
      apply(!followed, -step);
      onError(e);
    }
  }, [me, merge, onError]);

  return { people, load, merge, follow };
}
