import csv
import random
import datetime

# Seed for reproducibility
random.seed(42)

# Configurations
NUM_USERS = 50
START_DATE = datetime.date(2026, 1, 1)
END_DATE = datetime.date(2026, 7, 1)
DAYS_RANGE = (END_DATE - START_DATE).days

# Lists of merchants and their transaction patterns
# Format: (merchant, category, base_amount, frequency, is_subscription)
MERCHANTS = [
    # Subscriptions (monthly)
    ("Netflix", "Entertainment", 499, "monthly", 1),
    ("Spotify Premium", "Entertainment", 119, "monthly", 1),
    ("YouTube Premium", "Entertainment", 129, "monthly", 1),
    ("Amazon Prime", "Entertainment", 179, "monthly", 1),
    ("Gym Membership", "Health & Wellness", 1500, "monthly", 1),
    ("ChatGPT Plus", "Education", 1999, "monthly", 1),
    ("GitHub Copilot", "Education", 850, "monthly", 1),
    ("Adobe Creative Cloud", "Education", 2300, "monthly", 1),
    
    # Subscriptions (weekly)
    ("Local Dairy (Milk Delivery)", "Groceries", 350, "weekly", 1),
    ("Newspaper Delivery", "News", 75, "weekly", 1),
    
    # Subscriptions (yearly)
    ("Domain Name Renewal", "Utilities", 1200, "yearly", 1),
    ("Web Hosting", "Utilities", 4500, "yearly", 1),
    
    # Non-Subscriptions (one-offs, groceries, food, etc.)
    ("Reliance Fresh", "Groceries", 800, None, 0),
    ("Local Grocery Store", "Groceries", 350, None, 0),
    ("Starbucks", "Food", 250, None, 0),
    ("Zomato Delivery", "Food", 450, None, 0),
    ("Swiggy", "Food", 380, None, 0),
    ("Uber Ride", "Transport", 220, None, 0),
    ("Ola Cabs", "Transport", 180, None, 0),
    ("Zara", "Shopping", 2999, None, 0),
    ("H&M", "Shopping", 1499, None, 0),
    ("Amazon Retail", "Shopping", 1200, None, 0),
    ("Local Pharmacy", "Health & Wellness", 450, None, 0),
    ("Movie Theater", "Entertainment", 350, None, 0),
    ("Book Store", "Education", 600, None, 0)
]

dataset = []

for user_id in range(1, NUM_USERS + 1):
    # Determine which subscriptions this user has (random selection)
    user_subs = [m for m in MERCHANTS if m[4] == 1 and random.random() > 0.4]
    
    # 1. Generate Subscriptions for this user
    for sub in user_subs:
        merchant, category, base_amount, frequency, is_sub = sub
        
        # Randomize start date slightly
        start_offset = random.randint(0, 30)
        current_date = START_DATE + datetime.timedelta(days=start_offset)
        
        # Simulating possible price hike midway
        price_hike_applied = False
        current_amount = base_amount
        
        while current_date < END_DATE:
            # Maybe apply a price hike (e.g. Netflix goes from 499 to 599)
            if not price_hike_applied and random.random() > 0.8 and current_date > START_DATE + datetime.timedelta(days=90):
                current_amount += random.choice([50, 100])
                price_hike_applied = True
            
            # Slight amount variation (e.g. taxes or extra charge)
            amount = current_amount
            if random.random() > 0.9:
                amount += random.randint(-5, 10)
                
            dataset.append({
                "user_id": f"user_{user_id}",
                "txn_date": current_date.isoformat(),
                "description": merchant,
                "category": category,
                "amount": amount,
                "is_subscription": is_sub,
                "frequency": frequency
            })
            
            # Advance date based on frequency
            if frequency == "monthly":
                # Advance roughly 30 days
                current_date += datetime.timedelta(days=random.choice([28, 29, 30, 31]))
            elif frequency == "weekly":
                current_date += datetime.timedelta(days=7)
            elif frequency == "yearly":
                current_date += datetime.timedelta(days=365)

    # 2. Generate Random One-off purchases for this user
    num_one_offs = random.randint(30, 80)
    for _ in range(num_one_offs):
        one_off = random.choice([m for m in MERCHANTS if m[4] == 0])
        merchant, category, base_amount, _, is_sub = one_off
        
        # Random date
        random_days = random.randint(0, DAYS_RANGE)
        txn_date = START_DATE + datetime.timedelta(days=random_days)
        
        # Random amount around the base
        amount = int(base_amount * random.uniform(0.5, 1.8))
        
        dataset.append({
            "user_id": f"user_{user_id}",
            "txn_date": txn_date.isoformat(),
            "description": merchant,
            "category": category,
            "amount": amount,
            "is_subscription": is_sub,
            "frequency": "none"
        })

# Sort dataset by user_id and date
dataset.sort(key=lambda x: (x["user_id"], x["txn_date"]))

# Write to CSV
csv_file_path = "notebooks/subscription_dataset.csv"
with open(csv_file_path, "w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(f, fieldnames=["user_id", "txn_date", "description", "category", "amount", "is_subscription", "frequency"])
    writer.writeheader()
    writer.writerows(dataset)

print(f"Generated {len(dataset)} transactions and saved to {csv_file_path}")
