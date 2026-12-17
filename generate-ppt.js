const pptxgen = require("pptxgenjs");

let pres = new pptxgen();

// Title Slide
let slide1 = pres.addSlide();
slide1.background = { fill: "0F172A" }; // dark slate
slide1.addText("🎓 Student Finance & AI Assistant", { x: 1, y: 2, w: "80%", h: 1, fontSize: 36, color: "FFFFFF", bold: true, align: "center" });
slide1.addText("Next-Generation Financial Tracking for Students", { x: 1, y: 3, w: "80%", h: 0.5, fontSize: 24, color: "94A3B8", align: "center" });
slide1.addText("An AI-powered hackathon project", { x: 1, y: 3.5, w: "80%", h: 0.5, fontSize: 18, color: "14B8A6", align: "center", italic: true });

// Slide 2: Problem & Solution
let slide2 = pres.addSlide();
slide2.background = { fill: "0F172A" };
slide2.addText("The Problem & Solution", { x: 0.5, y: 0.5, w: "90%", h: 1, fontSize: 32, color: "FFFFFF", bold: true });
slide2.addText([
    { text: "Problem:\n", options: { bold: true, color: "EF4444" } },
    { text: "Students struggle with budgeting, forget about debts, and miss out on free grant money.\n\n" },
    { text: "Solution:\n", options: { bold: true, color: "14B8A6" } },
    { text: "An all-in-one platform that automates tracking and actively finds money for you using AI." }
], { x: 0.5, y: 1.5, w: "90%", h: 3, fontSize: 24, color: "E2E8F0" });

// Slide 3: Tech Stack
let slide3 = pres.addSlide();
slide3.background = { fill: "0F172A" };
slide3.addText("🛠️ Technical Stack", { x: 0.5, y: 0.5, w: "90%", h: 1, fontSize: 32, color: "FFFFFF", bold: true });
slide3.addText([
    { text: "Frontend: ", options: { bold: true, color: "14B8A6" } }, { text: "Next.js 14, React, Tailwind CSS, Chart.js\n" },
    { text: "Backend: ", options: { bold: true, color: "14B8A6" } }, { text: "Next.js API Routes (Serverless ready)\n" },
    { text: "Database: ", options: { bold: true, color: "14B8A6" } }, { text: "SQLite (better-sqlite3) for lightning-fast reads\n" },
    { text: "AI & ML Engine: ", options: { bold: true, color: "14B8A6" } }, { text: "Groq API (LLaMA-3 8B/70B) for instant inference\n" },
    { text: "Vision: ", options: { bold: true, color: "14B8A6" } }, { text: "Tesseract.js for client-side OCR receipt scanning\n" }
], { x: 0.5, y: 1.5, w: "90%", h: 3, fontSize: 22, color: "E2E8F0", bullet: true });

// Slide 4: Feature 1
let slide4 = pres.addSlide();
slide4.background = { fill: "0F172A" };
slide4.addText("✨ Feature 1: AI Receipt Scanner", { x: 0.5, y: 0.5, w: "90%", h: 1, fontSize: 32, color: "FFFFFF", bold: true });
slide4.addText("No more manual data entry.", { x: 0.5, y: 1.2, w: "90%", h: 0.5, fontSize: 20, color: "94A3B8", italic: true });
slide4.addText([
    { text: "How it works: ", options: { bold: true, color: "14B8A6" } }, { text: "Take a picture of a receipt on your phone.\n\n" },
    { text: "Tech behind it: ", options: { bold: true, color: "14B8A6" } }, { text: "Uses Tesseract.js to extract raw text from the image, then sends the text to LLaMA-3 via Groq.\n\n" },
    { text: "Result: ", options: { bold: true, color: "14B8A6" } }, { text: "The AI extracts the merchant name, exact amount, and categorizes the expense in milliseconds." }
], { x: 0.5, y: 1.8, w: "90%", h: 3, fontSize: 20, color: "E2E8F0", bullet: true });

// Slide 5: Feature 2
let slide5 = pres.addSlide();
slide5.background = { fill: "0F172A" };
slide5.addText("✨ Feature 2: AI Grant Matcher", { x: 0.5, y: 0.5, w: "90%", h: 1, fontSize: 32, color: "FFFFFF", bold: true });
slide5.addText("Free money, automated.", { x: 0.5, y: 1.2, w: "90%", h: 0.5, fontSize: 20, color: "94A3B8", italic: true });
slide5.addText([
    { text: "How it works: ", options: { bold: true, color: "14B8A6" } }, { text: "The app knows your profile (major, demographics, financials).\n\n" },
    { text: "Tech behind it: ", options: { bold: true, color: "14B8A6" } }, { text: "We feed your profile into LLaMA-3, which searches its knowledge base for relevant scholarships.\n\n" },
    { text: "Bonus: ", options: { bold: true, color: "14B8A6" } }, { text: "It generates a personalized, custom draft essay for the grant application, using your exact context." }
], { x: 0.5, y: 1.8, w: "90%", h: 3, fontSize: 20, color: "E2E8F0", bullet: true });

// Slide 6: Feature 3
let slide6 = pres.addSlide();
slide6.background = { fill: "0F172A" };
slide6.addText("✨ Feature 3: AI Financial Coach", { x: 0.5, y: 0.5, w: "90%", h: 1, fontSize: 32, color: "FFFFFF", bold: true });
slide6.addText("A personal CFO in your pocket.", { x: 0.5, y: 1.2, w: "90%", h: 0.5, fontSize: 20, color: "94A3B8", italic: true });
slide6.addText([
    { text: "How it works: ", options: { bold: true, color: "14B8A6" } }, { text: "A 24/7 chat interface where you can ask financial questions.\n\n" },
    { text: "Context-Aware: ", options: { bold: true, color: "14B8A6" } }, { text: "The AI has read-access to your database. If you ask 'Can I afford a pizza?', it checks your budget.\n\n" },
    { text: "Tech behind it: ", options: { bold: true, color: "14B8A6" } }, { text: "Groq API streaming responses for zero-latency conversational AI." }
], { x: 0.5, y: 1.8, w: "90%", h: 3, fontSize: 20, color: "E2E8F0", bullet: true });

// Slide 7: Feature 4
let slide7 = pres.addSlide();
slide7.background = { fill: "0F172A" };
slide7.addText("✨ Feature 4: Debts & Settlements", { x: 0.5, y: 0.5, w: "90%", h: 1, fontSize: 32, color: "FFFFFF", bold: true });
slide7.addText("Never lose track of IOUs.", { x: 0.5, y: 1.2, w: "90%", h: 0.5, fontSize: 20, color: "94A3B8", italic: true });
slide7.addText([
    { text: "How it works: ", options: { bold: true, color: "14B8A6" } }, { text: "A specialized dashboard module to track money you owe friends, and money friends owe you.\n\n" },
    { text: "Visuals: ", options: { bold: true, color: "14B8A6" } }, { text: "Split into 'Paid by Me' (Green) and 'Paid by Other' (Red).\n\n" },
    { text: "Frictionless: ", options: { bold: true, color: "14B8A6" } }, { text: "One-click 'X' button to instantly settle and delete the debt from the database." }
], { x: 0.5, y: 1.8, w: "90%", h: 3, fontSize: 20, color: "E2E8F0", bullet: true });

// Slide 8: Feature 5
let slide8 = pres.addSlide();
slide8.background = { fill: "0F172A" };
slide8.addText("✨ Feature 5: Smart Analytics", { x: 0.5, y: 0.5, w: "90%", h: 1, fontSize: 32, color: "FFFFFF", bold: true });
slide8.addText("Visualizing financial health.", { x: 0.5, y: 1.2, w: "90%", h: 0.5, fontSize: 20, color: "94A3B8", italic: true });
slide8.addText([
    { text: "How it works: ", options: { bold: true, color: "14B8A6" } }, { text: "Dynamic donut charts and line graphs showing monthly burn rates.\n\n" },
    { text: "Tech behind it: ", options: { bold: true, color: "14B8A6" } }, { text: "Chart.js integrated seamlessly with React.\n\n" },
    { text: "Dynamic Goals: ", options: { bold: true, color: "14B8A6" } }, { text: "Set categorical budgets and watch the progress bars fill up as you spend." }
], { x: 0.5, y: 1.8, w: "90%", h: 3, fontSize: 20, color: "E2E8F0", bullet: true });

pres.writeFile({ fileName: "Student_Finance_App_Presentation.pptx" }).then(() => {
    console.log("PPTX successfully created!");
});
