# PayFlow AI — Your Money. Your Wallet. Your Future.

PayFlow AI is a full-stack fintech hackathon prototype built around the **Paytm Wallet market-share problem statement**, reimagining the digital wallet across three strategic business pillars:

1. **Pillar 1 — Make the Wallet the Default Balance**: Ledger-backed wallet payments, *Where Did My Money Go?*, Smart Saving Challenges, Subscription Leak Detector, Smart Budgets, Spend Before You Buy, Rewards, and Personalised Offers.
2. **Pillar 2 — Wallet as the Gateway to BFSI**: Educational Financial Wellness Score, *Future Me* 3/6/12-month projections, Credit Discovery, Insurance Hub, Investment Learning, and Personal Financial Insights (explicitly labeled as educational/demo).
3. **Pillar 3 — Wallet as a Merchant & Platform Ecosystem**: Merchant POS & QR/Link Payment Collection, Payout Management & Bulk CSV Payouts (supporting retail merchants, creators, gig platforms, and enterprises), Merchant Analytics, Customer Insights, and Merchant Loyalty Passports.

> **Disclaimer**: PayFlow AI is a hackathon prototype and is **not** an official Paytm product. Simulated OTPs, demo top-ups, demo QR payments, and educational BFSI cards are clearly labeled and do not connect to live banking/UPI rails without authorised integrations.

---

## Tech Stack
- **Frontend**: HTML5, CSS3, Modular Vanilla JavaScript, Chart.js
- **Backend**: Python 3.12, Flask REST APIs, Session Auth + Role-Based Access Control (Customer, Merchant, Admin)
- **Database**: MySQL 8.0+ relational schema (`schema.sql`) with SQLAlchemy ORM (`PyMySQL` for MySQL; SQLite fallback for instant local demo)
- **AI/ML**: Scikit-learn (`TfidfVectorizer` + `LogisticRegression`, `LinearRegression`, `IsolationForest`), Pandas, NumPy, plus explainable rule-based fallbacks when data is sparse

---

## Quick Start

### 1. Create Virtual Environment & Install Dependencies
```bash
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
```

### 2. Configure Database (MySQL or Local SQLite)
Copy `.env.example` to `.env`.
- **MySQL 8.0+**:
  ```bash
  mysql -u root -p < schema.sql
  ```
  Then set in `.env`:
  ```env
  DATABASE_URL=mysql+pymysql://payflow_user:payflow_pass@localhost:3306/payflow_ai
  ```
- **Local Demo Fallback (SQLite)**: Leave `DATABASE_URL=sqlite:///payflow_ai.db` in `.env`.

### 3. Seed Demo Data & Run Server
```bash
python seed.py
python app.py
```
Open **http://127.0.0.1:5000** in your browser.

---

## Demo Accounts (1-Click Sign-In Available on Landing Page)
| Role | Email | Password |
|---|---|---|
| **Customer** | `customer@payflow.demo` | `Demo@123` |
| **Customer 2** | `priya@payflow.demo` | `Demo@123` |
| **Merchant (Retail)** | `merchant@payflow.demo` | `Demo@123` |
| **Creator / Gig Platform** | `creator@payflow.demo` | `Demo@123` |
| **Admin** | `admin@payflow.demo` | `Admin@123` |

---

## Running Tests
```bash
pytest -v
```
