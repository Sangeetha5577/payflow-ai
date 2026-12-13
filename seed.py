import json
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from backend.extensions import db
from backend.models import (
    Role,
    User,
    UserProfile,
    Wallet,
    TransactionCategory,
    Merchant,
    MerchantProfile,
    PaymentRequest,
    Payout,
    SavingsGoal,
    SavingChallenge,
    Budget,
    Subscription,
    BillReminder,
    FamilyGroup,
    FamilyMember,
    SharedExpense,
    ExpenseNote,
    Offer,
    Reward,
    Notification,
    BfsiProduct,
    PlatformSetting,
    SupportTicket,
    Transaction,
)
from backend.utils.auth import hash_password
from backend.utils.ledger import post_wallet_transaction, transfer_wallet_to_wallet


def seed_database(force: bool = False):
    if not force and Role.query.first() is not None:
        return

    if force:
        db.drop_all()
        db.create_all()

    # 1. Roles
    roles = {}
    for rname, rdesc in [
        ("customer", "Individual wallet customer"),
        ("merchant", "Merchant, creator, gig, or enterprise platform"),
        ("admin", "Platform administrator"),
    ]:
        r = Role(name=rname, description=rdesc)
        db.session.add(r)
        roles[rname] = r
    db.session.flush()

    # 2. Categories
    cats_data = [
        ("food", "Food & Groceries", "utensils", "#00BAF2"),
        ("shopping", "Shopping", "shopping-bag", "#2563EB"),
        ("travel", "Travel & Commute", "car", "#0EA5E9"),
        ("bills", "Bills & Utilities", "zap", "#F59E0B"),
        ("entertainment", "Entertainment", "film", "#8B5CF6"),
        ("healthcare", "Healthcare", "heart", "#10B981"),
        ("other", "Other", "tag", "#64748B"),
    ]
    for slug, name, icon, color in cats_data:
        db.session.add(TransactionCategory(slug=slug, name=name, icon=icon, color=color))
    db.session.flush()

    # 3. Demo Users (Customer, Second Customer, Merchant, Creator/Gig Platform, Admin)
    def make_user(role_name, name, email, mobile, pw, city, occ, income, goal, onboarded=True):
        u = User(
            role_id=roles[role_name].id,
            full_name=name,
            email=email,
            mobile=mobile,
            password_hash=hash_password(pw),
            is_active=True,
            is_verified=True,
            onboarding_completed=onboarded,
        )
        db.session.add(u)
        db.session.flush()
        db.session.add(
            UserProfile(
                user_id=u.id,
                city=city,
                occupation=occ,
                monthly_income_estimate=Decimal(str(income)),
                primary_goal=goal,
                spending_preference="Smart wallet rewards & budgeting",
            )
        )
        w = Wallet(user_id=u.id, wallet_type=role_name)
        db.session.add(w)
        db.session.flush()
        return u, w

    cust1, w_cust1 = make_user(
        "customer",
        "Aarav Sharma",
        "customer@payflow.demo",
        "9876543210",
        "Demo@123",
        "Bengaluru",
        "Product Analyst",
        65000,
        "Build ₹50,000 Emergency Money Shield",
    )
    cust2, w_cust2 = make_user(
        "customer",
        "Priya Nair",
        "priya@payflow.demo",
        "9876543211",
        "Demo@123",
        "Mumbai",
        "UX Designer",
        72000,
        "Save for Europe Trip",
    )

    merch_u1, w_merch1 = make_user(
        "merchant",
        "Rohan Verma",
        "merchant@payflow.demo",
        "9876543220",
        "Demo@123",
        "Bengaluru",
        "Cafe & Grocery Owner",
        180000,
        "Grow repeat wallet customers",
    )
    m1 = Merchant(
        user_id=merch_u1.id,
        business_name="Brew & Basket Mart",
        business_category="Food & Grocery",
        platform_type="retail",
        verification_status="demo_verified",
        upi_handle_demo="brewbasket@payflowdemo",
    )
    db.session.add(m1)
    db.session.flush()
    db.session.add(
        MerchantProfile(
            merchant_id=m1.id,
            owner_name="Rohan Verma",
            contact_email="merchant@payflow.demo",
            contact_mobile="9876543220",
            address="Indiranagar 100ft Rd, Bengaluru",
            gst_demo_ref="29DEMO0000A1Z5",
        )
    )

    merch_u2, w_merch2 = make_user(
        "merchant",
        "Ananya Kapoor",
        "creator@payflow.demo",
        "9876543221",
        "Demo@123",
        "Delhi",
        "Creator & Gig Platform Lead",
        240000,
        "Automate creator & gig payouts",
    )
    m2 = Merchant(
        user_id=merch_u2.id,
        business_name="CraftGig Creator Hub",
        business_category="Retail & Digital Services",
        platform_type="gig",
        verification_status="demo_verified",
        upi_handle_demo="craftgig@payflowdemo",
    )
    db.session.add(m2)
    db.session.flush()
    db.session.add(
        MerchantProfile(
            merchant_id=m2.id,
            owner_name="Ananya Kapoor",
            contact_email="creator@payflow.demo",
            contact_mobile="9876543221",
            address="Connaught Place, New Delhi",
            gst_demo_ref="07DEMO1111B2Z9",
        )
    )

    admin_u, _ = make_user(
        "admin",
        "Vikram Menon",
        "admin@payflow.demo",
        "9876543299",
        "Admin@123",
        "Bengaluru",
        "Platform Operations Lead",
        0,
        "Platform Governance",
    )
    db.session.flush()

    # 4. Seed 4 months of ledger-accurate transactions (enables ML models!)
    now = datetime.now(timezone.utc).replace(tzinfo=None, hour=11, minute=30, second=0, microsecond=0)

    def days_ago(d, hr=11):
        return (now - timedelta(days=d)).replace(hour=hr, minute=15)

    # Initial and monthly top-ups for cust1 & cust2
    post_wallet_transaction(
        wallet_id=w_cust1.id, direction="credit", tx_type="add_money", amount="30000.00",
        item_description="Monthly Wallet Salary Top-Up", merchant_name="Bank Transfer",
        created_at=days_ago(95, 9), create_notification=False,
    )
    post_wallet_transaction(
        wallet_id=w_cust1.id, direction="credit", tx_type="add_money", amount="28000.00",
        item_description="Monthly Wallet Top-Up", merchant_name="Bank Transfer",
        created_at=days_ago(64, 9), create_notification=False,
    )
    post_wallet_transaction(
        wallet_id=w_cust1.id, direction="credit", tx_type="add_money", amount="30000.00",
        item_description="Monthly Wallet Top-Up", merchant_name="Bank Transfer",
        created_at=days_ago(32, 9), create_notification=False,
    )
    post_wallet_transaction(
        wallet_id=w_cust1.id, direction="credit", tx_type="add_money", amount="25000.00",
        item_description="Current Month Wallet Reload", merchant_name="Bank Transfer",
        created_at=days_ago(6, 10), create_notification=False,
    )
    post_wallet_transaction(
        wallet_id=w_cust2.id, direction="credit", tx_type="add_money", amount="22000.00",
        item_description="Wallet Top-Up (Demo)", merchant_name="Demo Bank Transfer",
        created_at=days_ago(40, 10), create_notification=False,
    )

    # Rich realistic expenses across categories & months for cust1
    cust1_expenses = [
        (92, 13, "1500.00", "Weekly organic groceries & pantry", "Brew & Basket Mart", m1.id, "food"),
        (88, 9, "180.00", "Filter coffee & croissant", "Brew & Basket Mart", m1.id, "food"),
        (84, 18, "420.00", "Metro card recharge & cab", "City Metro Transit", None, "travel"),
        (78, 20, "1199.00", "Fiber broadband monthly bill", "Airtel Fiber Demo", None, "bills"),
        (72, 19, "649.00", "StreamFlix OTT monthly plan", "StreamFlix India", None, "entertainment"),
        (61, 14, "1650.00", "Fresh groceries & dairy", "Brew & Basket Mart", m1.id, "food"),
        (58, 10, "175.00", "Morning cold brew coffee", "Brew & Basket Mart", m1.id, "food"),
        (52, 17, "890.00", "Pharmacy wellness kit & vitamins", "Apollo Care Pharmacy", None, "healthcare"),
        (47, 21, "2450.00", "Running shoes & gym tee", "CraftGig Creator Hub", m2.id, "shopping"),
        (41, 19, "649.00", "StreamFlix OTT monthly plan", "StreamFlix India", None, "entertainment"),
        (36, 12, "540.00", "Airport express cab ride", "MetroCab Demo", None, "travel"),
        (29, 13, "1480.00", "Monthly grocery stock-up", "Brew & Basket Mart", m1.id, "food"),
        (24, 9, "160.00", "Espresso & muffin", "Brew & Basket Mart", m1.id, "food"),
        (20, 16, "1350.00", "Electricity bill payment", "BESCOM Demo Power", None, "bills"),
        (16, 20, "649.00", "StreamFlix OTT monthly plan", "StreamFlix India", None, "entertainment"),
        (12, 14, "480.00", "Lunch biryani bowl", "SpiceRoute Kitchen", None, "food"),
        (9, 11, "190.00", "Evening tea & snacks", "Brew & Basket Mart", m1.id, "food"),
        (7, 18, "780.00", "Fuel refill & parking", "City Fuel Station", None, "travel"),
        (4, 15, "1950.00", "Desk lamp & laptop sleeve", "CraftGig Creator Hub", m2.id, "shopping"),
        (2, 12, "650.00", "Dinner with team", "Brew & Basket Mart", m1.id, "food"),
        (81, 10, "12000.00", "Monthly apartment rent", "UrbanNest Properties", None, "bills"),
        (51, 10, "12000.00", "Monthly apartment rent", "UrbanNest Properties", None, "bills"),
        (21, 10, "12000.00", "Monthly apartment rent", "UrbanNest Properties", None, "bills"),
        (75, 16, "499.00", "Mobile prepaid recharge", "JioCare", None, "bills"),
        (45, 16, "499.00", "Mobile prepaid recharge", "JioCare", None, "bills"),
        (68, 19, "850.00", "Weekend movie & popcorn", "PVR Cinemas", None, "entertainment"),
        (38, 14, "1120.00", "Health checkup lab test", "Apollo Diagnostics", None, "healthcare"),
        (31, 11, "620.00", "Uber airport drop", "Uber India", None, "travel"),
        (15, 13, "1340.00", "Online books & stationery", "Amazon India", None, "shopping"),
        (11, 18, "420.00", "Pharmacy cold & flu meds", "MedPlus Pharmacy", None, "healthcare"),
    ]
    tx_refs = []
    for d_ago, hr, amt, desc, mname, mid, cat in cust1_expenses:
        if mid == m1.id:
            tx, _ = transfer_wallet_to_wallet(
                sender_wallet_id=w_cust1.id, recipient_wallet_id=w_merch1.id,
                amount=amt, description=desc, tx_type="merchant_pay", merchant_id=m1.id,
                category_slug=cat, created_at=days_ago(d_ago, hr),
            )
        elif mid == m2.id:
            tx, _ = transfer_wallet_to_wallet(
                sender_wallet_id=w_cust1.id, recipient_wallet_id=w_merch2.id,
                amount=amt, description=desc, tx_type="merchant_pay", merchant_id=m2.id,
                category_slug=cat, created_at=days_ago(d_ago, hr),
            )
        else:
            tx = post_wallet_transaction(
                wallet_id=w_cust1.id, direction="debit", tx_type="merchant_pay",
                amount=amt, item_description=desc, merchant_name=mname,
                category_slug=cat, created_at=days_ago(d_ago, hr), create_notification=False,
            )
        tx_refs.append(tx)

    # Unusual spike to trigger AI Fraud / Unusual Spending Detection organically
    anomaly_tx = post_wallet_transaction(
        wallet_id=w_cust1.id, direction="debit", tx_type="merchant_pay",
        amount="9800.00", item_description="Late-night electronics gadget order (Demo Alert)",
        merchant_name="GadgetZone Express", category_slug="shopping",
        created_at=days_ago(1, 23), create_notification=True,
    )
    tx_refs.append(anomaly_tx)

    # Cust2 transactions for ML training diversity & merchant repeat stats
    for d_ago, amt, desc, mid, cat in [
        (35, "1200.00", "Artisan coffee beans & groceries", m1.id, "food"),
        (21, "950.00", "Organic snacks & cold brew", m1.id, "food"),
        (10, "1800.00", "Design workshop pass", m2.id, "shopping"),
        (5, "450.00", "Morning cab commute", None, "travel"),
        (3, "720.00", "Dental checkup pharmacy", None, "healthcare"),
    ]:
        if mid:
            rw = w_merch1 if mid == m1.id else w_merch2
            transfer_wallet_to_wallet(
                sender_wallet_id=w_cust2.id, recipient_wallet_id=rw.id,
                amount=amt, description=desc, tx_type="merchant_pay", merchant_id=mid,
                category_slug=cat, created_at=days_ago(d_ago, 14),
            )
        else:
            post_wallet_transaction(
                wallet_id=w_cust2.id, direction="debit", tx_type="merchant_pay",
                amount=amt, item_description=desc, merchant_name="City Partner",
                category_slug=cat, created_at=days_ago(d_ago, 14), create_notification=False,
            )

    # Add Money Memory notes
    if tx_refs:
        db.session.add(ExpenseNote(transaction_id=tx_refs[0].id, user_id=cust1.id, note_text="Monthly pantry restock with roommates", tags="groceries,home"))
        db.session.add(ExpenseNote(transaction_id=tx_refs[-2].id, user_id=cust1.id, note_text="Team celebratory lunch after sprint", tags="work,food"))

    # 5. Merchant Payouts & Payment Requests (Module F)
    db.session.add(
        PaymentRequest(
            merchant_id=m1.id, customer_email="customer@payflow.demo",
            title="Weekend Grocery Combo Box", amount=Decimal("899.00"),
            payment_link_demo="/portal?pay_request=DEMO-REQ-1",
            qr_payload=f"PAYFLOW-DEMO://pay?merchant={m1.merchant_uid}&amount=899.00",
            status="pending",
        )
    )
    db.session.add(
        Payout(
            merchant_id=m1.id, beneficiary_name="Brew & Basket Bank Settlement (Demo)",
            beneficiary_account_demo="HDFC-XXXX-4412", payout_type="merchant_settlement",
            amount=Decimal("4500.00"), status="processed_demo",
        )
    )
    db.session.add(
        Payout(
            merchant_id=m2.id, beneficiary_name="Kiran Rao (Gig Designer)",
            beneficiary_account_demo="ICICI-XXXX-9081", payout_type="gig_payout",
            amount=Decimal("2200.00"), batch_ref="BATCH-SEED-01", status="processed_demo",
        )
    )

    # 6. Savings Goals, Emergency Money Shield, Challenges, Budgets (Module D)
    db.session.add(
        SavingsGoal(
            user_id=cust1.id, name="Emergency Money Shield (3-Month Buffer)", goal_type="emergency_shield",
            target_amount=Decimal("50000.00"), saved_amount=Decimal("18500.00"),
            deadline=date.today() + timedelta(days=180), status="active",
        )
    )
    db.session.add(
        SavingsGoal(
            user_id=cust1.id, name="New Laptop Upgrade Fund", goal_type="standard",
            target_amount=Decimal("40000.00"), saved_amount=Decimal("12000.00"),
            deadline=date.today() + timedelta(days=120), status="active",
        )
    )
    db.session.add(
        SavingChallenge(
            user_id=cust1.id, title="₹50/Day Micro-Save Challenge", cadence="daily_50",
            step_amount=Decimal("50.00"), target_steps=30, completed_steps=14,
            total_saved=Decimal("700.00"), badge_name="Daily Saver Bronze", status="active",
        )
    )
    db.session.add(
        SavingChallenge(
            user_id=cust2.id, title="₹100/Day Streak Challenge", cadence="daily_100",
            step_amount=Decimal("100.00"), target_steps=30, completed_steps=9,
            total_saved=Decimal("900.00"), badge_name="Streak Master Silver", status="active",
        )
    )

    mkey = date.today().strftime("%Y-%m")
    db.session.add(Budget(user_id=cust1.id, category_slug="overall", month_key=mkey, limit_amount=Decimal("20000.00")))
    db.session.add(Budget(user_id=cust1.id, category_slug="food", month_key=mkey, limit_amount=Decimal("5000.00")))
    db.session.add(Budget(user_id=cust1.id, category_slug="shopping", month_key=mkey, limit_amount=Decimal("6000.00")))

    # Subscriptions & Bill Calendar
    db.session.add(
        Subscription(
            user_id=cust1.id, merchant_name="StreamFlix India", category_slug="entertainment",
            amount=Decimal("649.00"), billing_cycle="monthly",
            next_renewal_date=date.today() + timedelta(days=14), is_auto_detected=True,
        )
    )
    db.session.add(
        Subscription(
            user_id=cust1.id, merchant_name="CloudDrive Pro 200GB", category_slug="bills",
            amount=Decimal("130.00"), billing_cycle="monthly",
            next_renewal_date=date.today() + timedelta(days=9), is_auto_detected=False,
        )
    )
    db.session.add(
        BillReminder(
            user_id=cust1.id, biller_name="Electricity Bill", category_slug="bills",
            amount=Decimal("850.00"), due_date=date.today() + timedelta(days=2), status="upcoming",
        )
    )
    db.session.add(
        BillReminder(
            user_id=cust1.id, biller_name="House Rent", category_slug="bills",
            amount=Decimal("8000.00"), due_date=date.today() + timedelta(days=5), status="upcoming",
        )
    )
    db.session.add(
        BillReminder(
            user_id=cust1.id, biller_name="Mobile Recharge", category_slug="bills",
            amount=Decimal("299.00"), due_date=date.today() + timedelta(days=1), status="upcoming",
        )
    )

    # Family Wallet & Split Smart
    fgrp = FamilyGroup(owner_user_id=cust1.id, name="Sharma Household Budget (Demo)", household_budget=Decimal("25000.00"))
    db.session.add(fgrp)
    db.session.flush()
    db.session.add(FamilyMember(group_id=fgrp.id, member_name="Aarav Sharma", member_email=cust1.email, role_label="owner", contribution_amount=Decimal("15000.00")))
    db.session.add(FamilyMember(group_id=fgrp.id, member_name="Meera Sharma", role_label="parent", contribution_amount=Decimal("10000.00")))
    db.session.add(
        SharedExpense(
            group_id=fgrp.id, created_by_user_id=cust1.id, split_group_name="Weekend Coorg Trip",
            title="Homestay & Fuel Split", total_amount=Decimal("4500.00"), paid_by_name="Aarav Sharma",
            participants_json=json.dumps([
                {"name": "Aarav Sharma", "share": 1500.0, "owes_to": None, "settled": True},
                {"name": "Priya Nair", "share": 1500.0, "owes_to": "Aarav Sharma", "settled": False},
                {"name": "Kabir Joshi", "share": 1500.0, "owes_to": "Aarav Sharma", "settled": False},
            ]),
            status="open",
        )
    )

    # 7. Offers & Rewards (Pillars 1 & 3)
    today = date.today()
    db.session.add(
        Offer(
            merchant_id=m1.id, title="Brew & Basket 10% Wallet Cashback (Demo)",
            description="Get 10% demo cashback on grocery & cafe orders above ₹300 via PayFlow Wallet.",
            category_slug="food", discount_label="10% Demo Cashback", min_spend=Decimal("300.00"),
            start_date=today - timedelta(days=5), end_date=today + timedelta(days=45), usage_count=18, is_demo=True,
        )
    )
    db.session.add(
        Offer(
            merchant_id=m2.id, title="CraftGig Shopping Weekend Boost (Demo)",
            description="Earn 2x loyalty points on purchases above ₹500.",
            category_slug="shopping", discount_label="2x Loyalty Pts", min_spend=Decimal("500.00"),
            start_date=today - timedelta(days=2), end_date=today + timedelta(days=30), usage_count=9, is_demo=True,
        )
    )
    db.session.add(
        Offer(
            merchant_id=None, title="Bill Pay Streak ₹50 Bonus (Demo)",
            description="Pay 2 utility bills from your PayFlow Wallet this month to unlock a ₹50 demo reward.",
            category_slug="bills", discount_label="₹50 Demo Bonus", min_spend=Decimal("500.00"),
            start_date=today - timedelta(days=10), end_date=today + timedelta(days=30), usage_count=24, is_demo=True,
        )
    )

    db.session.add(
        Reward(
            user_id=cust1.id, title="Wallet Retention Streak Bonus (Demo)",
            points_value=120, cashback_amount=Decimal("50.00"), source_pillar="pillar_1", status="available",
        )
    )
    db.session.add(
        Reward(
            user_id=cust1.id, title="Emergency Shield Starter Reward (Demo)",
            points_value=80, cashback_amount=Decimal("25.00"), source_pillar="pillar_2", status="available",
        )
    )

    # 8. BFSI Educational Demo Listings (Pillar 2)
    bfsi_items = [
        ("credit", "Low-Utilization Starter Credit Card (Demo Listing)", "Partner Bank Demo",
         "Educational example of an entry-level credit line with zero annual fee and 30-day interest-free grace period.",
         "Illustrative APR: 36% p.a. if revolving | Credit limit varies by bank underwriting", "Educational Demo — Not an approval offer",
         "Demo listing for financial education only. PayFlow AI does not guarantee credit approval or pull credit bureaus."),
        ("credit", "RuPay Wallet-Linked Credit Line Concept (Demo)", "NBFC Partner Demo",
         "Learn how small short-term credit lines work for bill emergencies when repaid within 30 days.",
         "Illustrative Fee: 1.5%–2.5% monthly | Late fee applies on missed due date", "Read terms carefully before borrowing",
         "Educational Demo — Never borrow without checking total repayment cost."),
        ("insurance", "Comprehensive Family Health Shield (Demo)", "CareInsure Demo",
         "Covers hospitalisation, day-care procedures, and preventive checkups so medical bills do not deplete wallet savings.",
         "Illustrative Sum Insured: ₹5 Lakh | Waiting period: 24-36 months for pre-existing", "Indicative Educational Plan",
         "Educational content only — actual policy wording and IRDAI-registered insurer quotes apply."),
        ("insurance", "Wallet Micro-Accident & Transit Cover (Demo)", "SafeGuard Demo",
         "Low-cost annual personal accident cover explained for daily commuters and gig workers.",
         "Illustrative Cover: ₹2 Lakh | Annual demo benchmark: ₹199/year", "Educational Demo Listing",
         "Educational comparison card only — not a live insurance solicitation."),
        ("investment", "Liquid & Overnight Mutual Fund Guide (Demo)", "Mutual Fund Education",
         "Low-duration debt instruments designed for parking short-term surplus cash with high liquidity.",
         "Risk Level: Low-to-Moderate | Subject to market & interest rate risks", "Educational Category Only",
         "No real investment execution is performed. Mutual fund investments are subject to market risks."),
        ("investment", "Nifty 50 Index SIP Learning Track (Demo)", "Index Investing Guide",
         "Understand rupee-cost averaging across India's top 50 listed companies over 5+ year horizons.",
         "Risk Level: High (Equity Market Volatility) | Best for long-term goals", "Educational Category Only",
         "Historical index returns do not guarantee future performance. Educational content only."),
    ]
    for pcat, title, prov, summ, terms, risk, disc in bfsi_items:
        db.session.add(
            BfsiProduct(
                pillar_category=pcat, title=title, provider_label=prov, summary=summ,
                key_terms=terms, risk_or_apr_note=risk, educational_disclaimer=disc, engagement_count=4, is_demo=True,
            )
        )

    # 9. Notifications & Settings
    db.session.add(
        Notification(
            user_id=cust1.id, notif_type="bill", title="Upcoming Bill: Airtel Fiber",
            message="₹1,199 due in 5 days. Keep wallet funded to pay in one tap.",
        )
    )
    db.session.add(
        Notification(
            user_id=cust1.id, notif_type="reward", title="₹50 Demo Cashback Ready to Claim",
            message="Redeem your Wallet Retention Streak Bonus in Rewards.",
        )
    )
    db.session.add(
        SupportTicket(
            user_id=cust1.id, transaction_id=anomaly_tx.id,
            subject="Verify late-night gadget charge (Demo)",
            description="Checking merchant settlement details for GadgetZone Express order.",
            status="investigating",
        )
    )
    for k, v, d in [
        ("demo_mode", "true", "Run simulated OTP, wallet top-ups, and demo payment gateways"),
        ("ai_anomaly_z_threshold", "3.0", "Standard deviation threshold for unusual spending alerts"),
        ("loyalty_points_per_25_inr", "1", "Base loyalty points earned per ₹25 spent at merchants"),
        ("bfsi_educational_mode", "true", "Enforce educational-only disclaimers across BFSI hub"),
    ]:
        db.session.add(PlatformSetting(setting_key=k, setting_value=v, description=d))

    db.session.commit()


def ensure_seeded():
    seed_database(force=False)


if __name__ == "__main__":
    from app import create_app
    app = create_app()
    with app.app_context():
        seed_database(force=True)
        print("PayFlow AI database seeded successfully!")
