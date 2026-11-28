export default function AmountInput({ label, unit, value, onChange, onMax }) {
  return (
    <>
      <label>{label}</label>
      <div className="input-box">
        <input
          type="number"
          min="0"
          placeholder="0.00"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        {onMax && (
          <button className="btn-max" onClick={onMax}>
            MAX
          </button>
        )}
        <span className="tag">{unit}</span>
      </div>
    </>
  );
}
