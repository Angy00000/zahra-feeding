export function InfoPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="container-page max-w-3xl pt-14">
      <h1 className="font-serif text-4xl sm:text-5xl">{title}</h1>
      <div className="mt-8 space-y-5 leading-relaxed text-ink/85 [&_h2]:mt-10 [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:text-ink [&_table]:w-full [&_td]:border-b [&_td]:border-line [&_td]:py-2 [&_th]:border-b [&_th]:border-ink [&_th]:py-2 [&_th]:text-left">
        {children}
      </div>
    </div>
  );
}
