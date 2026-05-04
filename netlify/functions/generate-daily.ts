import { runDailyQuizSync } from "../../src/lib/dailyQuizGenerator";

const handler = async () => {
  const subject = process.env.DAILY_QUIZ_SUBJECT || null;
  const results = await runDailyQuizSync(subject);

  console.log("Daily quiz scheduled sync complete:", JSON.stringify(results));
};

export default handler;
