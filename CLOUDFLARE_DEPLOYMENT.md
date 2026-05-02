# Vaibgram - Cloudflare Deployment Guide

Complete guide to deploy Vaibgram to Cloudflare for global availability with perfect connectivity for calls and chats.

## Prerequisites

- Cloudflare account (free or paid)
- Node.js and npm installed
- Your domain registered with Cloudflare
- Backend server (Heroku, Railway, Render, or VPS)

## Architecture

```
┌─────────────────────────────────────┐
│     Cloudflare CDN / Workers        │
│  - Static file caching              │
│  - API routing                       │
│  - DDoS protection                   │
│  - Rate limiting                     │
└──────────────┬──────────────────────┘
               │
        ┌──────┴──────┐
        │             │
    ┌───▼────┐   ┌───▼──────┐
    │ Socket │   │ Rest API │
    │  Proxy │   │ Backend  │
    └────────┘   └──────────┘
```

## Step 1: Setup Cloudflare Pages

### Option A: Deploy Frontend to Cloudflare Pages

```bash
# Install Wrangler CLI
npm install -g @cloudflare/wrangler

# Login to Cloudflare
wrangler login

# Create new Pages project
wrangler pages create vaibgram

# Deploy static files
wrangler pages deploy static/
```

### Option B: Deploy via Git Integration

1. Go to Cloudflare Dashboard → Pages
2. Click "Create project" → "Connect to Git"
3. Select your GitHub repository
4. Set build command: `npm run build` (if needed)
5. Set output directory: `static/`
6. Click "Save and deploy"

## Step 2: Setup Cloudflare Workers (for API routing)

### Create Worker

```bash
# Create new worker
wrangler generate vaibgram-worker

# Navigate to directory
cd vaibgram-worker

# Copy the index.js from src/index.js in this repo
cp ../src/index.js ./src/index.js
```

### Configure wrangler.toml

Update your `wrangler.toml`:

```toml
name = "vaibgram-worker"
main = "src/index.js"
compatibility_date = "2024-01-01"

routes = [
  { pattern = "api.example.com/api/*", zone_name = "example.com" },
  { pattern = "api.example.com/socket.io/*", zone_name = "example.com" }
]

[env.production]
vars = { API_ENDPOINT = "https://backend.example.com" }

[build]
command = "npm install"
```

### Deploy Worker

```bash
wrangler deploy
```

## Step 3: Configure DNS and Routing

1. **DNS Records** in Cloudflare Dashboard:

```
Type    Name                    Content              Proxy
CNAME   example.com             your-pages-domain    Proxied
CNAME   api.example.com         your-worker-domain   Proxied
```

2. **Page Rules** (SSL/TLS):
   - Go to SSL/TLS → Enable Full (strict)
   - Add page rule for API: Browser Caching TTL = 1 minute

3. **Security**:
   - Enable WAF (Web Application Firewall)
   - Set rate limiting: 50 requests per 10 seconds per IP
   - Enable Bot Fight Mode

## Step 4: Configure for WebSocket (Socket.IO)

### Important: Socket.IO over Cloudflare

Edit `wrangler.toml` to allow WebSocket:

```toml
[env.production]
route = "example.com/socket.io*"

# Add durable objects for persistent connections
[[durable_objects.bindings]]
name = "SOCKET_NAMESPACE"
class_name = "SocketNamespace"
script_name = "vaibgram-worker"

# Configure limits
limits = {
  cpu_milliseconds = 50000
}
```

### Backend Configuration

Update your FastAPI backend to work with Cloudflare:

```python
# backend/main.py
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://example.com", "https://api.example.com"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Socket.IO with Cloudflare compatibility
socketio_app = SocketIO(
    app,
    cors_allowed_origins="*",
    async_mode="asgi",
    ping_timeout=120,
    ping_interval=60,
    engineio_logger=False,
    socketio_logger=False
)
```

## Step 5: Configure Caching

### Cache Rules in Cloudflare

1. Go to Caching → Cache Rules
2. Create rules for:

```
Static assets (images, CSS, JS):
- Path contains: /static/*
- Browser Cache TTL: 30 days
- Cache Level: Cache Everything

API endpoints:
- Path contains: /api/*
- Browser Cache TTL: 0 (no cache)
- Cache Level: Bypass

Socket.IO:
- Path contains: /socket.io/*
- Browser Cache TTL: 0
- Cache Level: Bypass
```

## Step 6: Performance Optimization

### Cloudflare Settings

1. **Speed**:
   - Enable Rocket Loader
   - Enable Mirage (image optimization)
   - Enable Polish (automatic image compression)

2. **Reliability**:
   - Enable Always Online
   - Set up origin error rate threshold

3. **Performance**:
   - HTTP/3 (QUIC): Enabled
   - HTTP/2: Enabled
   - TLS 1.3: Enabled
   - Minify: JavaScript, CSS, HTML

## Step 7: Monitoring and Analytics

### Setup Monitoring

```bash
# View worker logs
wrangler tail --env production

# Check analytics
wrangler analytics-engine
```

### Cloudflare Dashboard Checks

- Go to Analytics & Logs
- Monitor requests, cache hit ratio, and threats
- Set up alerts for unusual activity

## Step 8: SSL/TLS Certificate

1. Go to SSL/TLS → Edge Certificates
2. Set encryption mode: "Full (strict)"
3. Enable "Always use HTTPS"
4. Enable "Minimum TLS Version 1.2"
5. Enable "Automatic HTTPS Rewrites"

## Step 9: Testing

### Test Connectivity

```bash
# Test API
curl https://api.example.com/api/health

# Test Socket.IO
curl -i -N -H "Connection: Upgrade" \
  -H "Upgrade: websocket" \
  https://api.example.com/socket.io/?EIO=4&transport=websocket

# Test from browser console
// Check connection speed
fetch('https://api.example.com/api/health')
  .then(r => r.json())
  .then(d => console.log('API Response:', d))
```

### Performance Testing

Use tools to test:
- **WebPageTest**: Check load times from different locations
- **GTmetrix**: Analyze performance metrics
- **Lighthouse**: Test accessibility and performance
- **LoadImpact**: Test under load

## Troubleshooting

### Socket.IO Connection Issues

If WebSocket connections fail:

1. Check origin CORS settings
2. Verify WebSocket is not being proxied through cache
3. Use alternate transport (polling):

```javascript
// In static/script.js
const socket = io(undefined, {
  transports: ['websocket', 'polling'],
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  reconnectionAttempts: 5
});
```

### High Latency

- Check from Cloudflare Analytics which region has issues
- Verify backend server is in good location
- Enable Argo Smart Routing (paid feature)

### 422 Errors

Cloudflare sometimes blocks certain request types:
- Update Worker to handle all methods
- Add proper CORS headers
- Disable Bot Fight Mode for API endpoints

## Cost Estimation

| Service | Free Tier | Pricing |
|---------|-----------|---------|
| Pages | ∞ requests | Included |
| Workers | 100,000/day | $0.50/million requests |
| CDN | ∞ bandwidth | Included |
| Analytics | Basic | Paid plans available |

## Security Best Practices

1. **Rate Limiting**:
   - API: 100 requests per minute
   - Socket: 1000 messages per hour

2. **WAF Rules**:
   - Block SQL injection
   - Block XSS attempts
   - Limit API to authenticated users only

3. **Headers**:
   - Content-Security-Policy
   - X-Frame-Options: DENY
   - X-Content-Type-Options: nosniff

## Maintenance

### Regular Tasks

- Monitor Cloudflare logs weekly
- Review security events monthly
- Update Worker code quarterly
- Test failover monthly

### Backup Strategy

- Database backups daily
- Store in AWS S3 or Cloudflare R2
- Test restore procedures monthly

## Advanced: Using Cloudflare R2 for Storage

```python
# Store attachments in R2
import boto3

r2 = boto3.client(
    's3',
    endpoint_url=f'https://{ACCOUNT_ID}.r2.cloudflarestorage.com',
    aws_access_key_id=R2_ACCESS_KEY,
    aws_secret_access_key=R2_SECRET_KEY
)

# Upload file
r2.put_object(
    Bucket='vaibgram-uploads',
    Key=f'attachments/{user_id}/{filename}',
    Body=file_content
)
```

## Support

- Cloudflare Docs: https://developers.cloudflare.com/
- Community: https://community.cloudflare.com/
- Support: https://support.cloudflare.com/

---

**Deployed! Your Vaibgram is now running on Cloudflare with global CDN acceleration! 🚀**
