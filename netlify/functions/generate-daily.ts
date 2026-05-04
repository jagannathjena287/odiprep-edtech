const handler = async () => {
  const siteUrl = process.env.URL || process.env.DEPLOY_PRIME_URL;
  if (!siteUrl) throw new Error("Netlify site URL is not available");

  const subject = process.env.DAILY_QUIZ_SUBJECT;
  const url = new URL("/.netlify/functions/generate-daily-background", siteUrl);
  if (subject) url.searchParams.set("subject", subject);

  const res = await fetch(url);
  if (!res.ok && res.status !== 202) {
    throw new Error(`Failed to queue daily quiz background job: ${res.status}`);
  }

  console.log("Daily quiz background sync queued");
};

export default handler;
