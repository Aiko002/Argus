# Deployment Guide

This guide covers deployment options for the Argus platform across various hosting providers.

## Option 1: Railway

Railway offers one-click deployment with automatic HTTPS and environment management.

### Steps:

1. Create a Railway account at https://railway.app
2. Install Railway CLI:
```bash
npm install -g @railway/cli
```

3. Login and initialize:
```bash
railway login
railway init
```

4. Set environment variables:
```bash
railway variables set JWT_SECRET="your-secret-key"
railway variables set PORT=3001
```

5. Deploy:
```bash
railway up
```

## Option 2: Render

Render provides free hosting for web services with automatic SSL.

### Steps:

1. Create a Render account at https://render.com
2. Click "New +" → "Web Service"
3. Connect your Git repository
4. Configure:
   - **Name**: argus-platform
   - **Environment**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
5. Add environment variables in the Render dashboard
6. Click "Create Web Service"

## Option 3: Heroku

Heroku is a classic PaaS with extensive documentation and add-ons.

### Steps:

1. Install Heroku CLI from https://devcenter.heroku.com/articles/heroku-cli
2. Login:
```bash
heroku login
```

3. Create app:
```bash
heroku create argus-platform
```

4. Set environment variables:
```bash
heroku config:set JWT_SECRET="your-secret-key"
heroku config:set PORT=3001
```

5. Deploy:
```bash
git push heroku main
```

## Option 4: DigitalOcean App Platform

DigitalOcean provides managed container hosting.

### Steps:

1. Create a DigitalOcean account
2. Go to App Platform
3. Click "Create App"
4. Select your repository
5. Configure:
   - **Type**: Web Service
   - **Run Command**: `npm start`
   - **HTTP Port**: 3001
6. Add environment variables
7. Click "Create Resources"

## Option 5: VPS (Ubuntu/Debian)

Deploy on any VPS using PM2 for process management.

### Prerequisites:
- Ubuntu 20.04+ or Debian 10+
- Root or sudo access

### Steps:

1. Install Node.js:
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
```

2. Install PM2:
```bash
sudo npm install -g pm2
```

3. Clone repository:
```bash
git clone <your-repo-url>
cd argus-platform
```

4. Install dependencies:
```bash
npm install
```

5. Create .env file:
```bash
nano .env
```

6. Start with PM2:
```bash
pm2 start server.js --name argus
pm2 save
pm2 startup
```

7. Configure Nginx as reverse proxy:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

8. Enable SSL with Let's Encrypt:
```bash
sudo apt-get install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

## Option 6: Docker

Deploy using Docker containers.

### Create Dockerfile:

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --production

COPY . .

EXPOSE 3001

CMD ["npm", "start"]
```

### Create docker-compose.yml:

```yaml
version: '3.8'
services:
  argus:
    build: .
    ports:
      - "3001:3001"
    environment:
      - JWT_SECRET=${JWT_SECRET}
      - PORT=3001
    restart: unless-stopped
```

### Deploy:

```bash
docker-compose up -d
```

## Environment Variables

All deployment options require these environment variables:

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Server port (default: 3001) |
| `JWT_SECRET` | Yes | Secret key for JWT tokens |
| `EMAIL_USER` | No | Gmail address for notifications |
| `EMAIL_PASS` | No | Gmail app password |

## Database Migration (Production)

For production, replace in-memory storage with a database:

1. **PostgreSQL** (recommended):
```bash
npm install pg
```

2. **MongoDB**:
```bash
npm install mongodb
```

3. Update `server.js` to use database instead of arrays

## SSL/HTTPS

All production deployments should use HTTPS:

- **Railway/Render/Heroku**: Automatic HTTPS
- **VPS**: Use Let's Encrypt (shown above)
- **Docker**: Use Nginx/Traefik reverse proxy

## Monitoring

Set up monitoring for production:

1. **PM2 Monitoring** (VPS):
```bash
pm2 monitor
```

2. **Heroku Logging**:
```bash
heroku logs --tail
```

3. **Third-party**: Consider Datadog, New Relic, or Sentry

## Scaling

For high traffic:

1. Add load balancer
2. Deploy multiple instances
3. Use Redis for session storage
4. Migrate to PostgreSQL/MongoDB
5. Implement caching (Redis/Memcached)

## Troubleshooting

### Port already in use
```bash
# Find process using port
lsof -i :3001
# Kill process
kill -9 <PID>
```

### Permission denied
```bash
# Use sudo or change port to > 1024
PORT=8080 npm start
```

### Module not found
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

## Support

For deployment issues, consult the hosting provider's documentation or contact support.
