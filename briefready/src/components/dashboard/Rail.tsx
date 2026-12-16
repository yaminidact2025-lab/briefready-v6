const ITEMS = [
  { href: "#overview", label: "Overview", d: "M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z" },
  { href: "#evidence", label: "Source evidence", d: "M4 4h16v4H4zM4 10h16v4H4zM4 16h10v4H4z" },
  { href: "#replies", label: "Client replies", d: "M4 4h16v12H8l-4 4z" },
  { href: "#sow", label: "Statement of work", d: "M6 3h9l4 4v14H6zM9 12h7M9 16h7" },
  { href: "#export", label: "Export", d: "M12 3v12m0 0l-4-4m4 4l4-4M4 21h16" },
];

export function Rail() {
  return (
    <nav aria-label="Sections" className="fixed left-3 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-3 rounded-2xl bg-gradient-to-b from-[#4c1d95] to-[#2e1065] p-2.5 shadow-xl 2xl:flex">
      {ITEMS.map((i) => (
        <a key={i.href} href={i.href} aria-label={i.label} title={i.label}
          className="grid h-10 w-10 place-items-center rounded-xl text-white/70 hover:bg-white/10 hover:text-white">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d={i.d} />
          </svg>
        </a>
      ))}
    </nav>
  );
}
