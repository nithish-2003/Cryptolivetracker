#!/usr/bin/env python3
"""
VS Code Compatible Launcher for Crypto Tracker Pro
Simply run this script from VS Code to start the entire application
"""

import os
import sys
import subprocess
import time
from pathlib import Path

def main():
    print("🚀 Starting Crypto Tracker Pro...")
    print("=" * 50)
    
    # Get project directories
    project_root = Path(__file__).parent
    backend_dir = project_root / "backend"
    frontend_dir = project_root / "frontend"
    
    print(f"📁 Project root: {project_root}")
    print(f"🐍 Backend: {backend_dir}")
    print(f"⚛️ Frontend: {frontend_dir}")
    
    # Create data directory
    data_dir = project_root / "data"
    data_dir.mkdir(exist_ok=True)
    print("✅ Data directory ready")
    
    # Start backend
    print("\n🐍 Starting backend server...")
    try:
        os.chdir(backend_dir)
        backend_proc = subprocess.Popen([
            sys.executable, "-m", "uvicorn", "main:app", 
            "--host", "0.0.0.0", "--port", "8000", "--reload"
        ])
        print("✅ Backend started on http://localhost:8000")
    except Exception as e:
        print(f"❌ Failed to start backend: {e}")
        return
    
    # Wait for backend to initialize
    print("⏳ Waiting for backend to initialize...")
    time.sleep(5)
    
    # Start frontend
    print("\n⚛️ Starting frontend server...")
    try:
        os.chdir(frontend_dir)
        frontend_proc = subprocess.Popen(["npm", "run", "dev"], shell=True)
        print("✅ Frontend started on http://localhost:5173")
    except Exception as e:
        print(f"❌ Failed to start frontend: {e}")
        print("💡 Make sure Node.js and npm are installed")
        backend_proc.terminate()
        return
    
    # Wait for frontend to initialize
    print("⏳ Waiting for frontend to initialize...")
    time.sleep(8)
    
    # Success message
    print("\n" + "=" * 60)
    print("🎉 CRYPTO TRACKER PRO IS RUNNING!")
    print("=" * 60)
    print("📱 Frontend: http://localhost:5173")
    print("🔧 Backend:  http://localhost:8000")
    print("📚 API Docs: http://localhost:8000/docs")
    print("🔍 Debug:    http://localhost:8000/debug")
    print("=" * 60)
    print("📊 Features:")
    print("   ✅ 1600+ Live crypto prices from Binance")
    print("   ✅ 30+ Live forex rates")
    print("   ✅ Portfolio tracking")
    print("   ✅ Currency converter")
    print("   ✅ Real-time search & sorting")
    print("=" * 60)
    print("⌨️ Press Ctrl+C to stop the application")
    print("💡 Keep this terminal open while using the app")
    
    try:
        # Keep the script running
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print("\n🛑 Shutting down...")
        try:
            backend_proc.terminate()
            frontend_proc.terminate()
            print("✅ All services stopped")
        except:
            print("⚠️ Some services may still be running")
        
if __name__ == "__main__":
    main()
