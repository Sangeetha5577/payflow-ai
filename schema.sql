-- PayFlow AI - MySQL 8.0+ Relational Database Schema
-- Ledger-backed digital wallet, AI money intelligence, BFSI discovery, and Merchant ecosystem.

CREATE DATABASE IF NOT EXISTS payflow_ai CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE payflow_ai;

CREATE TABLE roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(32) NOT NULL UNIQUE,
    description VARCHAR(255) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    public_id VARCHAR(36) NOT NULL UNIQUE,
    role_id INT NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    mobile VARCHAR(20) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_role (role_id),
    CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id)
) ENGINE=InnoDB;

CREATE TABLE user_profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    avatar_url VARCHAR(255) NULL,
    city VARCHAR(80) NULL,
    occupation VARCHAR(80) NULL,
    monthly_income_estimate DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    primary_goal VARCHAR(160) NULL,
    spending_preference VARCHAR(160) NULL,
    preferred_currency VARCHAR(8) NOT NULL DEFAULT 'INR',
    notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    two_factor_demo_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_profiles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE login_sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    session_uid VARCHAR(64) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    device_info VARCHAR(160) NOT NULL,
    ip_address VARCHAR(64) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    login_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_seen_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_login_sessions_user (user_id),
    CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE otp_verifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    target VARCHAR(160) NOT NULL,
    purpose VARCHAR(40) NOT NULL,
    otp_code VARCHAR(12) NOT NULL,
    is_demo_simulated BOOLEAN NOT NULL DEFAULT TRUE,
    is_used BOOLEAN NOT NULL DEFAULT FALSE,
    expires_at DATETIME NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_otp_target (target),
    CONSTRAINT fk_otp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE wallets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    wallet_uid VARCHAR(36) NOT NULL UNIQUE,
    user_id INT NOT NULL UNIQUE,
    wallet_type VARCHAR(24) NOT NULL DEFAULT 'customer',
    currency VARCHAR(8) NOT NULL DEFAULT 'INR',
    status VARCHAR(24) NOT NULL DEFAULT 'active',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_wallets_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE transaction_categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(40) NOT NULL UNIQUE,
    name VARCHAR(60) NOT NULL,
    icon VARCHAR(40) NOT NULL DEFAULT 'tag',
    color VARCHAR(16) NOT NULL DEFAULT '#00BAF2'
) ENGINE=InnoDB;

CREATE TABLE merchants (
    id INT AUTO_INCREMENT PRIMARY KEY,
    merchant_uid VARCHAR(36) NOT NULL UNIQUE,
    user_id INT NOT NULL UNIQUE,
    business_name VARCHAR(140) NOT NULL,
    business_category VARCHAR(60) NOT NULL,
    platform_type VARCHAR(40) NOT NULL DEFAULT 'retail', -- retail, creator, gig, enterprise
    verification_status VARCHAR(32) NOT NULL DEFAULT 'demo_pending',
    upi_handle_demo VARCHAR(100) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_merchants_category (business_category),
    CONSTRAINT fk_merchants_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE merchant_profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    merchant_id INT NOT NULL UNIQUE,
    owner_name VARCHAR(120) NOT NULL,
    contact_email VARCHAR(160) NOT NULL,
    contact_mobile VARCHAR(20) NOT NULL,
    address VARCHAR(255) NOT NULL,
    gst_demo_ref VARCHAR(40) NULL,
    settlement_cycle VARCHAR(32) NOT NULL DEFAULT 'T+1 Demo',
    CONSTRAINT fk_mprofiles_merchant FOREIGN KEY (merchant_id) REFERENCES merchants(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tx_uid VARCHAR(36) NOT NULL UNIQUE,
    idempotency_key VARCHAR(80) NULL UNIQUE,
    wallet_id INT NOT NULL,
    counterparty_wallet_id INT NULL,
    merchant_id INT NULL,
    category_id INT NULL,
    tx_type VARCHAR(24) NOT NULL, -- add_money, send, receive, merchant_pay, refund, challenge_save, payout
    direction VARCHAR(10) NOT NULL, -- credit, debit
    amount DECIMAL(15, 2) NOT NULL,
    balance_after DECIMAL(15, 2) NOT NULL,
    payment_method VARCHAR(40) NOT NULL DEFAULT 'PayFlow Wallet (Demo)',
    merchant_name VARCHAR(140) NULL,
    item_description VARCHAR(255) NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'completed', -- pending, completed, failed, refunded, flagged
    is_flagged BOOLEAN NOT NULL DEFAULT FALSE,
    is_demo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_tx_wallet_date (wallet_id, created_at),
    INDEX idx_tx_merchant (merchant_id),
    INDEX idx_tx_category (category_id),
    CONSTRAINT chk_tx_amount_pos CHECK (amount > 0),
    CONSTRAINT fk_tx_wallet FOREIGN KEY (wallet_id) REFERENCES wallets(id),
    CONSTRAINT fk_tx_cp_wallet FOREIGN KEY (counterparty_wallet_id) REFERENCES wallets(id),
    CONSTRAINT fk_tx_merchant FOREIGN KEY (merchant_id) REFERENCES merchants(id),
    CONSTRAINT fk_tx_category FOREIGN KEY (category_id) REFERENCES transaction_categories(id)
) ENGINE=InnoDB;

CREATE TABLE wallet_ledger (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ledger_uid VARCHAR(36) NOT NULL UNIQUE,
    wallet_id INT NOT NULL,
    transaction_id INT NOT NULL,
    entry_type VARCHAR(10) NOT NULL, -- credit, debit
    amount DECIMAL(15, 2) NOT NULL,
    running_balance DECIMAL(15, 2) NOT NULL,
    narration VARCHAR(255) NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'posted',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_ledger_wallet_created (wallet_id, created_at),
    CONSTRAINT chk_ledger_amount_pos CHECK (amount > 0),
    CONSTRAINT fk_ledger_wallet FOREIGN KEY (wallet_id) REFERENCES wallets(id),
    CONSTRAINT fk_ledger_tx FOREIGN KEY (transaction_id) REFERENCES transactions(id)
) ENGINE=InnoDB;

CREATE TABLE payment_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    request_uid VARCHAR(36) NOT NULL UNIQUE,
    merchant_id INT NOT NULL,
    customer_email VARCHAR(160) NULL,
    title VARCHAR(140) NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    payment_link_demo VARCHAR(255) NOT NULL,
    qr_payload VARCHAR(255) NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'pending', -- pending, paid, expired
    paid_tx_id INT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_preq_merchant FOREIGN KEY (merchant_id) REFERENCES merchants(id) ON DELETE CASCADE,
    CONSTRAINT fk_preq_tx FOREIGN KEY (paid_tx_id) REFERENCES transactions(id)
) ENGINE=InnoDB;

CREATE TABLE payouts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    payout_uid VARCHAR(36) NOT NULL UNIQUE,
    merchant_id INT NOT NULL,
    beneficiary_name VARCHAR(120) NOT NULL,
    beneficiary_account_demo VARCHAR(80) NOT NULL,
    payout_type VARCHAR(32) NOT NULL DEFAULT 'merchant_settlement', -- merchant_settlement, creator_payout, gig_payout, vendor_bulk
    amount DECIMAL(15, 2) NOT NULL,
    batch_ref VARCHAR(64) NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'processed_demo',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_payouts_merchant (merchant_id),
    CONSTRAINT fk_payouts_merchant FOREIGN KEY (merchant_id) REFERENCES merchants(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE refunds (
    id INT AUTO_INCREMENT PRIMARY KEY,
    refund_uid VARCHAR(36) NOT NULL UNIQUE,
    original_tx_id INT NOT NULL,
    wallet_id INT NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    reason VARCHAR(255) NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'completed', -- requested, approved, completed, rejected
    refund_tx_id INT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_refund_orig_tx FOREIGN KEY (original_tx_id) REFERENCES transactions(id),
    CONSTRAINT fk_refund_wallet FOREIGN KEY (wallet_id) REFERENCES wallets(id),
    CONSTRAINT fk_refund_tx FOREIGN KEY (refund_tx_id) REFERENCES transactions(id)
) ENGINE=InnoDB;

CREATE TABLE savings_goals (
    id INT AUTO_INCREMENT PRIMARY KEY,
    goal_uid VARCHAR(36) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    name VARCHAR(120) NOT NULL,
    goal_type VARCHAR(32) NOT NULL DEFAULT 'standard', -- standard, emergency_shield
    target_amount DECIMAL(15, 2) NOT NULL,
    saved_amount DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    deadline DATE NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'active', -- active, completed
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_goals_user (user_id),
    CONSTRAINT fk_goals_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE saving_challenges (
    id INT AUTO_INCREMENT PRIMARY KEY,
    challenge_uid VARCHAR(36) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    title VARCHAR(120) NOT NULL,
    cadence VARCHAR(24) NOT NULL, -- daily_50, daily_100, weekly, custom
    step_amount DECIMAL(15, 2) NOT NULL,
    target_steps INT NOT NULL DEFAULT 30,
    completed_steps INT NOT NULL DEFAULT 0,
    total_saved DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    badge_name VARCHAR(80) NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'active',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_challenges_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE budgets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    category_slug VARCHAR(40) NOT NULL, -- 'overall' or category slug
    month_key VARCHAR(7) NOT NULL, -- YYYY-MM
    limit_amount DECIMAL(15, 2) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_budget_user_cat_month (user_id, category_slug, month_key),
    CONSTRAINT fk_budgets_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE subscriptions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sub_uid VARCHAR(36) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    merchant_name VARCHAR(120) NOT NULL,
    category_slug VARCHAR(40) NOT NULL DEFAULT 'entertainment',
    amount DECIMAL(15, 2) NOT NULL,
    billing_cycle VARCHAR(20) NOT NULL DEFAULT 'monthly', -- monthly, annual, weekly
    next_renewal_date DATE NOT NULL,
    is_auto_detected BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(24) NOT NULL DEFAULT 'active', -- active, cancel_reminded, cancelled
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_subs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE bill_reminders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    bill_uid VARCHAR(36) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    biller_name VARCHAR(120) NOT NULL,
    category_slug VARCHAR(40) NOT NULL DEFAULT 'bills',
    amount DECIMAL(15, 2) NOT NULL,
    due_date DATE NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'upcoming', -- upcoming, paid, overdue
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_bills_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE family_groups (
    id INT AUTO_INCREMENT PRIMARY KEY,
    group_uid VARCHAR(36) NOT NULL UNIQUE,
    owner_user_id INT NOT NULL,
    name VARCHAR(120) NOT NULL,
    household_budget DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_family_owner FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE family_members (
    id INT AUTO_INCREMENT PRIMARY KEY,
    group_id INT NOT NULL,
    member_name VARCHAR(120) NOT NULL,
    member_email VARCHAR(160) NULL,
    role_label VARCHAR(40) NOT NULL DEFAULT 'member',
    contribution_amount DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    can_view_details BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT fk_fmember_group FOREIGN KEY (group_id) REFERENCES family_groups(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE shared_expenses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    expense_uid VARCHAR(36) NOT NULL UNIQUE,
    group_id INT NULL,
    created_by_user_id INT NOT NULL,
    split_group_name VARCHAR(120) NOT NULL,
    title VARCHAR(160) NOT NULL,
    total_amount DECIMAL(15, 2) NOT NULL,
    paid_by_name VARCHAR(120) NOT NULL,
    participants_json TEXT NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'open', -- open, settled
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_shared_group FOREIGN KEY (group_id) REFERENCES family_groups(id) ON DELETE SET NULL,
    CONSTRAINT fk_shared_user FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE expense_notes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    transaction_id INT NOT NULL,
    user_id INT NOT NULL,
    note_text VARCHAR(500) NOT NULL,
    tags VARCHAR(120) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notes_tx FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE,
    CONSTRAINT fk_notes_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE loyalty_accounts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    merchant_id INT NOT NULL,
    points_balance INT NOT NULL DEFAULT 0,
    stamps_count INT NOT NULL DEFAULT 0,
    tier VARCHAR(24) NOT NULL DEFAULT 'Silver',
    UNIQUE KEY uq_loyalty_user_merchant (user_id, merchant_id),
    CONSTRAINT fk_loy_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_loy_merchant FOREIGN KEY (merchant_id) REFERENCES merchants(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE loyalty_transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    loyalty_account_id INT NOT NULL,
    tx_type VARCHAR(20) NOT NULL, -- earn, redeem
    points INT NOT NULL,
    stamps INT NOT NULL DEFAULT 0,
    description VARCHAR(200) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_loytx_acc FOREIGN KEY (loyalty_account_id) REFERENCES loyalty_accounts(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE offers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    offer_uid VARCHAR(36) NOT NULL UNIQUE,
    merchant_id INT NULL,
    title VARCHAR(140) NOT NULL,
    description VARCHAR(255) NOT NULL,
    category_slug VARCHAR(40) NOT NULL DEFAULT 'all',
    discount_label VARCHAR(40) NOT NULL,
    min_spend DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    usage_count INT NOT NULL DEFAULT 0,
    is_demo BOOLEAN NOT NULL DEFAULT TRUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT fk_offers_merchant FOREIGN KEY (merchant_id) REFERENCES merchants(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE rewards (
    id INT AUTO_INCREMENT PRIMARY KEY,
    reward_uid VARCHAR(36) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    title VARCHAR(140) NOT NULL,
    points_value INT NOT NULL DEFAULT 0,
    cashback_amount DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    source_pillar VARCHAR(40) NOT NULL DEFAULT 'pillar_1',
    status VARCHAR(24) NOT NULL DEFAULT 'available', -- available, redeemed
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_rewards_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    notif_type VARCHAR(32) NOT NULL, -- payment, bill, savings, reward, security
    title VARCHAR(140) NOT NULL,
    message VARCHAR(300) NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_notif_user_read (user_id, is_read),
    CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE fraud_alerts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    alert_uid VARCHAR(36) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    transaction_id INT NOT NULL,
    risk_score INT NOT NULL,
    risk_level VARCHAR(16) NOT NULL, -- low, medium, high
    reason VARCHAR(255) NOT NULL,
    detection_method VARCHAR(60) NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'open', -- open, confirmed_safe, reported_fraud
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_fraud_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_fraud_tx FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE support_tickets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ticket_uid VARCHAR(36) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    transaction_id INT NULL,
    subject VARCHAR(160) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'open', -- open, investigating, resolved
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ticket_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_ticket_tx FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE bfsi_products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_uid VARCHAR(36) NOT NULL UNIQUE,
    pillar_category VARCHAR(32) NOT NULL, -- credit, insurance, investment
    title VARCHAR(140) NOT NULL,
    provider_label VARCHAR(120) NOT NULL,
    summary VARCHAR(255) NOT NULL,
    key_terms VARCHAR(255) NOT NULL,
    risk_or_apr_note VARCHAR(120) NOT NULL,
    educational_disclaimer VARCHAR(255) NOT NULL,
    engagement_count INT NOT NULL DEFAULT 0,
    is_demo BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

CREATE TABLE financial_insights (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    insight_type VARCHAR(40) NOT NULL,
    title VARCHAR(140) NOT NULL,
    body VARCHAR(400) NOT NULL,
    source_engine VARCHAR(40) NOT NULL DEFAULT 'rule_based',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_insights_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE ai_predictions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    model_name VARCHAR(80) NOT NULL,
    prediction_type VARCHAR(40) NOT NULL,
    predicted_value DECIMAL(15, 2) NOT NULL,
    method_used VARCHAR(60) NOT NULL, -- ml_linear_regression, ml_isolation_forest, rule_based
    confidence_note VARCHAR(160) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pred_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE platform_settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    setting_key VARCHAR(80) NOT NULL UNIQUE,
    setting_value VARCHAR(255) NOT NULL,
    description VARCHAR(255) NOT NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE admin_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    admin_user_id INT NOT NULL,
    action VARCHAR(120) NOT NULL,
    target_type VARCHAR(60) NOT NULL,
    target_id VARCHAR(64) NOT NULL,
    details VARCHAR(255) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_admlog_user FOREIGN KEY (admin_user_id) REFERENCES users(id)
) ENGINE=InnoDB;
