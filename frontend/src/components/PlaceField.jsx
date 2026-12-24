import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api.js";
import { suggest } from "../lib/places.js";
import { Icon } from "./ui.jsx";

/** Ô chọn địa điểm: gõ để lọc gợi ý, hoặc giữ nguyên chữ tự gõ. */
export default function PlaceField({ value, onChange }) {
  const [used, setUsed] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const input = useRef(null);
  useEffect(() => {
    api("places").then((data) => setUsed(data.places), () => {}); // không tải được thì vẫn còn gợi ý có sẵn
  }, []);

  const options = open ? suggest(value, used).filter((place) => place !== value) : [];
  const choose = (place) => {
    onChange(place);
    setOpen(false);
    setActive(-1);
  };

  function onKeyDown(e) {
    if (!options.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((active + step + options.length) % options.length);
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      choose(options[active]);
    } else if (e.key === "Escape") {
      e.preventDefault(); // chỉ đóng danh sách, không đóng cả hộp thoại
      setOpen(false);
    }
  }

  return (
    <div className="field place">
      <label htmlFor="location">Địa điểm</label>
      <div className="field-box">
        <Icon name="pin" size={21} className="place-pin" />
        <input
          ref={input} id="location" value={value} maxLength={100} placeholder="Thêm địa điểm" autoComplete="off"
          role="combobox" aria-expanded={options.length > 0} aria-controls="place-list" aria-autocomplete="list"
          aria-activedescendant={active >= 0 && options[active] ? `place-${active}` : undefined}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onBlur={() => setOpen(false)} onKeyDown={onKeyDown}
        />
        {value && (
          <button type="button" className="clear" aria-label="Bỏ địa điểm" onClick={() => {
            onChange("");
            input.current.focus();
          }}><Icon name="close" size={16} /></button>
        )}
        <ul id="place-list" role="listbox" aria-label="Gợi ý địa điểm" hidden={!options.length}>
          {options.map((place, i) => (
            // pointerdown chạy trước khi ô nhập mất tiêu điểm và danh sách đóng lại
            <li key={place} id={`place-${i}`} role="option" aria-selected={i === active} onPointerDown={(e) => e.preventDefault()} onClick={() => choose(place)}>
              <Icon name="pin" size={18} />{place}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
