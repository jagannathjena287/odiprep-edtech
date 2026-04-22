const { GoogleGenerativeAI } = require('@google/generative-ai');

async function test() {
    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
        const model = genAI.getGenerativeModel({ model: "gemini-pro" });
        const result = await model.generateContent("say hello");
        console.log(result.response.text());
    } catch(e) {
        console.error("error:", e);
    }
}
test();
