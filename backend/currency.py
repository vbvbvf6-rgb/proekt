"""
Currency and Task system for Vaibgram
Users can earn or buy currency to purchase gifts
"""

from enum import Enum
from datetime import datetime, timedelta
from sqlalchemy import Boolean, Column, DateTime, Integer, String, ForeignKey, Enum as SQLEnum
from sqlalchemy.orm import relationship
from .database import Base


class TaskType(str, Enum):
    """Types of available tasks"""
    SEND_MESSAGES = "send_messages"
    MAKE_CALLS = "make_calls"
    ADD_FRIENDS = "add_friends"


class CurrencyWallet(Base):
    """User's currency balance"""
    __tablename__ = "currency_wallets"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False, index=True)
    balance = Column(Integer, default=0)
    total_earned = Column(Integer, default=0)
    total_spent = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class UserTask(Base):
    """User's task progress"""
    __tablename__ = "user_tasks"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    task_id = Column(Integer, ForeignKey("available_tasks.id"), nullable=False, index=True)
    progress = Column(Integer, default=0)  # Current progress count
    is_completed = Column(Boolean, default=False)
    completed_at = Column(DateTime, nullable=True)
    last_updated = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    available_task = relationship("AvailableTask", back_populates="user_tasks")


class AvailableTask(Base):
    """Available tasks in the system (always 3, never updates)"""
    __tablename__ = "available_tasks"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(100), nullable=False)
    description = Column(String(255), nullable=False)
    task_type = Column(String(50), nullable=False)
    requirement = Column(Integer, nullable=False)  # How many to complete
    reward = Column(Integer, default=10)  # Currency reward
    created_at = Column(DateTime, default=datetime.utcnow)
    is_active = Column(Boolean, default=True)

    user_tasks = relationship("UserTask", back_populates="available_task")


# Predefined tasks (3 permanent tasks)
PERMANENT_TASKS = [
    {
        "id": 1,
        "title": "Отправить 100 сообщений",
        "description": "Отправьте 100 сообщений в чатах",
        "task_type": TaskType.SEND_MESSAGES.value,
        "requirement": 100,
        "reward": 10
    },
    {
        "id": 2,
        "title": "Совершить 10 звонков",
        "description": "Совершите 10 голосовых или видео звонков",
        "task_type": TaskType.MAKE_CALLS.value,
        "requirement": 10,
        "reward": 10
    },
    {
        "id": 3,
        "title": "Добавить 15 друзей",
        "description": "Добавьте 15 контактов в друзья",
        "task_type": TaskType.ADD_FRIENDS.value,
        "requirement": 15,
        "reward": 10
    }
]


class Gift(Base):
    """Available gifts for purchase"""
    __tablename__ = "gifts"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), nullable=False)
    emoji = Column(String(10), nullable=False)
    description = Column(String(200), nullable=False)
    cost = Column(Integer, nullable=False)  # Currency cost
    created_at = Column(DateTime, default=datetime.utcnow)
    is_available = Column(Boolean, default=True)


class GiftTransaction(Base):
    """Record of gift purchases and sends"""
    __tablename__ = "gift_transactions"

    id = Column(Integer, primary_key=True, index=True)
    sender_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    receiver_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    gift_id = Column(Integer, ForeignKey("gifts.id"), nullable=False, index=True)
    amount_paid = Column(Integer, nullable=False)
    message = Column(String(200), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


# Predefined gifts (like Telegram stars)
AVAILABLE_GIFTS = [
    {
        "name": "Rose",
        "emoji": "🌹",
        "description": "A beautiful rose",
        "cost": 2
    },
    {
        "name": "Heart",
        "emoji": "❤️",
        "description": "Red heart",
        "cost": 2
    },
    {
        "name": "Fire",
        "emoji": "🔥",
        "description": "Hot fire",
        "cost": 3
    },
    {
        "name": "Crown",
        "emoji": "👑",
        "description": "Royal crown",
        "cost": 5
    },
    {
        "name": "Diamond",
        "emoji": "💎",
        "description": "Precious diamond",
        "cost": 10
    },
    {
        "name": "Rocket",
        "emoji": "🚀",
        "description": "To the moon!",
        "cost": 15
    },
    {
        "name": "Unicorn",
        "emoji": "🦄",
        "description": "Mythical unicorn",
        "cost": 20
    },
    {
        "name": "Trophy",
        "emoji": "🏆",
        "description": "Winner's trophy",
        "cost": 25
    }
]


def update_task_progress(db, user_id: int, task_type: str, increment: int = 1) -> bool:
    """Update user's task progress"""
    from .models import User
    from sqlalchemy.orm import Session

    user_task = db.query(UserTask).join(AvailableTask).filter(
        UserTask.user_id == user_id,
        AvailableTask.task_type == task_type,
        UserTask.is_completed == False
    ).first()

    if not user_task:
        return False

    user_task.progress += increment
    if user_task.progress >= user_task.available_task.requirement:
        user_task.is_completed = True
        user_task.completed_at = datetime.utcnow()

        # Add currency reward
        wallet = db.query(CurrencyWallet).filter(CurrencyWallet.user_id == user_id).first()
        if wallet:
            reward = user_task.available_task.reward
            wallet.balance += reward
            wallet.total_earned += reward

    db.commit()
    return True


def add_currency(db, user_id: int, amount: int) -> int:
    """Add currency to user's wallet"""
    wallet = db.query(CurrencyWallet).filter(CurrencyWallet.user_id == user_id).first()
    if not wallet:
        wallet = CurrencyWallet(user_id=user_id)
        db.add(wallet)

    wallet.balance += amount
    wallet.total_earned += amount
    db.commit()
    return wallet.balance


def spend_currency(db, user_id: int, amount: int) -> bool:
    """Deduct currency from user's wallet"""
    wallet = db.query(CurrencyWallet).filter(CurrencyWallet.user_id == user_id).first()
    if not wallet or wallet.balance < amount:
        return False

    wallet.balance -= amount
    wallet.total_spent += amount
    db.commit()
    return True


def get_user_balance(db, user_id: int) -> int:
    """Get user's current currency balance"""
    wallet = db.query(CurrencyWallet).filter(CurrencyWallet.user_id == user_id).first()
    return wallet.balance if wallet else 0
