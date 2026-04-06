from sqlalchemy.orm import Session
from app.models.user_models import User
from app.schemas.auth_schema import UserCreate
from app.services.auth_service import get_password_hash, verify_password
from typing import Optional
import uuid

class UserRepository:
    def __init__(self, db: Session):
        self.db = db
    
    def get_user_by_email(self, email: str) -> Optional[User]:
        return self.db.query(User).filter(User.email == email).first()
    
    def get_user_by_id(self, user_id: str) -> Optional[User]:
        return self.db.query(User).filter(User.id == user_id).first()
    
    def create_user(self, user_create: UserCreate) -> User:
        print(f"DEBUG: Creating user with email: {user_create.email}")
        print(f"DEBUG: User create password length: {len(user_create.password)}")
        
        hashed_password = get_password_hash(user_create.password)
        print(f"DEBUG: Hashed password created successfully")
        
        db_user = User(
            id=str(uuid.uuid4()),
            name=user_create.name,
            email=user_create.email,
            hashed_password=hashed_password,
            is_active=True
        )
        self.db.add(db_user)
        self.db.commit()
        self.db.refresh(db_user)
        print(f"DEBUG: User created with ID: {db_user.id}")
        return db_user
    
    def authenticate_user(self, email: str, password: str) -> Optional[User]:
        user = self.get_user_by_email(email)
        if not user:
            return None
        if not verify_password(password, user.hashed_password):
            return None
        return user

# Import verify_password to avoid circular import
from app.services.auth_service import verify_password
