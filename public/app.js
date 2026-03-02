const API_URL = 'http://localhost:3001/api';

let authToken = localStorage.getItem('authToken');
let currentUser = null;

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    if (authToken) {
        checkAuth();
    }

    setupEventListeners();
});

function setupEventListeners() {
    document.getElementById('login-btn').addEventListener('click', () => showAuthModal('login'));
    document.getElementById('signup-btn').addEventListener('click', () => showAuthModal('signup'));
    document.getElementById('dashboard-signup-btn')?.addEventListener('click', () => showAuthModal('signup'));
    document.getElementById('analyze-btn').addEventListener('click', handleAnalyze);

    document.getElementById('domain-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleAnalyze();
        }
    });

    const modal = document.getElementById('auth-modal');
    const closeBtn = modal.querySelector('.modal-close');
    closeBtn.addEventListener('click', () => hideAuthModal());
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            hideAuthModal();
        }
    });
}

function showAuthModal(type) {
    const modal = document.getElementById('auth-modal');
    const content = document.getElementById('auth-content');

    if (type === 'login') {
        content.innerHTML = `
            <form class="auth-form" id="login-form">
                <h2>Welcome Back</h2>
                <p>Sign in to access your risk dashboard</p>
                <div id="auth-error"></div>
                <div class="form-group">
                    <label>Email</label>
                    <input type="email" id="login-email" required>
                </div>
                <div class="form-group">
                    <label>Password</label>
                    <input type="password" id="login-password" required>
                </div>
                <button type="submit" class="btn-primary" style="width: 100%;">Sign In</button>
                <div class="auth-switch">
                    Don't have an account? <button type="button" id="switch-signup">Sign up</button>
                </div>
            </form>
        `;

        document.getElementById('login-form').addEventListener('submit', handleLogin);
        document.getElementById('switch-signup').addEventListener('click', () => showAuthModal('signup'));
    } else {
        content.innerHTML = `
            <form class="auth-form" id="signup-form">
                <h2>Get Started</h2>
                <p>Create your account to analyze your digital footprint</p>
                <div id="auth-error"></div>
                <div class="form-group">
                    <label>Full Name</label>
                    <input type="text" id="signup-name" required>
                </div>
                <div class="form-group">
                    <label>Organization</label>
                    <input type="text" id="signup-org">
                </div>
                <div class="form-group">
                    <label>Email</label>
                    <input type="email" id="signup-email" required>
                </div>
                <div class="form-group">
                    <label>Password</label>
                    <input type="password" id="signup-password" required minlength="6">
                </div>
                <button type="submit" class="btn-primary" style="width: 100%;">Create Account</button>
                <div class="auth-switch">
                    Already have an account? <button type="button" id="switch-login">Sign in</button>
                </div>
            </form>
        `;

        document.getElementById('signup-form').addEventListener('submit', handleSignup);
        document.getElementById('switch-login').addEventListener('click', () => showAuthModal('login'));
    }

    modal.classList.add('active');
}

function hideAuthModal() {
    document.getElementById('auth-modal').classList.remove('active');
}

function showError(message) {
    const errorDiv = document.getElementById('auth-error');
    errorDiv.innerHTML = `<div class="error-message">${message}</div>`;
}

async function handleLogin(e) {
    e.preventDefault();

    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            showError(data.error || 'Login failed');
            return;
        }

        authToken = data.token;
        currentUser = data.user;
        localStorage.setItem('authToken', authToken);

        hideAuthModal();
        showDashboard();
    } catch (error) {
        showError('An error occurred. Please try again.');
    }
}

async function handleSignup(e) {
    e.preventDefault();

    const name = document.getElementById('signup-name').value;
    const organization = document.getElementById('signup-org').value;
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;

    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, organization, email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            showError(data.error || 'Registration failed');
            return;
        }

        authToken = data.token;
        currentUser = data.user;
        localStorage.setItem('authToken', authToken);

        hideAuthModal();
        showDashboard();
    } catch (error) {
        showError('An error occurred. Please try again.');
    }
}

async function checkAuth() {
    try {
        const response = await fetch(`${API_URL}/analyses`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        if (response.ok) {
            showDashboard();
        } else {
            localStorage.removeItem('authToken');
            authToken = null;
        }
    } catch (error) {
        localStorage.removeItem('authToken');
        authToken = null;
    }
}

async function handleAnalyze() {
    const domain = document.getElementById('domain-input').value.trim();

    if (!domain) {
        alert('Please enter a domain');
        return;
    }

    if (!authToken) {
        showAuthModal('signup');
        return;
    }

    try {
        const analyzeBtn = document.getElementById('analyze-btn');
        analyzeBtn.disabled = true;
        analyzeBtn.innerHTML = '<span>Analyzing...</span>';

        const response = await fetch(`${API_URL}/analyze`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ domain })
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.error || 'Analysis failed');
            analyzeBtn.disabled = false;
            analyzeBtn.innerHTML = '<span>Analyze My Digital Footprint</span>';
            return;
        }

        showDashboard();
        showAnalysisDetails(data);

        analyzeBtn.disabled = false;
        analyzeBtn.innerHTML = '<span>Analyze My Digital Footprint</span>';
        document.getElementById('domain-input').value = '';
    } catch (error) {
        alert('An error occurred during analysis');
        const analyzeBtn = document.getElementById('analyze-btn');
        analyzeBtn.disabled = false;
        analyzeBtn.innerHTML = '<span>Analyze My Digital Footprint</span>';
    }
}

async function showDashboard() {
    document.querySelector('.hero').style.display = 'none';
    document.querySelector('.how-it-works').style.display = 'none';
    document.querySelector('.features').style.display = 'none';
    document.querySelector('.risk-framework').style.display = 'none';
    document.querySelector('.dashboard-preview').style.display = 'none';
    document.querySelector('.about').style.display = 'none';
    document.querySelector('.footer').style.display = 'none';

    const dashboardView = document.getElementById('dashboard-view');
    dashboardView.style.display = 'block';

    dashboardView.innerHTML = `
        <div class="dashboard-header">
            <div class="container">
                <div class="dashboard-nav">
                    <h1 class="dashboard-title">Risk Dashboard</h1>
                    <div class="dashboard-actions">
                        <button class="btn-secondary" id="new-analysis-btn">New Analysis</button>
                        <button class="btn-logout" id="logout-btn">Logout</button>
                    </div>
                </div>
            </div>
        </div>
        <div class="container">
            <div class="dashboard-content" id="dashboard-content">
                <div class="loading">
                    <div class="loading-spinner"></div>
                    <p class="loading-text">Loading your analyses...</p>
                </div>
            </div>
        </div>
    `;

    document.getElementById('logout-btn').addEventListener('click', handleLogout);
    document.getElementById('new-analysis-btn').addEventListener('click', handleNewAnalysis);

    loadAnalyses();
}

function handleLogout() {
    localStorage.removeItem('authToken');
    authToken = null;
    currentUser = null;
    location.reload();
}

function handleNewAnalysis() {
    document.querySelector('.hero').style.display = 'block';
    document.querySelector('.how-it-works').style.display = 'block';
    document.querySelector('.features').style.display = 'block';
    document.querySelector('.risk-framework').style.display = 'block';
    document.querySelector('.dashboard-preview').style.display = 'block';
    document.querySelector('.about').style.display = 'block';
    document.querySelector('.footer').style.display = 'block';
    document.getElementById('dashboard-view').style.display = 'none';
    window.scrollTo(0, 0);
}

async function loadAnalyses() {
    try {
        const response = await fetch(`${API_URL}/analyses`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        const analyses = await response.json();

        const content = document.getElementById('dashboard-content');

        if (analyses.length === 0) {
            content.innerHTML = `
                <div class="no-analyses">
                    <h3>No analyses yet</h3>
                    <p>Start by analyzing your first domain</p>
                    <button class="btn-primary" id="start-analysis-btn" style="margin-top: 2rem;">Analyze Domain</button>
                </div>
            `;
            document.getElementById('start-analysis-btn').addEventListener('click', handleNewAnalysis);
        } else {
            content.innerHTML = `
                <div class="content-section">
                    <h3>Recent Analyses</h3>
                    <div class="analyses-list" id="analyses-list"></div>
                </div>
            `;

            const listContainer = document.getElementById('analyses-list');
            analyses.reverse().forEach(analysis => {
                const card = createAnalysisCard(analysis);
                listContainer.appendChild(card);
            });
        }
    } catch (error) {
        console.error('Failed to load analyses:', error);
    }
}

function createAnalysisCard(analysis) {
    const card = document.createElement('div');
    card.className = 'analysis-card';
    card.onclick = () => showAnalysisDetails(analysis);

    const date = new Date(analysis.analyzedAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    card.innerHTML = `
        <div class="analysis-card-header">
            <div>
                <h3>${analysis.domain}</h3>
                <p class="analysis-date">${date}</p>
            </div>
            <div class="risk-badge ${analysis.overallRiskLevel.toLowerCase()}">${analysis.overallRiskLevel}</div>
        </div>
        <div class="analysis-stats">
            <div class="analysis-stat">
                <span class="analysis-stat-label">Risk Score</span>
                <span class="analysis-stat-value">${analysis.overallRiskScore}/100</span>
            </div>
            <div class="analysis-stat">
                <span class="analysis-stat-label">Total Assets</span>
                <span class="analysis-stat-value">${analysis.totalAssets}</span>
            </div>
            <div class="analysis-stat">
                <span class="analysis-stat-label">Critical Assets</span>
                <span class="analysis-stat-value">${analysis.criticalAssets}</span>
            </div>
            <div class="analysis-stat">
                <span class="analysis-stat-label">High Risk Assets</span>
                <span class="analysis-stat-value">${analysis.highRiskAssets}</span>
            </div>
        </div>
    `;

    return card;
}

function showAnalysisDetails(analysis) {
    const content = document.getElementById('dashboard-content');

    content.innerHTML = `
        <div class="content-section">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                <div>
                    <button class="btn-secondary" id="back-btn">← Back to Analyses</button>
                </div>
                <div style="display: flex; gap: 1rem;">
                    <button class="btn-secondary" id="export-btn">Export Report</button>
                </div>
            </div>

            <h2 style="font-size: 2rem; margin-bottom: 0.5rem;">${analysis.domain}</h2>
            <p style="color: var(--text-secondary); margin-bottom: 2rem;">
                Analyzed on ${new Date(analysis.analyzedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </p>

            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-label">Overall Risk Score</div>
                    <div class="stat-value" style="background: linear-gradient(135deg, var(--primary), var(--secondary)); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">${analysis.overallRiskScore}</div>
                    <div class="stat-sublabel">${analysis.overallRiskLevel} Risk Level</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">Total Assets</div>
                    <div class="stat-value">${analysis.totalAssets}</div>
                    <div class="stat-sublabel">Discovered assets</div>
                </div>
                <div class="stat-card critical">
                    <div class="stat-label">Critical Assets</div>
                    <div class="stat-value">${analysis.criticalAssets}</div>
                    <div class="stat-sublabel">Immediate attention required</div>
                </div>
                <div class="stat-card high">
                    <div class="stat-label">High Risk Assets</div>
                    <div class="stat-value">${analysis.highRiskAssets}</div>
                    <div class="stat-sublabel">Priority remediation</div>
                </div>
                <div class="stat-card medium">
                    <div class="stat-label">Medium Risk Assets</div>
                    <div class="stat-value">${analysis.mediumRiskAssets}</div>
                    <div class="stat-sublabel">Plan remediation</div>
                </div>
                <div class="stat-card low">
                    <div class="stat-label">Low Risk Assets</div>
                    <div class="stat-value">${analysis.lowRiskAssets}</div>
                    <div class="stat-sublabel">Monitor regularly</div>
                </div>
            </div>

            <div class="chart-container">
                <h3 style="margin-bottom: 1.5rem;">Risk Trend Over Time</h3>
                <canvas id="risk-trend-chart"></canvas>
            </div>

            <div class="content-section">
                <h3>Assets by Risk Level</h3>
                <div class="assets-table">
                    <div class="table-header">
                        <div>Asset</div>
                        <div>Type</div>
                        <div>Category</div>
                        <div>Risk Level</div>
                        <div>Risk Score</div>
                    </div>
                    ${analysis.assets.map(asset => `
                        <div class="asset-row">
                            <div class="asset-info">
                                <h4>${asset.name}</h4>
                                <p>${asset.url}</p>
                                ${asset.findings.length > 0 ? `
                                    <div class="findings-list">
                                        <ul>
                                            ${asset.findings.map(finding => `<li>${finding}</li>`).join('')}
                                        </ul>
                                    </div>
                                ` : ''}
                            </div>
                            <div class="asset-type">${asset.type}</div>
                            <div class="asset-category">${asset.category}</div>
                            <div>
                                <span class="risk-badge ${asset.riskLevel.toLowerCase()}">${asset.riskLevel}</span>
                            </div>
                            <div style="font-weight: 700;">${asset.riskScore}/100</div>
                        </div>
                    `).join('')}
                </div>
            </div>

            <div class="content-section">
                <h3>Risk Dimension Breakdown</h3>
                <div class="stats-grid">
                    ${analysis.assets.slice(0, 4).map(asset => `
                        <div class="stat-card">
                            <div class="stat-label">${asset.name}</div>
                            <div style="margin-top: 1rem;">
                                <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                                    <span style="font-size: 0.875rem;">Exposure</span>
                                    <span style="font-weight: 600;">${asset.exposure}/100</span>
                                </div>
                                <div class="progress-bar">
                                    <div class="progress-fill" style="width: ${asset.exposure}%;"></div>
                                </div>
                            </div>
                            <div style="margin-top: 1rem;">
                                <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                                    <span style="font-size: 0.875rem;">Exploitability</span>
                                    <span style="font-weight: 600;">${asset.exploitability}/100</span>
                                </div>
                                <div class="progress-bar">
                                    <div class="progress-fill" style="width: ${asset.exploitability}%;"></div>
                                </div>
                            </div>
                            <div style="margin-top: 1rem;">
                                <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                                    <span style="font-size: 0.875rem;">Business Impact</span>
                                    <span style="font-weight: 600;">${asset.businessImpact}/100</span>
                                </div>
                                <div class="progress-bar">
                                    <div class="progress-fill" style="width: ${asset.businessImpact}%;"></div>
                                </div>
                            </div>
                            <div style="margin-top: 1rem;">
                                <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                                    <span style="font-size: 0.875rem;">Temporal Change</span>
                                    <span style="font-weight: 600;">${asset.temporalChange}/100</span>
                                </div>
                                <div class="progress-bar">
                                    <div class="progress-fill" style="width: ${asset.temporalChange}%;"></div>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;

    document.getElementById('back-btn').addEventListener('click', () => loadAnalyses());
    document.getElementById('export-btn').addEventListener('click', () => exportReport(analysis));

    renderRiskTrendChart(analysis.riskTrend);
}

function renderRiskTrendChart(trendData) {
    const ctx = document.getElementById('risk-trend-chart').getContext('2d');

    new Chart(ctx, {
        type: 'line',
        data: {
            labels: trendData.map(d => d.date),
            datasets: [{
                label: 'Risk Score',
                data: trendData.map(d => d.score),
                borderColor: '#6366f1',
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                tension: 0.4,
                fill: true,
                pointBackgroundColor: '#6366f1',
                pointBorderColor: '#ffffff',
                pointBorderWidth: 2,
                pointRadius: 5,
                pointHoverRadius: 7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            aspectRatio: 2.5,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: 'rgba(26, 26, 46, 0.95)',
                    titleColor: '#ffffff',
                    bodyColor: '#a1a1b5',
                    borderColor: 'rgba(99, 102, 241, 0.5)',
                    borderWidth: 1,
                    padding: 12,
                    displayColors: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                        color: '#6b6b7e'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    }
                },
                x: {
                    ticks: {
                        color: '#6b6b7e'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    }
                }
            }
        }
    });
}

async function exportReport(analysis) {
    try {
        const response = await fetch(`${API_URL}/analyses/${analysis.id}/export`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        if (!response.ok) {
            alert('Export failed');
            return;
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `argus-analysis-${analysis.domain}-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
    } catch (error) {
        alert('Export failed');
    }
}

// Smooth scrolling for navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
});
