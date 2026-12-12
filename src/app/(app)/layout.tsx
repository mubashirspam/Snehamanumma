import { AppShell } from "@/components/shell/app-shell";
import { SessionProvider } from "@/components/shell/session";
import { loadAppData } from "@/lib/server/app-data";

export default function AppLayout({ children }: LayoutProps<"/">) {
  // Not awaited: the shell renders at once and the family streams in behind <Suspense>.
  const data = loadAppData();
  return (
    <SessionProvider data={data}>
      <AppShell>{children}</AppShell>
    </SessionProvider>
  );
}
