interface TrackAngleProps {
  readonly value: string;
  /** What happens without one. */
  readonly placeholder: string;
  readonly onChange: (value: string) => void;
}

/** A place on the outer track of the wheel, for whoever doesn't drag there. */
export function TrackAngle({ value, placeholder, onChange }: TrackAngleProps) {
  return (
    <label>
      Track angle in degrees clockwise from the start
      <input
        type="number"
        min={0}
        max={359.99}
        step={0.01}
        value={value}
        placeholder={placeholder}
        onChange={({ target }) => onChange(target.value)}
      />
    </label>
  );
}
