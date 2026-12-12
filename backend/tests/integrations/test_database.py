from sqlalchemy import create_engine, text
from app.core.config import settings

def test_can_connect_to_test_database():
    engine = create_engine(settings.test_database_url)
    with engine.connect() as conn:
        assert conn.execute(text("SELECT 1")).scalar() == 1