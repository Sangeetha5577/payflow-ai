import os
import sys
import tempfile
import pytest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app import create_app
from backend.extensions import db
from backend.models import User
from backend.utils.ledger import get_wallet_balance
from seed import seed_database


@pytest.fixture()
def client():
    db_fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(db_fd)

    class TestConfig:
        TESTING = True
        SECRET_KEY = "test-secret"
        SQLALCHEMY_DATABASE_URI = f"sqlite:///{db_path}"
        SQLALCHEMY_TRACK_MODIFICATIONS = False
        DEMO_MODE = True

    app = create_app(TestConfig)
    with app.app_context():
        seed_database(force=True)

    with app.test_client() as test_client:
        yield test_client, app

    with app.app_context():
        db.session.remove()
        db.engine.dispose()
    if os.path.exists(db_path):
        os.remove(db_path)


def login(client, email, password):
    return client.post("/api/auth/login", json={"email": email, "password": password})


def test_landing_and_health(client):
    c, _ = client
    assert c.get("/").status_code == 200
    r = c.get("/api/health")
    assert r.status_code == 200
    assert r.get_json()["data"]["status"] == "healthy"


def test_auth_otp_and_rbac_isolation(client):
    c, _ = client
    # Unauthenticated access blocked
    assert c.get("/api/wallet").status_code == 401

    # Real cryptographic OTP flow
    otp_res = c.post("/api/auth/otp/send", json={"target": "9876543210"}).get_json()
    code = otp_res["data"]["otp_code"]
    assert len(code) == 6
    assert c.post("/api/auth/otp/verify", json={"target": "9876543210", "otp_code": code}).status_code == 200

    # Login as customer
    r = login(c, "customer@payflow.demo", "Demo@123")
    assert r.status_code == 200
    assert r.get_json()["data"]["role"] == "customer"

    # Customer cannot access merchant or admin endpoints
    assert c.get("/api/merchant/dashboard").status_code == 403
    assert c.get("/api/admin/analytics").status_code == 403


def test_ledger_balance_idempotency_and_refund(client):
    c, app = client
    login(c, "customer@payflow.demo", "Demo@123")
    w0 = c.get("/api/wallet/balance").get_json()["data"]["balance"]

    # Idempotent add-money: repeating same key only credits once
    idem = "idem-topup-test-001"
    r1 = c.post("/api/wallet/add-money", json={"amount": 1000, "idempotency_key": idem})
    r2 = c.post("/api/wallet/add-money", json={"amount": 1000, "idempotency_key": idem})
    assert r1.status_code == 201
    assert r2.status_code == 201
    w1 = c.get("/api/wallet/balance").get_json()["data"]["balance"]
    assert round(w1 - w0, 2) == 1000.00

    # Send money & check insufficient balance guard
    fail_send = c.post("/api/wallet/send", json={"recipient": "priya@payflow.demo", "amount": 9999999, "description": "Too much"})
    assert fail_send.status_code == 400

    send_res = c.post("/api/wallet/send", json={"recipient": "priya@payflow.demo", "amount": 250, "description": "Lunch split", "idempotency_key": "idem-send-1"})
    assert send_res.status_code == 201
    tx_uid = send_res.get_json()["data"]["transaction"]["tx_uid"]
    w2 = c.get("/api/wallet/balance").get_json()["data"]["balance"]
    assert round(w1 - w2, 2) == 250.00

    # Refund updates wallet only once completed
    ref_res = c.post("/api/wallet/refunds", json={"tx_uid": tx_uid, "reason": "Test refund"})
    assert ref_res.status_code == 201
    w3 = c.get("/api/wallet/balance").get_json()["data"]["balance"]
    assert round(w3 - w2, 2) == 250.00

    # Duplicate refund blocked
    assert c.post("/api/wallet/refunds", json={"tx_uid": tx_uid}).status_code == 409

    # Verify ledger source of truth directly in DB
    with app.app_context():
        u = User.query.filter_by(email="customer@payflow.demo").first()
        assert float(get_wallet_balance(u.wallet.id)) == round(w3, 2)


def test_where_did_my_money_go_and_receipts(client):
    c, _ = client
    login(c, "customer@payflow.demo", "Demo@123")
    res = c.get("/api/transactions/where-did-my-money-go")
    assert res.status_code == 200
    d = res.get_json()["data"]
    assert d["total_inflows"] > d["total_spent"]
    assert round(d["total_inflows"] - d["total_spent"], 2) == round(d["remaining_balance"], 2)
    tx_uid = d["expenses"][0]["tx_uid"]
    assert c.get(f"/api/transactions/{tx_uid}/receipt").status_code == 200
    assert c.get("/api/transactions/monthly-report?download=csv").status_code == 200


def test_ai_ml_and_bfsi_endpoints(client):
    c, _ = client
    login(c, "customer@payflow.demo", "Demo@123")

    det = c.get("/api/ai/spending-insights").get_json()["data"]
    assert det["total_spent"] > 0 and len(det["insights"]) >= 1

    pred = c.get("/api/ai/spending-prediction").get_json()["data"]
    assert pred["is_estimate"] is True
    assert pred["method"] == "ml_linear_regression"

    fut = c.get("/api/ai/future-savings?monthly_saving=2000&annual_rate=6").get_json()["data"]
    assert fut["projections"]["12_months"] > fut["projections"]["3_months"]

    fh = c.get("/api/ai/financial-health").get_json()["data"]
    assert fh["is_credit_score"] is False
    assert 0 <= fh["score"] <= 100

    cls = c.post("/api/ai/expense-category", json={"text": "Apollo pharmacy vitamins"}).get_json()["data"]
    assert cls["category_slug"] in ("healthcare", "food", "shopping", "travel", "bills", "entertainment", "other")

    sby = c.post("/api/ai/spend-before-buy", json={"amount": 1200, "item_name": "Shoes"}).get_json()["data"]
    assert "verdict" in sby

    scam = c.post("/api/ai/scam-check", json={"message": "Urgent KYC suspended share OTP bit.ly/scam"}).get_json()["data"]
    assert scam["risk_level"] == "high"

    bfsi = c.get("/api/bfsi/products").get_json()["data"]
    assert len(bfsi) >= 6


def test_savings_challenges_bills_and_splits(client):
    c, _ = client
    login(c, "customer@payflow.demo", "Demo@123")
    g = c.post("/api/savings/goals", json={"name": "Emergency Buffer", "goal_type": "emergency_shield", "target_amount": 5000})
    assert g.status_code == 201
    ch = c.post("/api/savings/challenges", json={"cadence": "daily_50"})
    assert ch.status_code == 201
    ch_uid = ch.get_json()["data"]["challenge_uid"]
    assert c.post(f"/api/savings/challenges/{ch_uid}/checkin", json={}).status_code == 200

    sp = c.post("/api/savings/splits", json={"title": "Dinner", "total_amount": 900, "members": ["Aarav", "Priya", "Rohan"]})
    assert sp.status_code == 201
    sp_uid = sp.get_json()["data"]["expense_uid"]
    assert c.post(f"/api/savings/splits/{sp_uid}/settle", json={}).status_code == 200


def test_merchant_bulk_payout_and_admin_analytics(client):
    c, _ = client
    login(c, "merchant@payflow.demo", "Demo@123")
    assert c.get("/api/merchant/dashboard").status_code == 200
    assert c.get("/api/merchant/analytics").status_code == 200
    assert c.get("/api/merchant/customer-insights").status_code == 200

    csv_payload = "beneficiary_name,account,amount,payout_type\nCreator A,ACC-1,100,creator_payout\nGig B,ACC-2,150,gig_payout\n"
    bulk = c.post("/api/merchant/payouts/bulk-csv", json={"csv_text": csv_payload})
    assert bulk.status_code == 201
    assert bulk.get_json()["data"]["rows_processed"] == 2

    c.post("/api/auth/logout")
    login(c, "admin@payflow.demo", "Admin@123")
    adm = c.get("/api/admin/analytics").get_json()["data"]
    assert adm["is_demo_data"] is True
    assert adm["primary_metrics"]["wallet_retention_rate_pct"] > 0
    assert c.get("/api/admin/ai-monitoring").status_code == 200


def test_new_wallet_full_flow(client):
    """Verify every feature works cleanly immediately after registering a brand-new customer wallet."""
    c, _ = client
    reg = c.post(
        "/api/auth/register",
        json={
            "role": "customer",
            "full_name": "Meera Fresh",
            "email": "meera.fresh@example.com",
            "mobile": "9876501122",
            "password": "Password@123",
        },
    )
    assert reg.status_code == 201
    assert reg.get_json()["data"]["wallet_balance"] == 0.0

    # 1. Onboarding & OTP verification
    assert c.post("/api/auth/onboarding", json={"primary_goal": "Emergency Buffer", "monthly_income_estimate": 45000}).status_code == 200
    otp = c.post("/api/auth/otp/send", json={"target": "9876501122"}).get_json()["data"]["otp_code"]
    assert c.post("/api/auth/otp/verify", json={"target": "9876501122", "otp_code": otp}).status_code == 200

    # 2. Redeem ₹50 welcome reward into empty wallet
    rewards = c.get("/api/rewards").get_json()["data"]
    assert len(rewards) == 1
    assert c.post(f"/api/rewards/{rewards[0]['reward_uid']}/redeem", json={}).status_code == 200
    assert c.get("/api/wallet/balance").get_json()["data"]["balance"] == 50.0

    # 3. Add ₹5,000, Scan & Pay ₹450, check Where Did My Money Go?
    assert c.post("/api/wallet/add-money", json={"amount": 5000, "idempotency_key": "new-add-1"}).status_code == 201
    merchants = c.get("/api/merchant/directory").get_json()["data"]
    assert c.post("/api/wallet/scan-pay", json={"merchant_uid": merchants[0]["merchant_uid"], "amount": 450, "description": "Fresh groceries", "idempotency_key": "new-qr-1"}).status_code == 201
    wdmmg = c.get("/api/transactions/where-did-my-money-go").get_json()["data"]
    assert wdmmg["total_inflows"] == 5050.0
    assert wdmmg["total_spent"] == 450.0
    assert wdmmg["remaining_balance"] == 4600.0

    # 4. All AI endpoints work cleanly on a brand-new wallet (rule-based fallback + platform ML)
    assert c.get("/api/ai/spending-insights").status_code == 200
    assert c.get("/api/ai/spending-prediction").status_code == 200
    assert c.get("/api/ai/future-savings?monthly_saving=2000&annual_rate=6").status_code == 200
    assert c.get("/api/ai/financial-health").status_code == 200
    assert c.post("/api/ai/assistant", json={"question": "what is my balance?"}).status_code == 200
    assert c.post("/api/ai/spend-before-buy", json={"amount": 1000, "item_name": "Earbuds"}).status_code == 200
    assert c.get("/api/ai/monthly-report?download=html").status_code == 200

    # 5. Savings goals, custom challenge, budget, subscription, bill, family & split
    assert c.post("/api/savings/goals", json={"name": "Shield", "goal_type": "emergency_shield", "target_amount": 10000}).status_code == 201
    assert c.post("/api/savings/challenges", json={"cadence": "custom", "title": "Save 200", "step_amount": 200, "target_steps": 10}).status_code == 201
    assert c.post("/api/savings/budgets", json={"category_slug": "overall", "limit_amount": 10000}).status_code == 201
    assert c.post("/api/savings/subscriptions", json={"merchant_name": "MusicApp", "amount": 149, "next_renewal_date": "2026-12-30"}).status_code == 201
    assert c.post("/api/savings/bills", json={"biller_name": "Water", "amount": 300, "due_date": "2026-12-25"}).status_code == 201
    assert c.post("/api/savings/family", json={"name": "Meera Family", "household_budget": 15000, "members": [{"name": "Sam"}]}).status_code == 201
    assert c.post("/api/savings/splits", json={"title": "Cab", "total_amount": 400, "members": ["Meera", "Sam"]}).status_code == 201

