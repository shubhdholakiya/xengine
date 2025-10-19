import { getInsights } from "../../lib/repository";
import { InsightsClient } from "../../components/insights/insights-client";

export const dynamic = "force-dynamic";

export default async function InsightsPage() {
  const insights = await getInsights();
  return <InsightsClient initialInsights={insights} />;
}
