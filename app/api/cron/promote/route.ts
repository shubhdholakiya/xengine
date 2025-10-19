import { NextResponse } from "next/server";
import { getCandidates, getPosts, upsertCandidate, upsertPost } from "../../../../lib/repository";
import { canAutopost, computeNextScheduleTime, pickNextCandidate } from "../../../../lib/scheduler";
import { isFeatureEnabled } from "../../../../lib/featureFlags";
import { enforceCharacterLimit } from "../../../../lib/scoring";
import { postSingleTweet, postThread } from "../../../../lib/xClient";
import { loadSettings } from "../../../../lib/settings";

function splitThread(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => enforceCharacterLimit(part, "single"));
}

export async function POST() {
  const settings = await loadSettings();
  const candidates = await getCandidates();
  const posts = await getPosts();
  const candidate = pickNextCandidate(candidates);

  if (!candidate) {
    return NextResponse.json({ message: "No approved candidates in queue" });
  }

  const scheduledTime = await computeNextScheduleTime();
  const autopostEnabled = isFeatureEnabled("autoposting") && settings.autopostingEnabled;

  if (!autopostEnabled || !(await canAutopost(posts, scheduledTime))) {
    await upsertCandidate({
      id: candidate.id,
      status: "scheduled",
      scheduledTime: scheduledTime.toISOString()
    });

    return NextResponse.json({
      message: "Candidate scheduled manually",
      candidateId: candidate.id,
      scheduledTime
    });
  }

  try {
    let postedUrl = "";
    if (candidate.format === "thread") {
      const parts = splitThread(candidate.draft);
      const finalTweetId = await postThread(parts);
      postedUrl = `https://x.com/i/web/status/${finalTweetId}`;
    } else if (candidate.format === "single") {
      const { data } = await postSingleTweet(candidate.draft);
      postedUrl = `https://x.com/i/web/status/${data.id}`;
    } else {
      // reply-first flow requires manual context for the parent tweet; mark scheduled.
      await upsertCandidate({
        id: candidate.id,
        status: "scheduled",
        scheduledTime: scheduledTime.toISOString()
      });

      return NextResponse.json({
        message: "Reply-first variants require manual posting; marked as scheduled",
        candidateId: candidate.id
      });
    }

    const post = await upsertPost({
      candidateId: candidate.id,
      postedAt: new Date().toISOString(),
      url: postedUrl
    });

    await upsertCandidate({
      id: candidate.id,
      status: "posted",
      postedUrl: postedUrl,
      scheduledTime: undefined
    });

    return NextResponse.json({
      message: "Candidate auto-posted",
      candidateId: candidate.id,
      postedUrl,
      post
    });
  } catch (error) {
    await upsertCandidate({
      id: candidate.id,
      status: "error",
      scheduledTime: scheduledTime.toISOString()
    });

    return NextResponse.json(
      { error: (error as Error).message ?? "Auto-posting failed" },
      { status: 500 }
    );
  }
}
