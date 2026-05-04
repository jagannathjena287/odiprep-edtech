import { DAILY_QUIZ_SOURCES, runDailyQuizSync } from "../../src/lib/dailyQuizGenerator";

const handler = async (req: Request) => {
  const { searchParams } = new URL(req.url);
  const subject = searchParams.get("subject");

  if (subject && !DAILY_QUIZ_SOURCES[subject]) {
    console.error(`Unknown daily quiz subject: ${subject}`);
    return;
  }

  const results = await runDailyQuizSync(subject);
  console.log("Daily quiz background sync complete:", JSON.stringify(results));
};

export default handler;
