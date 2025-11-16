#!/usr/bin/env python3
"""
CryptoLiveTracker - Deployment Verification Script
Run this to verify all necessary files are present for GitHub upload
"""

import os
import sys

def check_file_exists(filepath, description):
    """Check if a file exists"""
    if os.path.exists(filepath):
        print(f"✅ {description}: {filepath}")
        return True
    else:
        print(f"❌ Missing {description}: {filepath}")
        return False

def check_directory_exists(dirpath, description):
    """Check if a directory exists"""
    if os.path.isdir(dirpath):
        print(f"✅ {description}: {dirpath}")
        return True
    else:
        print(f"❌ Missing {description}: {dirpath}")
        return False

def main():
    """Verify deployment structure"""
    print("🔍 CryptoLiveTracker Deployment Verification")
    print("=" * 50)
    
    required_files = [
        ("README.md", "Main documentation"),
        ("README-DEPLOYMENT.md", "Deployment guide"),
        ("setup.py", "Automated setup script"),
        ("start_app.py", "Main launcher"),
        ("run_from_vscode.py", "VS Code launcher"),
        ("docker-compose.yml", "Docker configuration"),
        (".gitignore", "Git ignore file"),
        (".env.example", "Environment template"),
    ]
    
    required_directories = [
        ("backend", "Backend directory"),
        ("frontend", "Frontend directory"),
        ("data", "Data directory"),
    ]
    
    backend_files = [
        ("backend/main.py", "Backend main application"),
        ("backend/requirements.txt", "Python dependencies"),
        ("backend/Dockerfile", "Backend Docker file"),
    ]
    
    frontend_files = [
        ("frontend/package.json", "Node.js dependencies"),
        ("frontend/package-lock.json", "NPM lock file"),
        ("frontend/vite.config.js", "Vite configuration"),
        ("frontend/tailwind.config.js", "TailwindCSS config"),
        ("frontend/index.html", "HTML entry point"),
        ("frontend/src", "Frontend source directory"),
    ]
    
    all_checks_passed = True
    
    print("\n📁 Root Files:")
    for filepath, description in required_files:
        if not check_file_exists(filepath, description):
            all_checks_passed = False
    
    print("\n📂 Root Directories:")
    for dirpath, description in required_directories:
        if not check_directory_exists(dirpath, description):
            all_checks_passed = False
    
    print("\n🐍 Backend Files:")
    for filepath, description in backend_files:
        if not check_file_exists(filepath, description):
            all_checks_passed = False
    
    print("\n⚛️ Frontend Files:")
    for filepath, description in frontend_files:
        if "src" in filepath:
            if not check_directory_exists(filepath, description):
                all_checks_passed = False
        else:
            if not check_file_exists(filepath, description):
                all_checks_passed = False
    
    print("\n" + "=" * 50)
    if all_checks_passed:
        print("🎉 All files verified! Ready for GitHub upload.")
        print("\n📋 Next steps:")
        print("1. cd Cryptolivetracker")
        print("2. git init")
        print("3. git add .")
        print("4. git commit -m 'Initial commit'")
        print("5. git remote add origin https://github.com/nithish-2003/Cryptolivetracker.git")
        print("6. git push -u origin main")
    else:
        print("❌ Some files are missing. Please check the errors above.")
        sys.exit(1)

if __name__ == "__main__":
    main()
