import { redirect } from "next/navigation";
import { isCodModeEnabled } from "@lobbystack/shared";
import { LiveOverviewSurface } from "@/components/live-overview-surface";

export default function HomePage() {
  if (isCodModeEnabled(process.env)) {
    redirect("/orders");
  }
  return <LiveOverviewSurface />;
}
