# 🛠️ Machine Learning Model: Training & Next.js Integration Guide

This guide explains how to install dependencies, train the Random Forest subscription classifier, and integrate it into the Next.js application.

---

## 1. How to Train the Model (Step-by-Step)

To run the training pipeline, you need to install the required Python libraries.

### Step 1: Install Python Dependencies
Open your terminal in the project directory and run:
```bash
pip install pandas scikit-learn joblib
```

### Step 2: Run the Training Script
Run the training script to process the synthetic dataset and output the serialized model file:
```bash
python notebooks/train_subscription_model.py
```

### What happens when you run it:
1. It loads `notebooks/subscription_dataset.csv`.
2. It aggregates transactions per merchant and extracts mathematical features (`count`, `avg_gap`, `std_gap`, `avg_amount`, `std_amount`, and category flags).
3. It splits the data (80% training, 20% validation).
4. It trains a **Random Forest Classifier**.
5. It prints the evaluation metrics (Accuracy, Precision, Recall).
6. It serializes and saves the trained model as **`notebooks/subscription_model.pkl`**.

---

## 2. How to Use the Trained Model in Next.js

There are two primary methods to connect our Python ML model to our Next.js TypeScript server:

### Method A: Microservice API (Recommended for Production)
You run a lightweight Python API server (using **FastAPI** or **Flask**) on port `8000`. Next.js makes an HTTP call to it.

```
[ Next.js API (/api/subscriptions/ml-scan) ]
                    │
                    ▼ (POST http://localhost:8000/predict)
[ FastAPI Backend (loads subscription_model.pkl) ]
```

#### 1. Create a `server.py` in your project:
```python
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import pandas as pd
import numpy as np
import joblib

app = FastAPI()
model = joblib.load("notebooks/subscription_model.pkl")

class Transaction(BaseModel):
    date: str
    description: str
    amount: float
    category: str

class ScanRequest(BaseModel):
    transactions: list[Transaction]

@app.post("/predict")
def predict_subscriptions(req: ScanRequest):
    # Convert incoming transactions to a DataFrame
    tx_list = [dict(t) for t in req.transactions]
    if not tx_list:
        return {"subscriptions": []}
        
    df = pd.DataFrame(tx_list)
    df['date'] = pd.to_datetime(df['date'])
    
    # Feature Engineering (matching the training pipeline)
    features = []
    for merchant, group in df.groupby('description'):
        group = group.sort_values('date')
        count = len(group)
        
        if count > 1:
            time_diffs = group['date'].diff().dropna().dt.days.values
            avg_gap = np.mean(time_diffs)
            std_gap = np.std(time_diffs)
        else:
            avg_gap = 0
            std_gap = 999
            
        amounts = group['amount'].values
        avg_amount = np.mean(amounts)
        std_amount = np.std(amounts)
        
        category = group['category'].iloc[0]
        
        # Prepare inputs for prediction
        model_input = [[
            count, avg_gap, std_gap, avg_amount, std_amount,
            1 if category == "Entertainment" else 0,
            1 if category == "Utilities" else 0,
            1 if category == "Groceries" else 0,
            1 if category == "Food" else 0
        ]]
        
        # Predict
        is_sub = int(model.predict(model_input)[0])
        
        if is_sub == 1:
            features.append({
                "merchant": merchant,
                "frequency": "weekly" if avg_gap < 10 else "monthly",
                "estimated_amount": int(avg_amount),
                "next_due_date": (group['date'].max() + pd.Timedelta(days=int(avg_gap or 30))).strftime("%Y-%m-%d")
            })
            
    return {"subscriptions": features}
```

#### 2. In Next.js, call the FastAPI server:
Inside `app/api/subscriptions/llm-scan/route.ts` (or a new route `app/api/subscriptions/ml-scan/route.ts`), fetch the user's transactions from PostgreSQL and forward them:
```typescript
const response = await fetch("http://localhost:8000/predict", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ transactions })
});
const data = await response.json();
return NextResponse.json({ subscriptions: data.subscriptions });
```

---

### Method B: Child Process Spawning (Simpler, No Server Needed)
You can spawn a Python script directly from Node.js on the fly.

#### 1. Create a `predict.py` script:
```python
import sys
import json
import pandas as pd
import numpy as np
import joblib

# Read transaction JSON from stdin
input_data = json.loads(sys.stdin.read())
tx_list = input_data["transactions"]

# Load model
model = joblib.load("notebooks/subscription_model.pkl")

# (Perform feature engineering and model prediction like in Method A...)
# ...
# Print output as JSON so Node.js can capture it
print(json.dumps({"subscriptions": results}))
```

#### 2. Call from Next.js route:
```typescript
import { spawn } from "child_process";

// Inside route handler:
const pythonProcess = spawn('python', ['predict.py']);

pythonProcess.stdin.write(JSON.stringify({ transactions }));
pythonProcess.stdin.end();

let data = "";
for await (const chunk of pythonProcess.stdout) {
  data += chunk;
}

const parsedResult = JSON.parse(data);
return NextResponse.json({ subscriptions: parsedResult.subscriptions });
```
