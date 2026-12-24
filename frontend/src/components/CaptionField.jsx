const MAX_CAPTION = 200;

export default function CaptionField({ value, onChange, rows = 3 }) {
  return (
    <div className="field">
      <label htmlFor="caption">Chú thích</label>
      <textarea id="caption" rows={rows} maxLength={MAX_CAPTION} value={value} onChange={(e) => onChange(e.target.value)} />
      <p className="hint">{value.length}/{MAX_CAPTION} ký tự</p>
    </div>
  );
}
