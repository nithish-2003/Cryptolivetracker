# 🚀 CryptoLiveTracker - Deployment Ready

<div align="center">

![Python](https://img.shields.io/badge/Python-3.8%2B-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115.0-green)
![React](https://img.shields.io/badge/React-18.3.1-blue)
![Node.js](https://img.shields.io/badge/Node.js-16%2B-green)
![License](https://img.shields.io/badge/License-MIT-yellow)

*A powerful real-time cryptocurrency portfolio tracker with live market data*

</div>

## 🎯 Quick Start (3 Steps)

### 1️⃣ Clone & Setup
```bash
git clone https://github.com/nithish-2003/Cryptolivetracker.git
cd Cryptolivetracker
python setup.py
```

### 2️⃣ Configure (Optional)
```bash
# Edit .env file to add your CoinMarketCap API key
notepad .env
```

### 3️⃣ Run Application
```bash
python start_app.py
```

🌐 **Open**: http://localhost:5173

---

## 📋 Prerequisites

**Required Software:**
- **Python 3.8+** - Download from [python.org](https://python.org)
- **Node.js 16+** - Download from [nodejs.org](https://nodejs.org)

**Verification:**
```bash
python --version  # Should be >= 3.8
node --version    # Should be >= 16
npm --version     # Should be >= 8
```

---

## 🛠️ Installation Methods

### 🐍 Automated Setup (Recommended)
```bash
python setup.py
```
This script will:
- ✅ Check Python and Node.js versions
- ✅ Create Python virtual environment
- ✅ Install all backend dependencies
- ✅ Install all frontend dependencies
- ✅ Create necessary directories
- ✅ Setup environment file

### 🔧 Manual Setup

**Backend Setup:**
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Mac/Linux:
source .venv/bin/activate
pip install -r requirements.txt
cd ..
```

**Frontend Setup:**
```bash
cd frontend
npm install
cd ..
```

**Environment Setup:**
```bash
cp .env.example .env
# Edit .env file with your settings
```

---

## 🚀 Running the Application

### Option 1: Standard Launcher
```bash
python start_app.py
```

### Option 2: VS Code Launcher
```bash
python run_from_vscode.py
```

### Option 3: Docker
```bash
docker-compose up --build
```

---

## 🌐 Access Points

| Service | URL | Description |
|---------|-----|-------------|
| **Frontend** | http://localhost:5173 | Main application |
| **Backend API** | http://localhost:8000 | REST API |
| **API Docs** | http://localhost:8000/docs | Swagger documentation |
| **Debug Status** | http://localhost:8000/debug | System status |

---

## 📁 Project Structure

```
Cryptolivetracker/
├── 📂 backend/                    # FastAPI Backend
│   ├── 📄 main.py                 # Main application
│   ├── 📄 requirements.txt        # Python dependencies
│   ├── 📄 Dockerfile             # Backend container
│   └── 📂 .venv/                 # Virtual environment (auto-created)
├── 📂 frontend/                   # React Frontend
│   ├── 📂 src/                   # Source code
│   │   ├── 📄 App.jsx            # Main React component
│   │   ├── 📄 main.jsx           # Entry point
│   │   └── 📄 index.css          # Global styles
│   ├── 📄 package.json           # Node.js dependencies
│   ├── 📄 vite.config.js         # Vite configuration
│   └── 📄 tailwind.config.js     # TailwindCSS config
├── 📂 data/                       # Database directory (auto-created)
├── 📄 .env.example                # Environment template
├── 📄 setup.py                    # Automated setup script
├── 📄 start_app.py               # Main launcher
├── 📄 run_from_vscode.py         # VS Code launcher
├── 📄 docker-compose.yml         # Docker configuration
└── 📄 README.md                   # This file
```

---

## ⚙️ Configuration

### Environment Variables (.env)
```bash
# Database Configuration
DATABASE_URL=sqlite:///./data/crypto.db

# CoinMarketCap API (Optional)
# Get free key from: https://pro.coinmarketcap.com/
CMC_KEY=your_coinmarketcap_api_key_here

# Development Settings
PYTHONUNBUFFERED=1
```

### Getting CMC API Key (Optional)
1. Visit [CoinMarketCap Pro](https://pro.coinmarketcap.com/)
2. Sign up for free tier
3. Get API key from dashboard
4. Add to `.env` file

---

## 🎨 Features

### 🪙 Cryptocurrency Tracking
- **1600+ Live Cryptocurrencies** from Binance WebSocket
- **Real-time price updates** with millisecond latency
- **24-hour price change percentages**
- **Market capitalization data**

### 💱 Fiat Currency Support
- **30+ Fiat Currencies** with live exchange rates
- **Multi-provider fallback system** for reliability
- **Real-time conversion** between currencies

### 📊 Portfolio Management
- **FIFO calculation** for accurate profit/loss
- **Transaction history** with detailed logs
- **Real-time portfolio valuation**
- **Unrealized P&L tracking**

### 🎨 User Interface
- **Dark glassy UI** with modern aesthetics
- **Responsive design** for all screen sizes
- **Real-time search and filtering**
- **Interactive charts and visualizations**

---

## 🐳 Docker Deployment

```bash
# Build and run with Docker Compose
docker-compose up --build

# Access application
# Frontend: http://localhost:3000
# Backend: http://localhost:8000
```

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/fx` | Get forex exchange rates |
| `GET` | `/ticks` | Get cryptocurrency prices |
| `GET` | `/portfolio` | Get portfolio data |
| `POST` | `/tx` | Add transaction |
| `GET` | `/logs` | Get transaction history |
| `GET` | `/debug` | System status |

---

## 🔍 Troubleshooting

### Common Issues

**1. Port already in use**
```bash
# Kill processes on ports 8000 and 5173
netstat -ano | findstr :8000
netstat -ano | findstr :5173
# Use the PID to kill the process
taskkill /PID <PID> /F
```

**2. Python virtual environment issues**
```bash
# Delete and recreate virtual environment
rmdir /s backend\.venv
python setup.py
```

**3. Node.js dependencies issues**
```bash
# Clear npm cache and reinstall
cd frontend
npm cache clean --force
del package-lock.json
npm install
```

**4. Permission issues**
- Run PowerShell as Administrator
- Or use VS Code terminal which handles permissions better

---

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature-name`
3. Make changes and test
4. Commit changes: `git commit -m "Add feature"`
5. Push to branch: `git push origin feature-name`
6. Submit Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## ⭐ Support

**If this project helped you, please give it a star!**

- 🐛 **Report Issues**: [GitHub Issues](https://github.com/nithish-2003/Cryptolivetracker/issues)
- 💬 **Discussions**: [GitHub Discussions](https://github.com/nithish-2003/Cryptolivetracker/discussions)
- 📧 **Contact**: Create an issue for any questions

---

<div align="center">

**Made with ❤️ for the crypto community**

[⭐ Star this repository] | [🍴 Fork] | [📖 Documentation]

</div>
