/**
 * The R-Rituel monogram, inlined so it takes the page ink.
 *
 * The source file has a baked-in white rectangle; a logo that paints its own
 * background cannot sit on the surface colour, so it is dropped here and the
 * stroke is `currentColor`.
 */
export function Monogram({
  className,
  title,
}: {
  className?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 170 204"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <path
        d="M117.897 3.55461C112.634 39.8493 102.501 93.865 91.0009 143.865C95.9202 121.865 100.785 98.865 106.419 74.2948M106.44 74.182C111.207 47.8909 115.03 23.3236 117.897 3.55461C139.871 2.49769 154.576 16.8078 152.684 39.9253M106.419 74.2948C106.039 74.2732 105.659 74.2558 105.278 74.2425C135.243 72.8012 150.793 63.0429 152.684 39.9253M152.684 39.9253C150.817 62.7423 135.645 72.5452 106.44 74.182M105.278 74.2425C129.346 75.0872 162.658 115.957 166.501 195.865C162.718 117.221 130.064 75.6383 106.419 74.2948M105.278 74.2425C105.668 74.2237 106.055 74.2036 106.44 74.182M106.44 74.182C106.433 74.2196 106.426 74.2572 106.419 74.2948"
        stroke="currentColor"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M114.138 26.5614C106.033 63.1001 97.3263 115.883 86.0009 169.865C91.2657 144.134 95.3944 121.241 99.4204 98.1608M99.442 98.046C104.469 71.2779 109.723 46.4632 114.138 26.5614C95.1016 18.6371 73.4524 26.5511 67.0009 49.365M99.4204 98.1608C99.7636 98.2596 99.101 97.6427 99.442 97.7496C78.5009 83.062 60.5495 72.1788 67.0009 49.365M67.0009 49.365C60.6334 71.8822 80.988 87.3835 99.442 98.046M99.442 97.7496C82.2156 86.365 34.9696 124.006 3.50092 199.6C36.069 121.365 77.5009 91.8558 99.4204 98.1608M99.442 97.7496C99.1044 97.6091 99.7742 98.1877 99.442 98.046M99.442 98.046C99.4348 98.0843 99.4276 98.1225 99.4204 98.1608"
        stroke="currentColor"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
