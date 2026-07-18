import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, accuracy_score
import joblib

print("Loading dataset...")
# Load the synthetic dataset we generated
df = pd.read_csv("notebooks/subscription_dataset.csv")

# Convert txn_date to datetime
df['txn_date'] = pd.to_datetime(df['txn_date'])

print("Engineering features...")
# To train a classifier to detect subscriptions, we need to group by user and description
# and extract mathematical features about the transaction behavior.
features = []

grouped = df.groupby(['user_id', 'description'])

for (user, merchant), group in grouped:
    # Sort transactions by date
    group = group.sort_values('txn_date')
    
    # Feature 1: Total transaction count for this merchant
    count = len(group)
    
    # Feature 2: Time differences between consecutive transactions (in days)
    if count > 1:
        time_diffs = group['txn_date'].diff().dropna().dt.days.values
        avg_gap = np.mean(time_diffs)
        std_gap = np.std(time_diffs)
    else:
        avg_gap = 0
        std_gap = 999  # High variance for single transactions
        
    # Feature 3: Base amount variance
    amounts = group['amount'].values
    avg_amount = np.mean(amounts)
    std_amount = np.std(amounts)
    
    # Feature 4: Categorical flags (one-hot encoding category)
    category = group['category'].iloc[0]
    is_entertainment = 1 if category == "Entertainment" else 0
    is_utilities = 1 if category == "Utilities" else 0
    is_groceries = 1 if category == "Groceries" else 0
    is_food = 1 if category == "Food" else 0
    
    # Target: Was this group actually a subscription?
    is_subscription = group['is_subscription'].iloc[0]
    
    features.append({
        "user_id": user,
        "merchant": merchant,
        "count": count,
        "avg_gap": avg_gap,
        "std_gap": std_gap,
        "avg_amount": avg_amount,
        "std_amount": std_amount,
        "is_entertainment": is_entertainment,
        "is_utilities": is_utilities,
        "is_groceries": is_groceries,
        "is_food": is_food,
        "is_subscription": is_subscription
    })

# Convert to DataFrame
feature_df = pd.DataFrame(features)

# Define X (features) and y (target)
X = feature_df[[
    "count", "avg_gap", "std_gap", "avg_amount", "std_amount", 
    "is_entertainment", "is_utilities", "is_groceries", "is_food"
]]
y = feature_df["is_subscription"]

# Split data into training and testing sets
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

print(f"Dataset Split: {len(X_train)} training samples, {len(X_test)} testing samples.")

print("Training Random Forest Classifier...")
# Initialize and train the classifier
model = RandomForestClassifier(n_estimators=100, random_state=42)
model.fit(X_train, y_train)

# Evaluate the model
y_pred = model.predict(X_test)

print("\n=== Model Performance ===")
print(f"Accuracy: {accuracy_score(y_test, y_pred) * 100:.2f}%")
print("\nClassification Report:")
print(classification_report(y_test, y_pred))

# Save the trained model file
model_path = "notebooks/subscription_model.pkl"
joblib.dump(model, model_path)
print(f"\nSuccessfully saved trained model to {model_path}!")
