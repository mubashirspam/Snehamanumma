import { BrowserView } from "@/components/shell/browser-only";
import { HomeView } from "@/components/views/home-view";

export default function Page() {
  return (
    <BrowserView>
      <HomeView />
    </BrowserView>
  );
}
