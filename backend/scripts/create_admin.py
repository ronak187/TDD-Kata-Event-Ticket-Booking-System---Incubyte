import sys

from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models.user import User, UserRole


def main(name: str, email: str, password: str) -> None:
    with SessionLocal() as db:
        db.add(User(name=name, email=email.lower(), password_hash=hash_password(password), role=UserRole.ADMIN))
        db.commit()
    print(f"Admin created: {email}")


if __name__ == "__main__":
    main(*sys.argv[1:4])