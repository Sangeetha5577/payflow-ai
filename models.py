import uuid
from datetime import datetime, timezone
from decimal import Decimal
from backend.extensions import db


def utcnow():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def new_uid(prefix=""):
    raw = str(uuid.uuid4())
    return f"{prefix}{raw}" if prefix else raw


class Role(db.Model):
    __tablename__ = "roles"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(32), unique=True, nullable=False)
    description = db.Column(db.String(255), nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)


class User(db.Model):
    __tablename__ = "users"
    id = db.Column(db.Integer, primary_key=True)
    public_id = db.Column(db.String(36), unique=True, nullable=False, default=lambda: new_uid("usr-"))
    role_id = db.Column(db.Integer, db.ForeignKey("roles.id"), nullable=False, index=True)
    full_name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(160), unique=True, nullable=False)
    mobile = db.Column(db.String(20), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    is_verified = db.Column(db.Boolean, nullable=False, default=False)
    onboarding_completed = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    role = db.relationship("Role", lazy="joined")
    profile = db.relationship("UserProfile", uselist=False, back_populates="user", cascade="all, delete-orphan")
    wallet = db.relationship("Wallet", uselist=False, back_populates="user", cascade="all, delete-orphan")
    merchant = db.relationship("Merchant", uselist=False, back_populates="user", cascade="all, delete-orphan")


class UserProfile(db.Model):
    __tablename__ = "user_profiles"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    avatar_url = db.Column(db.String(255), nullable=True)
    city = db.Column(db.String(80), nullable=True)
    occupation = db.Column(db.String(80), nullable=True)
    monthly_income_estimate = db.Column(db.Numeric(15, 2), nullable=False, default=Decimal("0.00"))
    primary_goal = db.Column(db.String(160), nullable=True)
    spending_preference = db.Column(db.String(160), nullable=True)
    preferred_currency = db.Column(db.String(8), nullable=False, default="INR")
    notifications_enabled = db.Column(db.Boolean, nullable=False, default=True)
    two_factor_demo_enabled = db.Column(db.Boolean, nullable=False, default=True)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    user = db.relationship("User", back_populates="profile")


class LoginSession(db.Model):
    __tablename__ = "login_sessions"
    id = db.Column(db.Integer, primary_key=True)
    session_uid = db.Column(db.String(64), unique=True, nullable=False, default=lambda: new_uid("sess-"))
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    device_info = db.Column(db.String(160), nullable=False)
    ip_address = db.Column(db.String(64), nullable=False)
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    login_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    last_seen_at = db.Column(db.DateTime, nullable=False, default=utcnow)


class OtpVerification(db.Model):
    __tablename__ = "otp_verifications"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    target = db.Column(db.String(160), nullable=False, index=True)
    purpose = db.Column(db.String(40), nullable=False)
    otp_code = db.Column(db.String(12), nullable=False)
    is_demo_simulated = db.Column(db.Boolean, nullable=False, default=True)
    is_used = db.Column(db.Boolean, nullable=False, default=False)
    expires_at = db.Column(db.DateTime, nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)


class Wallet(db.Model):
    __tablename__ = "wallets"
    id = db.Column(db.Integer, primary_key=True)
    wallet_uid = db.Column(db.String(36), unique=True, nullable=False, default=lambda: new_uid("wal-"))
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    wallet_type = db.Column(db.String(24), nullable=False, default="customer")
    currency = db.Column(db.String(8), nullable=False, default="INR")
    status = db.Column(db.String(24), nullable=False, default="active")
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    user = db.relationship("User", back_populates="wallet")


class TransactionCategory(db.Model):
    __tablename__ = "transaction_categories"
    id = db.Column(db.Integer, primary_key=True)
    slug = db.Column(db.String(40), unique=True, nullable=False)
    name = db.Column(db.String(60), nullable=False)
    icon = db.Column(db.String(40), nullable=False, default="tag")
    color = db.Column(db.String(16), nullable=False, default="#00BAF2")


class Merchant(db.Model):
    __tablename__ = "merchants"
    id = db.Column(db.Integer, primary_key=True)
    merchant_uid = db.Column(db.String(36), unique=True, nullable=False, default=lambda: new_uid("mrc-"))
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    business_name = db.Column(db.String(140), nullable=False)
    business_category = db.Column(db.String(60), nullable=False, index=True)
    platform_type = db.Column(db.String(40), nullable=False, default="retail")
    verification_status = db.Column(db.String(32), nullable=False, default="demo_pending")
    upi_handle_demo = db.Column(db.String(100), nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    user = db.relationship("User", back_populates="merchant")
    profile = db.relationship("MerchantProfile", uselist=False, back_populates="merchant", cascade="all, delete-orphan")


class MerchantProfile(db.Model):
    __tablename__ = "merchant_profiles"
    id = db.Column(db.Integer, primary_key=True)
    merchant_id = db.Column(db.Integer, db.ForeignKey("merchants.id", ondelete="CASCADE"), unique=True, nullable=False)
    owner_name = db.Column(db.String(120), nullable=False)
    contact_email = db.Column(db.String(160), nullable=False)
    contact_mobile = db.Column(db.String(20), nullable=False)
    address = db.Column(db.String(255), nullable=False)
    gst_demo_ref = db.Column(db.String(40), nullable=True)
    settlement_cycle = db.Column(db.String(32), nullable=False, default="T+1 Demo")

    merchant = db.relationship("Merchant", back_populates="profile")


class Transaction(db.Model):
    __tablename__ = "transactions"
    __table_args__ = (
        db.Index("idx_tx_wallet_date", "wallet_id", "created_at"),
        db.CheckConstraint("amount > 0", name="chk_tx_amount_pos"),
    )
    id = db.Column(db.Integer, primary_key=True)
    tx_uid = db.Column(db.String(36), unique=True, nullable=False, default=lambda: new_uid("TXN-"))
    idempotency_key = db.Column(db.String(80), unique=True, nullable=True)
    wallet_id = db.Column(db.Integer, db.ForeignKey("wallets.id"), nullable=False)
    counterparty_wallet_id = db.Column(db.Integer, db.ForeignKey("wallets.id"), nullable=True)
    merchant_id = db.Column(db.Integer, db.ForeignKey("merchants.id"), nullable=True, index=True)
    category_id = db.Column(db.Integer, db.ForeignKey("transaction_categories.id"), nullable=True, index=True)
    tx_type = db.Column(db.String(24), nullable=False)
    direction = db.Column(db.String(10), nullable=False)
    amount = db.Column(db.Numeric(15, 2), nullable=False)
    balance_after = db.Column(db.Numeric(15, 2), nullable=False)
    payment_method = db.Column(db.String(40), nullable=False, default="PayFlow Wallet (Demo)")
    merchant_name = db.Column(db.String(140), nullable=True)
    item_description = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(24), nullable=False, default="completed")
    is_flagged = db.Column(db.Boolean, nullable=False, default=False)
    is_demo = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    category = db.relationship("TransactionCategory", lazy="joined")


class WalletLedger(db.Model):
    __tablename__ = "wallet_ledger"
    __table_args__ = (
        db.Index("idx_ledger_wallet_created", "wallet_id", "created_at"),
        db.CheckConstraint("amount > 0", name="chk_ledger_amount_pos"),
    )
    id = db.Column(db.Integer, primary_key=True)
    ledger_uid = db.Column(db.String(36), unique=True, nullable=False, default=lambda: new_uid("LDG-"))
    wallet_id = db.Column(db.Integer, db.ForeignKey("wallets.id"), nullable=False)
    transaction_id = db.Column(db.Integer, db.ForeignKey("transactions.id"), nullable=False)
    entry_type = db.Column(db.String(10), nullable=False)  # credit or debit
    amount = db.Column(db.Numeric(15, 2), nullable=False)
    running_balance = db.Column(db.Numeric(15, 2), nullable=False)
    narration = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(24), nullable=False, default="posted")
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)


class PaymentRequest(db.Model):
    __tablename__ = "payment_requests"
    id = db.Column(db.Integer, primary_key=True)
    request_uid = db.Column(db.String(36), unique=True, nullable=False, default=lambda: new_uid("REQ-"))
    merchant_id = db.Column(db.Integer, db.ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False)
    customer_email = db.Column(db.String(160), nullable=True)
    title = db.Column(db.String(140), nullable=False)
    amount = db.Column(db.Numeric(15, 2), nullable=False)
    payment_link_demo = db.Column(db.String(255), nullable=False)
    qr_payload = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(24), nullable=False, default="pending")
    paid_tx_id = db.Column(db.Integer, db.ForeignKey("transactions.id"), nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)


class Payout(db.Model):
    __tablename__ = "payouts"
    id = db.Column(db.Integer, primary_key=True)
    payout_uid = db.Column(db.String(36), unique=True, nullable=False, default=lambda: new_uid("PYT-"))
    merchant_id = db.Column(db.Integer, db.ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False, index=True)
    beneficiary_name = db.Column(db.String(120), nullable=False)
    beneficiary_account_demo = db.Column(db.String(80), nullable=False)
    payout_type = db.Column(db.String(32), nullable=False, default="merchant_settlement")
    amount = db.Column(db.Numeric(15, 2), nullable=False)
    batch_ref = db.Column(db.String(64), nullable=True)
    status = db.Column(db.String(24), nullable=False, default="processed_demo")
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)


class Refund(db.Model):
    __tablename__ = "refunds"
    id = db.Column(db.Integer, primary_key=True)
    refund_uid = db.Column(db.String(36), unique=True, nullable=False, default=lambda: new_uid("RFD-"))
    original_tx_id = db.Column(db.Integer, db.ForeignKey("transactions.id"), nullable=False)
    wallet_id = db.Column(db.Integer, db.ForeignKey("wallets.id"), nullable=False)
    amount = db.Column(db.Numeric(15, 2), nullable=False)
    reason = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(24), nullable=False, default="completed")
    refund_tx_id = db.Column(db.Integer, db.ForeignKey("transactions.id"), nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)


class SavingsGoal(db.Model):
    __tablename__ = "savings_goals"
    id = db.Column(db.Integer, primary_key=True)
    goal_uid = db.Column(db.String(36), unique=True, nullable=False, default=lambda: new_uid("GOL-"))
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = db.Column(db.String(120), nullable=False)
    goal_type = db.Column(db.String(32), nullable=False, default="standard")
    target_amount = db.Column(db.Numeric(15, 2), nullable=False)
    saved_amount = db.Column(db.Numeric(15, 2), nullable=False, default=Decimal("0.00"))
    deadline = db.Column(db.Date, nullable=True)
    status = db.Column(db.String(24), nullable=False, default="active")
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)


class SavingChallenge(db.Model):
    __tablename__ = "saving_challenges"
    id = db.Column(db.Integer, primary_key=True)
    challenge_uid = db.Column(db.String(36), unique=True, nullable=False, default=lambda: new_uid("CHL-"))
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = db.Column(db.String(120), nullable=False)
    cadence = db.Column(db.String(24), nullable=False)
    step_amount = db.Column(db.Numeric(15, 2), nullable=False)
    target_steps = db.Column(db.Integer, nullable=False, default=30)
    completed_steps = db.Column(db.Integer, nullable=False, default=0)
    total_saved = db.Column(db.Numeric(15, 2), nullable=False, default=Decimal("0.00"))
    badge_name = db.Column(db.String(80), nullable=True)
    status = db.Column(db.String(24), nullable=False, default="active")
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)


class Budget(db.Model):
    __tablename__ = "budgets"
    __table_args__ = (db.UniqueConstraint("user_id", "category_slug", "month_key", name="uq_budget_user_cat_month"),)
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    category_slug = db.Column(db.String(40), nullable=False)
    month_key = db.Column(db.String(7), nullable=False)
    limit_amount = db.Column(db.Numeric(15, 2), nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)


class Subscription(db.Model):
    __tablename__ = "subscriptions"
    id = db.Column(db.Integer, primary_key=True)
    sub_uid = db.Column(db.String(36), unique=True, nullable=False, default=lambda: new_uid("SUB-"))
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    merchant_name = db.Column(db.String(120), nullable=False)
    category_slug = db.Column(db.String(40), nullable=False, default="entertainment")
    amount = db.Column(db.Numeric(15, 2), nullable=False)
    billing_cycle = db.Column(db.String(20), nullable=False, default="monthly")
    next_renewal_date = db.Column(db.Date, nullable=False)
    is_auto_detected = db.Column(db.Boolean, nullable=False, default=False)
    status = db.Column(db.String(24), nullable=False, default="active")
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)


class BillReminder(db.Model):
    __tablename__ = "bill_reminders"
    id = db.Column(db.Integer, primary_key=True)
    bill_uid = db.Column(db.String(36), unique=True, nullable=False, default=lambda: new_uid("BIL-"))
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    biller_name = db.Column(db.String(120), nullable=False)
    category_slug = db.Column(db.String(40), nullable=False, default="bills")
    amount = db.Column(db.Numeric(15, 2), nullable=False)
    due_date = db.Column(db.Date, nullable=False)
    status = db.Column(db.String(24), nullable=False, default="upcoming")
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)


class FamilyGroup(db.Model):
    __tablename__ = "family_groups"
    id = db.Column(db.Integer, primary_key=True)
    group_uid = db.Column(db.String(36), unique=True, nullable=False, default=lambda: new_uid("FAM-"))
    owner_user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name = db.Column(db.String(120), nullable=False)
    household_budget = db.Column(db.Numeric(15, 2), nullable=False, default=Decimal("0.00"))
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    members = db.relationship("FamilyMember", cascade="all, delete-orphan")


class FamilyMember(db.Model):
    __tablename__ = "family_members"
    id = db.Column(db.Integer, primary_key=True)
    group_id = db.Column(db.Integer, db.ForeignKey("family_groups.id", ondelete="CASCADE"), nullable=False)
    member_name = db.Column(db.String(120), nullable=False)
    member_email = db.Column(db.String(160), nullable=True)
    role_label = db.Column(db.String(40), nullable=False, default="member")
    contribution_amount = db.Column(db.Numeric(15, 2), nullable=False, default=Decimal("0.00"))
    can_view_details = db.Column(db.Boolean, nullable=False, default=True)


class SharedExpense(db.Model):
    __tablename__ = "shared_expenses"
    id = db.Column(db.Integer, primary_key=True)
    expense_uid = db.Column(db.String(36), unique=True, nullable=False, default=lambda: new_uid("SPL-"))
    group_id = db.Column(db.Integer, db.ForeignKey("family_groups.id", ondelete="SET NULL"), nullable=True)
    created_by_user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    split_group_name = db.Column(db.String(120), nullable=False)
    title = db.Column(db.String(160), nullable=False)
    total_amount = db.Column(db.Numeric(15, 2), nullable=False)
    paid_by_name = db.Column(db.String(120), nullable=False)
    participants_json = db.Column(db.Text, nullable=False)
    status = db.Column(db.String(24), nullable=False, default="open")
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)


class ExpenseNote(db.Model):
    __tablename__ = "expense_notes"
    id = db.Column(db.Integer, primary_key=True)
    transaction_id = db.Column(db.Integer, db.ForeignKey("transactions.id", ondelete="CASCADE"), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    note_text = db.Column(db.String(500), nullable=False)
    tags = db.Column(db.String(120), nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)


class LoyaltyAccount(db.Model):
    __tablename__ = "loyalty_accounts"
    __table_args__ = (db.UniqueConstraint("user_id", "merchant_id", name="uq_loyalty_user_merchant"),)
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    merchant_id = db.Column(db.Integer, db.ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False)
    points_balance = db.Column(db.Integer, nullable=False, default=0)
    stamps_count = db.Column(db.Integer, nullable=False, default=0)
    tier = db.Column(db.String(24), nullable=False, default="Silver")


class LoyaltyTransaction(db.Model):
    __tablename__ = "loyalty_transactions"
    id = db.Column(db.Integer, primary_key=True)
    loyalty_account_id = db.Column(db.Integer, db.ForeignKey("loyalty_accounts.id", ondelete="CASCADE"), nullable=False)
    tx_type = db.Column(db.String(20), nullable=False)
    points = db.Column(db.Integer, nullable=False)
    stamps = db.Column(db.Integer, nullable=False, default=0)
    description = db.Column(db.String(200), nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)


class Offer(db.Model):
    __tablename__ = "offers"
    id = db.Column(db.Integer, primary_key=True)
    offer_uid = db.Column(db.String(36), unique=True, nullable=False, default=lambda: new_uid("OFR-"))
    merchant_id = db.Column(db.Integer, db.ForeignKey("merchants.id", ondelete="SET NULL"), nullable=True)
    title = db.Column(db.String(140), nullable=False)
    description = db.Column(db.String(255), nullable=False)
    category_slug = db.Column(db.String(40), nullable=False, default="all")
    discount_label = db.Column(db.String(40), nullable=False)
    min_spend = db.Column(db.Numeric(15, 2), nullable=False, default=Decimal("0.00"))
    start_date = db.Column(db.Date, nullable=False)
    end_date = db.Column(db.Date, nullable=False)
    usage_count = db.Column(db.Integer, nullable=False, default=0)
    is_demo = db.Column(db.Boolean, nullable=False, default=True)
    is_active = db.Column(db.Boolean, nullable=False, default=True)


class Reward(db.Model):
    __tablename__ = "rewards"
    id = db.Column(db.Integer, primary_key=True)
    reward_uid = db.Column(db.String(36), unique=True, nullable=False, default=lambda: new_uid("RWD-"))
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = db.Column(db.String(140), nullable=False)
    points_value = db.Column(db.Integer, nullable=False, default=0)
    cashback_amount = db.Column(db.Numeric(15, 2), nullable=False, default=Decimal("0.00"))
    source_pillar = db.Column(db.String(40), nullable=False, default="pillar_1")
    status = db.Column(db.String(24), nullable=False, default="available")
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)


class Notification(db.Model):
    __tablename__ = "notifications"
    __table_args__ = (db.Index("idx_notif_user_read", "user_id", "is_read"),)
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    notif_type = db.Column(db.String(32), nullable=False)
    title = db.Column(db.String(140), nullable=False)
    message = db.Column(db.String(300), nullable=False)
    is_read = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)


class FraudAlert(db.Model):
    __tablename__ = "fraud_alerts"
    id = db.Column(db.Integer, primary_key=True)
    alert_uid = db.Column(db.String(36), unique=True, nullable=False, default=lambda: new_uid("FRD-"))
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    transaction_id = db.Column(db.Integer, db.ForeignKey("transactions.id", ondelete="CASCADE"), nullable=False)
    risk_score = db.Column(db.Integer, nullable=False)
    risk_level = db.Column(db.String(16), nullable=False)
    reason = db.Column(db.String(255), nullable=False)
    detection_method = db.Column(db.String(60), nullable=False)
    status = db.Column(db.String(24), nullable=False, default="open")
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)


class SupportTicket(db.Model):
    __tablename__ = "support_tickets"
    id = db.Column(db.Integer, primary_key=True)
    ticket_uid = db.Column(db.String(36), unique=True, nullable=False, default=lambda: new_uid("TKT-"))
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    transaction_id = db.Column(db.Integer, db.ForeignKey("transactions.id", ondelete="SET NULL"), nullable=True)
    subject = db.Column(db.String(160), nullable=False)
    description = db.Column(db.Text, nullable=False)
    status = db.Column(db.String(24), nullable=False, default="open")
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)


class BfsiProduct(db.Model):
    __tablename__ = "bfsi_products"
    id = db.Column(db.Integer, primary_key=True)
    product_uid = db.Column(db.String(36), unique=True, nullable=False, default=lambda: new_uid("BFS-"))
    pillar_category = db.Column(db.String(32), nullable=False)
    title = db.Column(db.String(140), nullable=False)
    provider_label = db.Column(db.String(120), nullable=False)
    summary = db.Column(db.String(255), nullable=False)
    key_terms = db.Column(db.String(255), nullable=False)
    risk_or_apr_note = db.Column(db.String(120), nullable=False)
    educational_disclaimer = db.Column(db.String(255), nullable=False)
    engagement_count = db.Column(db.Integer, nullable=False, default=0)
    is_demo = db.Column(db.Boolean, nullable=False, default=True)


class FinancialInsight(db.Model):
    __tablename__ = "financial_insights"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    insight_type = db.Column(db.String(40), nullable=False)
    title = db.Column(db.String(140), nullable=False)
    body = db.Column(db.String(400), nullable=False)
    source_engine = db.Column(db.String(40), nullable=False, default="rule_based")
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)


class AiPrediction(db.Model):
    __tablename__ = "ai_predictions"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    model_name = db.Column(db.String(80), nullable=False)
    prediction_type = db.Column(db.String(40), nullable=False)
    predicted_value = db.Column(db.Numeric(15, 2), nullable=False)
    method_used = db.Column(db.String(60), nullable=False)
    confidence_note = db.Column(db.String(160), nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)


class PlatformSetting(db.Model):
    __tablename__ = "platform_settings"
    id = db.Column(db.Integer, primary_key=True)
    setting_key = db.Column(db.String(80), unique=True, nullable=False)
    setting_value = db.Column(db.String(255), nullable=False)
    description = db.Column(db.String(255), nullable=False)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)


class AdminLog(db.Model):
    __tablename__ = "admin_logs"
    id = db.Column(db.Integer, primary_key=True)
    admin_user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    action = db.Column(db.String(120), nullable=False)
    target_type = db.Column(db.String(60), nullable=False)
    target_id = db.Column(db.String(64), nullable=False)
    details = db.Column(db.String(255), nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
