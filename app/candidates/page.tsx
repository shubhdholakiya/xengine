import { getCandidates, getInsights } from "../../lib/repository";
import { CandidatesClient } from "../../components/candidates/candidates-client";

export const dynamic = "force-dynamic";

export default async function CandidatesPage() {
  const [candidates, insights] = await Promise.all([getCandidates(), getInsights()]);
  return <CandidatesClient initialCandidates={candidates} insights={insights} />;
}
