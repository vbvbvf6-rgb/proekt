"""
API routes for currency, tasks, and gifts
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .database import get_db
from .routes import check_auth
from .currency import (
    CurrencyWallet, UserTask, AvailableTask, Gift, GiftTransaction,
    PERMANENT_TASKS, AVAILABLE_GIFTS,
    add_currency, spend_currency, get_user_balance, update_task_progress
)
from .deepseek import DeepSeekSetting, MessageAnalysis, analyze_message


router = APIRouter(prefix="/api", tags=["economy"])


# ==================== Wallet Routes ====================

@router.get("/wallet/balance")
async def get_wallet_balance(session: Session = Depends(get_db), username: str = Depends(check_auth)):
    """Get user's currency balance"""
    from .models import User
    
    user = session.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    wallet = session.query(CurrencyWallet).filter(CurrencyWallet.user_id == user.id).first()
    if not wallet:
        wallet = CurrencyWallet(user_id=user.id)
        session.add(wallet)
        session.commit()
    
    return {
        "balance": wallet.balance,
        "total_earned": wallet.total_earned,
        "total_spent": wallet.total_spent
    }


@router.post("/wallet/buy-currency")
async def buy_currency(amount: int, session: Session = Depends(get_db), username: str = Depends(check_auth)):
    """Buy currency with real money (placeholder)"""
    from .models import User
    
    if amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be positive")
    
    # In production, integrate with payment gateway (Stripe, PayPal, etc.)
    user = session.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # For now, this is a placeholder
    # TODO: Implement payment processing
    new_balance = add_currency(session, user.id, amount)
    
    return {
        "status": "success",
        "message": f"Added {amount} currency",
        "new_balance": new_balance
    }


# ==================== Tasks Routes ====================

@router.get("/tasks")
async def get_user_tasks(session: Session = Depends(get_db), username: str = Depends(check_auth)):
    """Get all tasks and user's progress"""
    from .models import User
    
    user = session.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Initialize tasks if not exist
    existing_tasks = session.query(UserTask).filter(UserTask.user_id == user.id).all()
    if len(existing_tasks) < len(PERMANENT_TASKS):
        available_tasks = session.query(AvailableTask).all()
        if not available_tasks:
            for task_data in PERMANENT_TASKS:
                task = AvailableTask(
                    title=task_data["title"],
                    description=task_data["description"],
                    task_type=task_data["task_type"],
                    requirement=task_data["requirement"],
                    reward=task_data["reward"]
                )
                session.add(task)
            session.commit()
            available_tasks = session.query(AvailableTask).all()
        
        for available_task in available_tasks:
            user_task = session.query(UserTask).filter(
                UserTask.user_id == user.id,
                UserTask.task_id == available_task.id
            ).first()
            if not user_task:
                user_task = UserTask(user_id=user.id, task_id=available_task.id)
                session.add(user_task)
        session.commit()
    
    # Get user's tasks
    user_tasks = session.query(UserTask).join(AvailableTask).filter(
        UserTask.user_id == user.id
    ).all()
    
    tasks_data = []
    for user_task in user_tasks:
        task = user_task.available_task
        progress_percent = int((user_task.progress / task.requirement) * 100)
        
        tasks_data.append({
            "id": user_task.id,
            "title": task.title,
            "description": task.description,
            "type": task.task_type,
            "progress": user_task.progress,
            "requirement": task.requirement,
            "reward": task.reward,
            "progress_percent": progress_percent,
            "is_completed": user_task.is_completed
        })
    
    return {"tasks": tasks_data}


@router.post("/tasks/{task_id}/claim-reward")
async def claim_task_reward(task_id: int, session: Session = Depends(get_db), username: str = Depends(check_auth)):
    """Claim reward for completed task"""
    from .models import User
    
    user = session.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    user_task = session.query(UserTask).filter(
        UserTask.user_id == user.id,
        UserTask.id == task_id,
        UserTask.is_completed == True
    ).first()
    
    if not user_task:
        raise HTTPException(status_code=404, detail="Task not found or not completed")
    
    # Check if already claimed
    if user_task.is_completed and user_task.progress >= user_task.available_task.requirement:
        reward = user_task.available_task.reward
        add_currency(session, user.id, reward)
        
        return {
            "status": "success",
            "message": f"Reward claimed: {reward} currency",
            "reward": reward
        }
    
    raise HTTPException(status_code=400, detail="Task not yet completed")


# ==================== Gifts Routes ====================

@router.get("/gifts")
async def get_gifts(session: Session = Depends(get_db)):
    """Get all available gifts"""
    # Initialize gifts if not exist
    existing_gifts = session.query(Gift).count()
    if existing_gifts == 0:
        for gift_data in AVAILABLE_GIFTS:
            gift = Gift(
                name=gift_data["name"],
                emoji=gift_data["emoji"],
                description=gift_data["description"],
                cost=gift_data["cost"]
            )
            session.add(gift)
        session.commit()
    
    gifts = session.query(Gift).filter(Gift.is_available == True).all()
    
    return {
        "gifts": [
            {
                "id": gift.id,
                "name": gift.name,
                "emoji": gift.emoji,
                "description": gift.description,
                "cost": gift.cost
            }
            for gift in gifts
        ]
    }


@router.post("/gifts/send")
async def send_gift(gift_id: int, receiver_username: str, message: str = None, 
                   session: Session = Depends(get_db), username: str = Depends(check_auth)):
    """Send a gift to another user"""
    from .models import User
    
    sender = session.query(User).filter(User.username == username).first()
    if not sender:
        raise HTTPException(status_code=404, detail="Sender not found")
    
    receiver = session.query(User).filter(User.username == receiver_username).first()
    if not receiver:
        raise HTTPException(status_code=404, detail="Receiver not found")
    
    gift = session.query(Gift).filter(Gift.id == gift_id).first()
    if not gift:
        raise HTTPException(status_code=404, detail="Gift not found")
    
    # Check balance
    if not spend_currency(session, sender.id, gift.cost):
        raise HTTPException(status_code=400, detail="Insufficient balance")
    
    # Record transaction
    transaction = GiftTransaction(
        sender_id=sender.id,
        receiver_id=receiver.id,
        gift_id=gift.id,
        amount_paid=gift.cost,
        message=message
    )
    session.add(transaction)
    session.commit()
    
    return {
        "status": "success",
        "message": f"Gift {gift.emoji} sent to {receiver_username}",
        "gift": gift.name,
        "cost": gift.cost
    }


# ==================== Deep Seek Routes ====================

@router.get("/deepseek/status")
async def get_deepseek_status(session: Session = Depends(get_db), username: str = Depends(check_auth)):
    """Get Deep Seek protection status"""
    from .models import User
    
    user = session.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    settings = session.query(DeepSeekSetting).filter(DeepSeekSetting.user_id == user.id).first()
    if not settings:
        settings = DeepSeekSetting(user_id=user.id)
        session.add(settings)
        session.commit()
    
    return {
        "enabled": settings.enabled,
        "sensitivity": settings.sensitivity
    }


@router.post("/deepseek/toggle")
async def toggle_deepseek(enabled: bool, session: Session = Depends(get_db), username: str = Depends(check_auth)):
    """Toggle Deep Seek protection"""
    from .models import User
    
    user = session.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    settings = session.query(DeepSeekSetting).filter(DeepSeekSetting.user_id == user.id).first()
    if not settings:
        settings = DeepSeekSetting(user_id=user.id, enabled=enabled)
        session.add(settings)
    else:
        settings.enabled = enabled
    
    session.commit()
    
    return {
        "status": "success",
        "enabled": settings.enabled
    }


@router.post("/deepseek/analyze")
async def analyze_text(text: str, session: Session = Depends(get_db), username: str = Depends(check_auth)):
    """Analyze text for suspicious content"""
    threat_level, keywords, confidence = analyze_message(text, language='en')
    
    return {
        "threat_level": threat_level.value,
        "keywords": keywords,
        "confidence": confidence,
        "is_safe": threat_level.value == "safe"
    }
