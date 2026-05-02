"""
Backend implementation for Deep Seek protection system
"""

from enum import Enum
from typing import List, Optional
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Integer, String, Text, ForeignKey, Float
from sqlalchemy.orm import relationship
from .database import Base


class ThreatLevel(str, Enum):
    SAFE = "safe"
    WARNING = "warning"
    CRITICAL = "critical"


class DeepSeekSetting(Base):
    """User's Deep Seek protection settings"""
    __tablename__ = "deepseek_settings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False, index=True)
    enabled = Column(Boolean, default=True)
    sensitivity = Column(String(20), default="medium")  # low, medium, high
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class MessageAnalysis(Base):
    """Deep Seek analysis results for messages"""
    __tablename__ = "message_analysis"

    id = Column(Integer, primary_key=True, index=True)
    message_id = Column(Integer, ForeignKey("messages.id"), unique=True, nullable=False, index=True)
    threat_level = Column(String(20), default=ThreatLevel.SAFE.value)
    keywords = Column(Text, nullable=True)  # JSON string of detected keywords
    confidence = Column(Float, default=0.0)
    is_flagged = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)


# Predefined threat keywords
FRAUD_KEYWORDS = {
    'ru': [
        'выиграл', 'выигрыш', 'приз', 'бесплатные деньги',
        'подтвердите платеж', 'срочно', 'нажмите здесь',
        'проверьте аккаунт', 'обновите данные', 'пароль',
        'банк просит', 'звоните срочно', 'отправьте деньги',
        'переводы', 'кредит под 0%', 'инвестиция 100%',
        'чудо чай', 'похудеть за день', 'волшебная таблетка'
    ],
    'en': [
        'confirm payment', 'urgent action', 'click here', 'verify account',
        'update information', 'password', 'confirm identity', 'prize money',
        'free money', 'easy money', 'guaranteed return', 'wire transfer',
        'bitcoin', 'send gift card', 'miracle cure', 'lose weight fast'
    ]
}

TERRORISM_KEYWORDS = {
    'ru': [
        'бомба', 'взрыв', 'террор', 'убить', 'атака',
        'оружие', 'взрывчатка', 'боевики'
    ],
    'en': [
        'bomb', 'explosion', 'terror', 'kill', 'attack',
        'weapon', 'explosive', 'jihadist', 'terrorist'
    ]
}


def analyze_message(content: str, language: str = 'en') -> tuple[ThreatLevel, List[str], float]:
    """
    Analyze message for threat content
    Returns: (threat_level, detected_keywords, confidence_score)
    """
    if not content:
        return ThreatLevel.SAFE, [], 0.0

    content_lower = content.lower()
    detected_keywords = []
    threat_score = 0.0

    # Check fraud keywords
    fraud_kw = FRAUD_KEYWORDS.get(language, FRAUD_KEYWORDS['en'])
    for keyword in fraud_kw:
        if keyword in content_lower:
            detected_keywords.append(f"fraud:{keyword}")
            threat_score += 0.15

    # Check terrorism keywords (more strict)
    terrorism_kw = TERRORISM_KEYWORDS.get(language, TERRORISM_KEYWORDS['en'])
    for keyword in terrorism_kw:
        if keyword in content_lower:
            detected_keywords.append(f"terrorism:{keyword}")
            threat_score += 0.35

    # Determine threat level based on score
    if threat_score >= 0.5:
        threat_level = ThreatLevel.CRITICAL
    elif threat_score >= 0.25:
        threat_level = ThreatLevel.WARNING
    else:
        threat_level = ThreatLevel.SAFE

    confidence = min(threat_score, 1.0)
    return threat_level, detected_keywords, confidence
