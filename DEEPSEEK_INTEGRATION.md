# Vaibgram - Deep Seek Integration

Deep Seek is an AI-powered message analysis system that protects users from fraud, scams, and malicious content.

## Features

- **Real-time Message Analysis**: Scans messages for suspicious patterns
- **Fraud Detection**: Identifies common scam phrases and phishing attempts
- **Terrorism Prevention**: Detects dangerous content related to violence and extremism
- **Automatic Alerts**: Notifies users when suspicious content is detected
- **Privacy-First**: All analysis happens server-side; user data is never sent to external services

## Auto-Enable for New Users

When users register, Deep Seek is automatically enabled and initializes for their account.

## API Endpoints

```
POST /api/deepseek/analyze
- Analyzes a message and returns threat level

GET /api/deepseek/status
- Returns Deep Seek status for current user

POST /api/deepseek/enable
- Enables Deep Seek protection

POST /api/deepseek/disable
- Disables Deep Seek protection
```

## Threat Levels

- **SAFE**: No suspicious content
- **WARNING**: Suspicious patterns detected
- **CRITICAL**: Dangerous content detected

## Integration

Deep Seek is automatically integrated into:
1. Message sending pipeline
2. Group room messages
3. Private messages
4. File attachments (text analysis)

## Database Schema

```sql
CREATE TABLE deepseek_analysis (
    id INT PRIMARY KEY AUTO_INCREMENT,
    message_id INT NOT NULL,
    threat_level VARCHAR(20),
    keywords LONGTEXT,
    confidence FLOAT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (message_id) REFERENCES messages(id)
);

CREATE TABLE deepseek_settings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL UNIQUE,
    enabled BOOLEAN DEFAULT TRUE,
    sensitivity VARCHAR(20) DEFAULT 'medium',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

## Configuration

```python
# backend/deepseek_config.py
DEEPSEEK_ENABLED = True
DEEPSEEK_AUTO_ENABLE_ON_REGISTER = True
DEEPSEEK_SENSITIVITY = 'medium'  # low, medium, high

FRAUD_KEYWORDS = [
    'выиграл', 'confirm payment', 'urgent action',
    'click here', 'verify account', 'update info',
    # Add more as needed
]

TERRORISM_KEYWORDS = [
    'bomb', 'attack', 'kill', 'destroy',
    # Add more as needed (with caution)
]
```

## Machine Learning

Future enhancements:
- Train custom ML models on fraud patterns
- Integrate with external fraud detection APIs
- Real-time threat intelligence feeds
