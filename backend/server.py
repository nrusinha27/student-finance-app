import os
import joblib
import pandas as pd
import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="Student Finance AI Model Server")

# Allow requests from Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For local development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL_PATH = os.path.join(os.path.dirname(__file__), "..", "notebooks", "subscription_model.pkl")
model = None

# Attempt to load the trained model
if os.path.exists(MODEL_PATH):
    try:
        model = joblib.load(MODEL_PATH)
        print(f"Loaded trained ML model from {MODEL_PATH}")
    except Exception as e:
        print(f"Error loading model: {e}")
else:
    print(f"Warning: Model file not found at {MODEL_PATH}. Running in fallback/mock mode. Run train_subscription_model.py first.")

class Transaction(BaseModel):
    date: str
    description: str
    amount: float
    category: str

class ScanRequest(BaseModel):
    transactions: list[Transaction]

@app.post("/predict")
def predict_subscriptions(req: ScanRequest):
    tx_list = [dict(t) for t in req.transactions]
    if not tx_list:
        return {"subscriptions": []}
        
    df = pd.DataFrame(tx_list)
    df['date'] = pd.to_datetime(df['date'])
    
    results = []
    
    # Group transactions by merchant
    grouped = df.groupby('description')
    
    for merchant, group in grouped:
        group = group.sort_values('date')
        count = len(group)
        
        # Calculate gap features
        if count > 1:
            time_diffs = group['date'].diff().dropna().dt.days.values
            avg_gap = np.mean(time_diffs)
            std_gap = np.std(time_diffs)
        else:
            avg_gap = 0
            std_gap = 999
            
        # Calculate amount features
        amounts = group['amount'].values
        avg_amount = np.mean(amounts)
        std_amount = np.std(amounts)
        
        category = group['category'].iloc[0]
        
        is_sub = 0
        
        # 1. Use the trained Machine Learning Model if available
        if model is not None:
            # Match the exact feature array order used during training:
            # ["count", "avg_gap", "std_gap", "avg_amount", "std_amount", "is_entertainment", "is_utilities", "is_groceries", "is_food"]
            model_input = [[
                count, avg_gap, std_gap, avg_amount, std_amount,
                1 if category == "Entertainment" else 0,
                1 if category == "Utilities" else 0,
                1 if category == "Groceries" else 0,
                1 if category == "Food" else 0
            ]]
            try:
                is_sub = int(model.predict(model_input)[0])
            except Exception as e:
                print(f"Prediction error for {merchant}: {e}")
                # Simple fallback if prediction fails
                is_sub = 1 if (count > 1 and avg_gap > 0 and std_gap < 5) else 0
        else:
            # 2. Fallback heuristic if they haven't trained the model yet
            # Netflix/Spotify are auto-detected, others require repeating gaps
            merchant_lower = merchant.lower()
            is_known_sub = any(kw in merchant_lower for kw in ["netflix", "spotify", "prime", "gym", "chatgpt", "copilot", "adobe"])
            if is_known_sub:
                is_sub = 1
            elif count > 1 and avg_gap > 0 and std_gap < 5:
                is_sub = 1
        
        if is_sub == 1:
            # Estimate frequency
            frequency = "monthly"
            if 4 <= avg_gap <= 10:
                frequency = "weekly"
            elif 300 <= avg_gap <= 400:
                frequency = "yearly"
                
            # Estimate next due date
            days_to_add = avg_gap if avg_gap > 0 else (7 if frequency == "weekly" else 30)
            next_due = (group['date'].max() + pd.Timedelta(days=int(days_to_add))).strftime("%Y-%m-%d")
            
            results.append({
                "merchant": merchant,
                "frequency": frequency,
                "estimated_amount": int(avg_amount),
                "next_due_date": next_due
            })
            
    return {"subscriptions": results}

if __name__ == "__main__":
    import uvicorn
    # Start the server on port 8000
    uvicorn.run(app, host="0.0.0.0", port=8000)
