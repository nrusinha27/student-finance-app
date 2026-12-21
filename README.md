# 🎓 AI Student Finance & Scholarship App

A next-generation financial tracking and scholarship matching platform built for students. 
Powered by Machine Learning and Large Language Models, this app doesn't just track your expenses — it actively finds ways to save you money and matches you with scholarships based on your real spending habits.

## ✨ Features

- 📸 **AI Receipt Scanning:** Take a photo of a receipt from your phone. Tesseract.js (local OCR) extracts the text, and LLaMA-3 automatically categorizes the merchant, amount, and expense type.
- 🎯 **AI Scholarship & Grant Matcher:** The app analyzes your actual spending history (e.g. "User spends 30% of budget on rent") and uses Groq AI to match you with highly relevant scholarships.
- 📝 **AI Essay Drafter:** Automatically generates a 3-paragraph scholarship application draft customized with your specific financial background.
- 🧟 **Zombie Subscription Killer:** AI automatically scans your transaction history to detect hidden recurring subscriptions and price hikes.
- 📊 **Machine Learning Forecasting:** (Jupyter Notebook included) LSTM neural networks predict future financial burn rates.
- 💬 **AI Financial Coach:** Chat with a built-in assistant for personalized budgeting advice.
- 💸 **Split Expenses & QR Settlement:** Split bills with friends and generate instant UPI QR codes to get paid back.

## 🛠️ Tech Stack

- **Frontend:** Next.js 14 (App Router), React, Tailwind CSS, Lucide Icons
- **Backend:** Next.js API Routes with PostgreSQL for persistent user and finance data
- **AI Integration:** Groq SDK (LLaMA-3-70B for blazing fast inference)
- **Local OCR:** Tesseract.js (WebAssembly) for secure client-side receipt scanning
- **Machine Learning:** Python, Pandas, TensorFlow/Keras (LSTM for time-series forecasting)

## 🚀 How to Run Locally

1. **Clone the repository:**
   \`\`\`bash
   git clone https://github.com/yourusername/student-finance-app.git
   cd student-finance-app
   \`\`\`

2. **Create a PostgreSQL database** (for example, on Neon) and copy its connection string.

3. **Install dependencies:**
   \`\`\`bash
   npm install
   \`\`\`

4. **Set up Environment Variables:**
   Create a \`.env.local\` file in the root directory:
   \`\`\`env
   DATABASE_URL=your_postgresql_connection_string
   JWT_SECRET=your_long_random_secret
   GROQ_API_KEY=your_api_key_here
   \`\`\`
   Apply the schema once to the database before starting the app:
   \`\`\`bash
   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/schema.sql
   \`\`\`
   You can also paste `db/schema.sql` into the Neon SQL Editor. The migration is idempotent and can be safely re-run. Optional sample grants are in `db/seed_grants.sql`.
   In Vercel, add these under **Project → Settings → Environment Variables** and redeploy after saving.

5. **Run the Development Server:**
   \`\`\`bash
   npm run dev
   \`\`\`

6. **Open the App:**
   Open [http://localhost:3000](http://localhost:3000) in your browser and create an account. Existing SQLite accounts and data are not automatically copied to PostgreSQL.

## 📱 Testing Mobile Features (Receipt Scanner)

Because Next.js binds to localhost by default, if you want to test the native mobile camera on your phone:
1. Connect your phone and laptop to the same Wi-Fi.
2. Run the server with: \`npm run dev -- -H 0.0.0.0\`
3. Open your laptop's local IP address (e.g., \`http://192.168.1.5:3000\`) on your phone browser.


