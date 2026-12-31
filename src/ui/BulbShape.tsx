/** A lightbulb, in a square of 16 units with its middle at 0, 0. */
export function BulbShape() {
  return (
    <path
      d="M-2 3.5h4c0-1.4.7-2 1.4-2.9a4.4 4.4 0 1 0-6.8 0C-2.7 1.5-2 2.1-2 3.5zM-1.8 5.6h3.6M-1 7.4h2"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}
