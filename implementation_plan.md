# Odisha EdTech Platform Blueprint: OSSC & OSSSC Preparation

This document outlines the complete product architecture, design, and implementation plan for a free, scalable, AI-powered EdTech platform tailored for competitive exam aspirants in Odisha.

## 1. Product Overview
A bilingual (English & Odia), mobile-first web application designed to help aspirants prepare for OSSC, OSSSC, and similar state exams. The platform solves the lack of dynamic practice materials by combining a static **Previous Year Question (PYQ)** bank with an **AI-powered MCQ Generator** for personalized, topic-specific practice. Focused on low-bandwidth accessibility, it ensures users across rural Odisha have seamless access to high-quality test prep.

---

## 2. Feature Breakdown

### User Features
- **Bilingual Support**: Instant toggle between English and Odia for both the UI and question content.
- **Authentication**: Low-friction signup using Google Auth or Phone/OTP.
- **PYQ Bank**: Categorized repository of previous exams by year, board, and subject.
- **Standard Mock Tests**: Full-length, timed exams mimicking the real CBT (Computer Based Test) environment.
- **AI Question Generator**: Users specify a topic, difficulty, and question count to instantly generate a custom practice set.
- **Performance Dashboard**: Visual tracking of accuracy, topic-wise strengths/weaknesses, and mock test scores.
- **Detailed Reviews**: Post-test breakdown with correct answers and detailed explanations.

### Admin Features
- **Content Management System (CMS)**: Upload and manage PYQs and static tests via CSV/Excel.
- **User Management**: View user growth, block accounts, and handle support.
- **Analytics Dashboard**: Track platform usage, API costs for AI generation, and most-practiced topics.
- **AI Tool Settings**: Configure rate limits (e.g., max generations per user/day) and tweak system prompts.

---

## 3. User Flow

```mermaid
graph TD
    A[Landing Page] --> B{Account?}
    B -->|No| C[Signup via Mobile/Google]
    B -->|Yes| D[Login]
    C --> E[Onboarding: Select Target Exams]
    D --> F[User Dashboard]
    E --> F
    
    F --> G[Previous Year Qs]
    F --> H[Mock Tests]
    F --> I[AI Practice Generator]
    
    I --> J[Select Topic, Diff, Count]
    J --> K[Generate Qs via AI]
    K --> L[Test Interface]
    
    G --> L
    H --> L
    
    L --> M[Submit Test]
    M --> N[Review Solutions & Explanations]
    N --> O[Update Analytics Dashboard]
```

---

## 4. Database Schema

A relational database is recommended given the structured nature of exams, questions, and answers. 

```mermaid
erDiagram
    USERS {
        uuid id PK
        string name
        string email
        string phone
        string preferred_lang
    }
    QUESTIONS {
        int id PK
        string topic
        string diff_level
        string en_question
        string od_question
        json options
        int correct_idx
        string en_explanation
        string od_explanation
    }
    TESTS {
        int id PK
        string title
        int duration_mins
        string test_type
    }
    USER_ATTEMPTS {
        int id PK
        uuid user_id FK
        int test_id FK
        int score
        timestamp start_time
    }
    
    USERS ||--o{ USER_ATTEMPTS : makes
    TESTS ||--o{ USER_ATTEMPTS : has
    TESTS ||--|{ QUESTIONS : contains
```

---

## 5. Tech Stack Recommendation

To meet the requirements of zero-cost usage, low-bandwidth optimization, and rapid development:

- **Frontend**: **Next.js (App Router)** + **Tailwind CSS**. 
  - *Why*: Supports Server-Side Rendering (SSR) for fast initial paints and SEO. Tailwind ensures a minimal CSS payload. PWA (Progressive Web App) can be enabled to allow offline caching.
- **Backend**: Next.js API Routes (Serverless Functions)
  - *Why*: Eliminates the need to maintain a separate backend server. Scalable automatically.
- **Database / Auth**: **Supabase** (PostgreSQL)
  - *Why*: Generous free tier, built-in Auth (OTP & OAuth), robust Postgres backend, and real-time capabilities.
- **AI Integration**: **Gemini 1.5 Flash** or **OpenAI gpt-4o-mini**
  - *Why*: Extremely fast, low cost per token, and excellent at following structured JSON output instructions (including local Indian languages natively).
- **Hosting**: **Vercel**
  - *Why*: Zero configuration for Next.js, globally distributed Edge Network (CDN) for low latency.

---

## 6. AI Question Generator Design

### Prompt Logic
The AI endpoint securely calls the LLM with a strictly typed system prompt and contextual user inputs to prevent prompt injection and guarantee valid JSON:

**System Prompt Example:**
> "You are an expert exam setter for Odisha State Government exams (OSSC, OSSSC). The user will provide a topic, difficulty level, and a number of questions. Generate high-quality multiple-choice questions. Output your response as a valid JSON array. Each object in the array MUST have the following keys: 'question_en' (English question), 'question_od' (Odia translation of the question), 'options_en' (array of exactly 4 strings), 'options_od' (array of exactly 4 strings translating the options), 'answer_index' (integer 0-3), and 'explanation' (brief explanation of why the answer is correct). Maintain the specified difficulty level."

### Generation Flow
1. **User Request**: Selects "Odisha Geography", "Medium", "10 questions".
2. **Rate Limit Check**: Verify the user has not exceeded their daily AI quota.
3. **API Call**: Backend composes prompt and calls LLM.
4. **Validation**: Validate the returned JSON payload securely against a schema (e.g., using Zod).
5. **Session creation**: Save questions temporarily to the DB, return a `test_id` to the client.
6. **Execution**: User takes the test via the standard UI.

---

## 7. UI/UX Layout Features

Designed to be mobile-first and intuitive:
- **Global Constraints**: High contrast ratios; clean, system-level sans-serif fonts (like Inter/Roboto for English, Noto Sans Odia for Odia). Avoid heavy graphics or animations.
- **Testing Interface**: 
  - Top fixed header with a countdown timer and "Submit" button.
  - Large, easily tappable radio buttons for options.
  - Bottom navigation to skip or review previous questions (Question Palette indicating answered/unanswered states in distinct colors).
- **Dashboard**: Simple numeric stat blocks (Total Tests Taken, Avg. Score, AI Quota left) followed by a list of recently active test sessions.

---

## 8. Scalability Considerations

- **Edge Caching**: Cache common PYQ tests at the edge since they are static for all users.
- **Pagination**: Handle large test archives natively to prevent massive DB sweeps and reduce API payload sizes on mobile connections.
- **Cost Control (AI)**: AI generation is the primary variable cost. To mitigate abuse, strict rate limiting (e.g., 20 generated questions per user per day) and caching heavily requested topics (if 50 users request "Odisha History Easy", serve the generated result from DB instead of hitting the LLM again).

---

## 9. Deployment Plan

1. **Phase 1: Foundation (Weeks 1-2)**
   - Setup Next.js, Tailwind, and Supabase.
   - Implement Auth and Database schema.
   - Build core test-taking UI and score evaluation logic.
2. **Phase 2: Content & AI (Weeks 3-4)**
   - Populate PYQ content into the DB.
   - Integrate LLM APIs; implement the AI Practice view.
   - Build dual-language toggle functionality.
3. **Phase 3: Polish (Week 5)**
   - Build the User Dashboard and Analytics view.
   - Thorough mobile responsiveness testing and performance audits (Lighthouse).
   - Launch MVP to a pilot group.

---

## 10. Future Expansion
- **Monetization (If desired later)**: Keep PYQs and basic mock tests 100% free. Introduce a "Premium AI Practice" tier for unlimited generations, or specialized "Crash Courses" for upcoming exams.
- **PWA Capabilities**: Allow downloading specific mock tests for completely offline solving.
- **Exam Expansion**: Add support for OPSC (Odisha Civil Services), OTET (Teachers), and Banking setups using the same core architecture.
- **Social Features**: State-wide leaderboards for specific Mock Tests to drive engagement.

## User Review Required
> [!IMPORTANT]
> The architectural blueprint is complete. Please review the implementation plan. Should we proceed with scaffolding the initial codebase using Next.js, Tailwind CSS, and setting up Supabase, or do you have any modifications you'd like to make to the plan?
