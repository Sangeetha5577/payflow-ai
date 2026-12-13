import os
from flask import Flask
from werkzeug.exceptions import HTTPException
from config import Config
from backend.extensions import db
from backend.utils.responses import err


def create_app(config_object=None):
    app = Flask(
        __name__,
        template_folder="templates",
        static_folder="static",
    )
    app.config.from_object(config_object or Config)

    os.makedirs(app.instance_path, exist_ok=True)
    db.init_app(app)

    from backend.routes.pages import pages_bp
    from backend.routes.auth_routes import auth_bp
    from backend.routes.wallet_routes import wallet_bp
    from backend.routes.transaction_routes import tx_bp
    from backend.routes.ai_routes import ai_bp
    from backend.routes.savings_routes import savings_bp
    from backend.routes.bfsi_routes import bfsi_bp
    from backend.routes.merchant_routes import merchant_bp
    from backend.routes.admin_routes import admin_bp
    from backend.routes.notification_routes import notif_bp

    for bp in (
        pages_bp,
        auth_bp,
        wallet_bp,
        tx_bp,
        ai_bp,
        savings_bp,
        bfsi_bp,
        merchant_bp,
        admin_bp,
        notif_bp,
    ):
        app.register_blueprint(bp)

    @app.errorhandler(HTTPException)
    def handle_http_exception(e):
        return err(e.description or "HTTP error", status=e.code or 500, code=e.name.upper().replace(" ", "_"))

    @app.errorhandler(Exception)
    def handle_unexpected_exception(e):
        db.session.rollback()
        return err(f"Internal server error: {str(e)}", status=500, code="INTERNAL_ERROR")

    return app


app = create_app()

if __name__ == "__main__":
    with app.app_context():
        db.create_all()
        from seed import ensure_seeded
        ensure_seeded()
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=True)
