const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const nodemailer = require('nodemailer');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'argus-secret-key-change-in-production';

app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// In-memory storage (replace with database in production)
const users = [];
const analyses = [];

// Email transporter configuration
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// User registration
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, name, organization } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' });
    }

    const existingUser = users.find(u => u.email === email);
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = {
      id: users.length + 1,
      email,
      password: hashedPassword,
      name,
      organization,
      createdAt: new Date()
    };

    users.push(user);

    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '24h' });

    res.json({
      token,
      user: { id: user.id, email: user.email, name: user.name, organization: user.organization }
    });
  } catch (error) {
    res.status(500).json({ error: 'Registration failed' });
  }
});

// User login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = users.find(u => u.email === email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '24h' });

    res.json({
      token,
      user: { id: user.id, email: user.email, name: user.name, organization: user.organization }
    });
  } catch (error) {
    res.status(500).json({ error: 'Login failed' });
  }
});

// Mock domain analysis function
function analyzeDomain(domain) {
  const riskLevels = ['Critical', 'High', 'Medium', 'Low'];
  const assetTypes = ['Web Server', 'API Endpoint', 'Cloud Storage', 'Subdomain', 'Email Server', 'CDN', 'Third-party Integration'];
  const riskCategories = ['Technical', 'Informational', 'Human', 'Third-party'];

  const numAssets = Math.floor(Math.random() * 20) + 15;
  const assets = [];

  for (let i = 0; i < numAssets; i++) {
    const riskScore = Math.floor(Math.random() * 100);
    const riskLevel = riskScore >= 80 ? 'Critical' : riskScore >= 60 ? 'High' : riskScore >= 40 ? 'Medium' : 'Low';

    assets.push({
      id: i + 1,
      name: `${assetTypes[Math.floor(Math.random() * assetTypes.length)]} ${i + 1}`,
      type: assetTypes[Math.floor(Math.random() * assetTypes.length)],
      url: `https://${Math.random() > 0.5 ? 'www.' : 'api.'}${domain}/${Math.random().toString(36).substring(7)}`,
      riskScore,
      riskLevel,
      exposure: Math.floor(Math.random() * 100),
      exploitability: Math.floor(Math.random() * 100),
      businessImpact: Math.floor(Math.random() * 100),
      temporalChange: Math.floor(Math.random() * 100),
      category: riskCategories[Math.floor(Math.random() * riskCategories.length)],
      findings: [
        'Outdated TLS version detected',
        'Missing security headers',
        'Exposed sensitive endpoints',
        'Weak authentication mechanisms',
        'Publicly accessible storage'
      ].slice(0, Math.floor(Math.random() * 3) + 1),
      lastUpdated: new Date()
    });
  }

  assets.sort((a, b) => b.riskScore - a.riskScore);

  const overallRiskScore = Math.floor(assets.reduce((sum, asset) => sum + asset.riskScore, 0) / assets.length);

  return {
    domain,
    overallRiskScore,
    overallRiskLevel: overallRiskScore >= 80 ? 'Critical' : overallRiskScore >= 60 ? 'High' : overallRiskScore >= 40 ? 'Medium' : 'Low',
    totalAssets: assets.length,
    criticalAssets: assets.filter(a => a.riskLevel === 'Critical').length,
    highRiskAssets: assets.filter(a => a.riskLevel === 'High').length,
    mediumRiskAssets: assets.filter(a => a.riskLevel === 'Medium').length,
    lowRiskAssets: assets.filter(a => a.riskLevel === 'Low').length,
    assets,
    riskTrend: [
      { date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], score: overallRiskScore - 15 },
      { date: new Date(Date.now() - 23 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], score: overallRiskScore - 12 },
      { date: new Date(Date.now() - 16 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], score: overallRiskScore - 8 },
      { date: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], score: overallRiskScore - 5 },
      { date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], score: overallRiskScore }
    ],
    analyzedAt: new Date()
  };
}

// Domain analysis endpoint
app.post('/api/analyze', authenticateToken, async (req, res) => {
  try {
    const { domain } = req.body;

    if (!domain) {
      return res.status(400).json({ error: 'Domain is required' });
    }

    // Simulate analysis delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    const analysisResult = analyzeDomain(domain);
    analysisResult.userId = req.user.id;
    analysisResult.id = analyses.length + 1;

    analyses.push(analysisResult);

    // Send email notification
    if (process.env.EMAIL_USER) {
      try {
        const user = users.find(u => u.id === req.user.id);
        await transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: user.email,
          subject: `Argus Analysis Complete: ${domain}`,
          html: `
            <h2>Domain Analysis Complete</h2>
            <p>Your analysis for <strong>${domain}</strong> has been completed.</p>
            <h3>Results Summary:</h3>
            <ul>
              <li>Overall Risk Score: <strong>${analysisResult.overallRiskScore}/100</strong></li>
              <li>Risk Level: <strong>${analysisResult.overallRiskLevel}</strong></li>
              <li>Total Assets Discovered: <strong>${analysisResult.totalAssets}</strong></li>
              <li>Critical Assets: <strong>${analysisResult.criticalAssets}</strong></li>
            </ul>
            <p>Log in to your Argus dashboard to view the full report.</p>
          `
        });
      } catch (emailError) {
        console.log('Email notification failed:', emailError.message);
      }
    }

    res.json(analysisResult);
  } catch (error) {
    res.status(500).json({ error: 'Analysis failed' });
  }
});

// Get user's analyses
app.get('/api/analyses', authenticateToken, (req, res) => {
  const userAnalyses = analyses.filter(a => a.userId === req.user.id);
  res.json(userAnalyses);
});

// Get specific analysis
app.get('/api/analyses/:id', authenticateToken, (req, res) => {
  const analysis = analyses.find(a => a.id === parseInt(req.params.id) && a.userId === req.user.id);

  if (!analysis) {
    return res.status(404).json({ error: 'Analysis not found' });
  }

  res.json(analysis);
});

// Export analysis as JSON
app.get('/api/analyses/:id/export', authenticateToken, (req, res) => {
  const analysis = analyses.find(a => a.id === parseInt(req.params.id) && a.userId === req.user.id);

  if (!analysis) {
    return res.status(404).json({ error: 'Analysis not found' });
  }

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', `attachment; filename=argus-analysis-${analysis.domain}-${Date.now()}.json`);
  res.json(analysis);
});

app.listen(PORT, () => {
  console.log(`Argus API server running on port ${PORT}`);
});
