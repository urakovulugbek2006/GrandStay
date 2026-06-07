import GuestNav from "@/components/guest/GuestNav";

export default function GuestLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-navy-900">
      <GuestNav />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-navy-700/60 bg-navy-900">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-8 text-sm text-slate-500 sm:flex-row">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded bg-gold-500 text-xs font-bold text-navy-900">
              G
            </span>
            <span className="font-serif text-slate-300">
              Grand<span className="text-gold-500">Stay</span>
            </span>
          </div>
          <p>A boutique stay, thoughtfully managed.</p>
          <p className="text-slate-600">
            © {new Date().getFullYear()} GrandStay Hotels
          </p>
        </div>
      </footer>
    </div>
  );
}
