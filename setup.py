#!/usr/bin/env python3
"""
CryptoLiveTracker - Automated Setup Script
Run this script to install all dependencies and setup the project
"""

import os
import sys
import subprocess
import platform

def run_command(command, cwd=None):
    """Run a command and handle errors"""
    try:
        result = subprocess.run(command, shell=True, cwd=cwd, check=True, capture_output=True, text=True)
        print(f"✅ {command}")
        return True
    except subprocess.CalledProcessError as e:
        print(f"❌ Error running {command}: {e}")
        print(f"Error output: {e.stderr}")
        return False

def check_python():
    """Check if Python is installed"""
    version = sys.version_info
    if version.major < 3 or (version.major == 3 and version.minor < 8):
        print("❌ Python 3.8+ is required")
        return False
    print(f"✅ Python {version.major}.{version.minor}.{version.micro} detected")
    return True

def check_node():
    """Check if Node.js is installed"""
    try:
        result = subprocess.run("node --version", shell=True, capture_output=True, text=True)
        version = result.stdout.strip()
        print(f"✅ Node.js {version} detected")
        return True
    except:
        print("❌ Node.js is not installed")
        return False

def setup_backend():
    """Setup Python backend dependencies"""
    print("\n🐍 Setting up Python backend...")
    
    # Create virtual environment
    if not run_command("python -m venv .venv", "backend"):
        return False
    
    # Activate virtual environment and install dependencies
    if platform.system() == "Windows":
        activate_cmd = ".venv\\Scripts\\activate"
        pip_cmd = ".venv\\Scripts\\pip"
    else:
        activate_cmd = ".venv/bin/activate"
        pip_cmd = ".venv/bin/pip"
    
    if not run_command(f"{pip_cmd} install -r requirements.txt", "backend"):
        return False
    
    print("✅ Backend dependencies installed")
    return True

def setup_frontend():
    """Setup Node.js frontend dependencies"""
    print("\n⚛️ Setting up Node.js frontend...")
    
    if not run_command("npm install", "frontend"):
        return False
    
    print("✅ Frontend dependencies installed")
    return True

def create_env_file():
    """Create .env file from example"""
    if not os.path.exists(".env"):
        if os.path.exists(".env.example"):
            with open(".env.example", "r") as f:
                content = f.read()
            with open(".env", "w") as f:
                f.write(content)
            print("✅ Created .env file from .env.example")
            print("⚠️  Please edit .env file and add your CMC_KEY if you have one")
        else:
            print("❌ .env.example file not found")
    else:
        print("✅ .env file already exists")

def create_data_directory():
    """Create data directory for database"""
    if not os.path.exists("data"):
        os.makedirs("data")
        print("✅ Created data directory")
    else:
        print("✅ Data directory already exists")

def main():
    """Main setup function"""
    print("🚀 CryptoLiveTracker Setup")
    print("=" * 40)
    
    # Check prerequisites
    if not check_python():
        sys.exit(1)
    
    if not check_node():
        print("\nPlease install Node.js from https://nodejs.org/")
        sys.exit(1)
    
    # Setup components
    create_env_file()
    create_data_directory()
    
    if not setup_backend():
        print("\n❌ Backend setup failed")
        sys.exit(1)
    
    if not setup_frontend():
        print("\n❌ Frontend setup failed")
        sys.exit(1)
    
    print("\n🎉 Setup completed successfully!")
    print("\n📋 Next steps:")
    print("1. Edit .env file to add your CMC_KEY (optional)")
    print("2. Run 'python start_app.py' to start the application")
    print("3. Open http://localhost:5173 in your browser")
    print("\n💡 For VS Code users:")
    print("- Run 'python run_from_vscode.py' for easy development")

if __name__ == "__main__":
    main()
