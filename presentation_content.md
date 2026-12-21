# Presentation: Student Finance & AI Assistant

## Slide 1: Title Slide
**Title:** 🎓 Student Finance & AI Assistant
**Subtitle:** Next-Generation Financial Tracking for Students
**Context:** An AI-powered hackathon project
**Problem:** Students struggle with budgeting, forget about debts, and miss out on free grant money.
**Solution:** An all-in-one platform that automates tracking and actively finds money for you using AI.

## Slide 2: Technical Stack (Built for Speed and Scale)
- **Frontend:** Next.js 14, React, Tailwind CSS, Chart.js for data visualization
- **Backend:** Next.js Serverless API Routes
- **Database:** PostgreSQL (using the `pg` connection pool) for persistent relational data
- **AI & ML Engine:** Groq API (LLaMA-3 8B/70B) for instant LLM inference
- **Vision:** Tesseract.js for client-side Optical Character Recognition (OCR) receipt scanning
- **UI Toolkit:** Lucide Icons, Next Themes (Dark Mode support)

## Slide 3: Feature 1 - AI Receipt Scanner
**Subtitle:** No more manual data entry.
- **How it works:** Take a picture of a receipt on your phone.
- **Tech behind it:** Uses Tesseract.js to extract raw text from the image directly in the browser, then sends the text to LLaMA-3 via Groq.
- **Result:** The AI extracts the merchant name, exact amount, and automatically categorizes the expense (e.g., Food, Utilities) in milliseconds.

## Slide 4: Feature 2 - AI Grant Matcher
**Subtitle:** Free money, automated.
- **How it works:** The app knows your profile (major, demographics, financials).
- **Tech behind it:** We feed your profile into LLaMA-3, which searches its knowledge base for relevant scholarships and grants.
- **Bonus:** It generates a highly personalized, custom draft essay for the grant application, using your exact financial context.

## Slide 5: Feature 3 - AI Financial Coach
**Subtitle:** A personal CFO in your pocket.
- **How it works:** A 24/7 chat interface where you can ask financial questions.
- **Context-Aware:** The AI has read-access to your database. If you ask "Can I afford a pizza?", it checks your current budget and recent transactions before answering.
- **Tech behind it:** Groq API streaming responses for zero-latency conversational AI.

## Slide 6: Feature 4 - Debts & Settlements (IOUs)
**Subtitle:** Never lose track of IOUs.
- **How it works:** A specialized dashboard module to track money you owe friends, and money friends owe you.
- **Visuals:** Split into "Paid by Me" (Green) and "Paid by Other" (Red).
- **Frictionless:** One-click 'X' button to instantly settle and delete the debt from the database once a payment is made.

## Slide 7: Feature 5 - Smart Analytics & Budgeting
**Subtitle:** Visualizing financial health.
- **How it works:** Dynamic donut charts and line graphs showing monthly burn rates.
- **Tech behind it:** Chart.js integrated seamlessly with React.
- **Dynamic Goals:** Set categorical budgets (e.g., ₹2000 for Entertainment) and watch the progress bars fill up as you spend.
