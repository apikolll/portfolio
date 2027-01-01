/** The letter A between code brackets. Decorative: name it on the element around it. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="14 124 484 264" aria-hidden="true" focusable="false">
      <path fill="#f6e4c8" d="M256 124 368 388H318L256 241.8 194 388H144Z" />
      <path
        fill="#ccf594"
        d="M14 256 126 124V192L71.7 256 126 320V388ZM498 256 386 388V320L440.3 256 386 192V124Z"
      />
    </svg>
  );
}
