# 🎓 Comprehensive Project Information: Student Finance & AI Assistant

## 1. Project Overview
**Name:** Student Finance & AI Assistant
**Purpose:** A next-generation financial tracking, budgeting, and scholarship matching platform built specifically for university students. 
**Core Value Proposition:** Unlike traditional budgeting apps that just track where money goes, this app actively uses Artificial Intelligence to help students *save* money (via financial coaching) and *make* money (by finding and drafting essays for free grants and scholarships).

---

## 2. Technical Stack
- **Framework:** Next.js 14 (App Router)
- **Frontend Library:** React
- **Styling:** Tailwind CSS
- **Database:** PostgreSQL (configured with `DATABASE_URL`; apply `db/schema.sql` before serving requests)
- **AI & Machine Learning:** 
  - **Groq API:** Powers all LLM interactions using LLaMA-3 (8B and 70B models) for sub-second, zero-latency inference.
  - **Tesseract.js:** Runs Optical Character Recognition (OCR) locally in the browser for privacy-preserving receipt scanning.
- **Charts & Visualizations:** Chart.js with `react-chartjs-2`
- **Icons:** Lucide-React
- **Authentication:** Custom JWT-based session tokens

---

## 3. Comprehensive Feature Set

### A. Dashboard & Visual Budgeting
- **Dynamic Charts:** Visual breakdown of expenses using Donut charts and trend lines.
- **Category Budgets:** Set maximum spending limits for specific categories (e.g., "Food", "Entertainment"). Progress bars visually indicate how close the user is to hitting their limit.
- **Burn-Rate Analytics:** Calculates the user's spending velocity to ensure they don't run out of money before the end of the month.

### B. AI Receipt Scanner (Vision & OCR)
- **Camera Integration:** Users can take a photo of a physical receipt directly from their phone or upload an image.
- **Client-Side OCR:** Tesseract.js extracts the raw text from the image directly on the device, ensuring privacy and saving server bandwidth.
- **LLM Parsing:** The raw text is sent to Groq/LLaMA-3, which intelligently identifies the merchant name, the exact total amount, and categorizes the transaction automatically.

### C. AI Grant Matcher & Auto-Applier
- **Profile Matching:** The AI analyzes the student's profile (major, demographics, financial need).
- **Scholarship Discovery:** Using the LLM's knowledge base, it recommends specific, high-probability grants and scholarships.
- **Automated Essay Drafting:** Generates a highly personalized, custom draft essay for the application, using the student's exact financial context to create a compelling narrative.

### D. AI Financial Coach (Chatbot)
- **Context-Aware Assistance:** A 24/7 chat interface powered by Groq.
- **Database Integration:** The AI has read-access to the student's live database. If the student asks, "Can I afford to go to a concert this weekend?", the AI calculates the remaining budget and recent expenses to give a mathematical, personalized answer.

### E. Debts & Settlements (Peer-to-Peer IOUs)
- **Two-Way Tracking:** Students can track money they owe friends ("Paid by Other") and money friends owe them ("Paid by Me").
- **Frictionless Settlements:** A quick-action 'X' button instantly marks the debt as settled and deletes it from the active database.

---

## 4. Database Schema Structure
The application runs on a relational PostgreSQL database with the following core tables:

1. **`users`**
   - Stores user authentication and profile data (Name, Email, Password Hash).
   
2. **`transactions`**
   - The core ledger. Stores all income and expenses.
   - Fields include: `description`, `amount`, `category`, `type` (income/expense), and `txn_date`.

3. **`budgets` & `category_budgets`**
   - Stores the user's overall monthly budget limit, as well as specific limits for individual categories.

4. **`ious` (Debts & Settlements)**
   - Tracks peer-to-peer debts.
   - Fields include: `person_name`, `amount`, `type` (`paid_by_me` vs `paid_by_other`), and `due_date`.

---

## 5. Local Setup & Run Instructions

**Prerequisites:** Node.js (v18+)

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Environment Variables:**
   Create a `.env.local` file in the root directory and add:
   ```env
   GROQ_API_KEY=your_groq_api_key_here
   DATABASE_URL=your_postgresql_connection_string
   JWT_SECRET=your_long_random_secret
   ```
   Apply `db/schema.sql` to the PostgreSQL database once before running the app.

3. **Run the Development Server:**
   ```bash
   npm run dev
   ```
   Vercel deployments need `DATABASE_URL` and `JWT_SECRET` configured in the project settings. Existing SQLite data is not transferred automatically.

4. **Access the App:**
   Open `http://localhost:3000` in your browser.

---

## 6. Future Roadmap (Hackathon Next Steps)
- **Group Trip Splitter:** Extending the IOU feature to handle complex group math (e.g., splitting a 5-person Airbnb).
- **Bank API Sync:** Integrating Plaid to pull live bank transactions automatically instead of manual entry or receipt scanning.
- **Subscription Tracker:** A cron-job feature that identifies recurring subscriptions (like Netflix) and alerts the user before a free trial converts to a paid plan.
