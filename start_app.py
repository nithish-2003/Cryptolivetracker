#!/usr/bin/env python3
"""
Realtime Crypto God Application Launcher
Starts both backend and frontend services with proper error handling
"""

import os
import sys
import subprocess
import time
import signal
import threading
from pathlib import Path

class CryptoAppLauncher:
    def __init__(self):
        self.project_root = Path(__file__).parent
        self.backend_dir = self.project_root / "backend"
        self.frontend_dir = self.project_root / "frontend"
        self.processes = []
        self.running = True
        
    def print_header(self):
        """Print application header"""
        print("=" * 60)
        print("🚀 REALTIME CRYPTO GOD APPLICATION LAUNCHER")
        print("=" * 60)
        print("📊 Features:")
        print("   • Live cryptocurrency prices (Binance WebSocket)")
        print("   • CoinMarketCap listings")
        print("   • 30+ fiat currency rates")
        print("   • Portfolio tracking with FIFO calculation")
        print("   • Real-time WebSocket updates")
        print("   • Dark glassy UI interface")
        print("=" * 60)
        
    def check_requirements(self):
        """Check if required tools are installed"""
        print("🔍 Checking requirements...")
        
        # Check Python
        try:
            python_version = sys.version_info
            print(f"   ✅ Python {python_version.major}.{python_version.minor}.{python_version.micro}")
        except:
            print("   ❌ Python not found")
            return False
            
        # Check Node.js
        try:
            result = subprocess.run(["node", "--version"], capture_output=True, text=True)
            if result.returncode == 0:
                print(f"   ✅ Node.js {result.stdout.strip()}")
            else:
                print("   ❌ Node.js not found")
                return False
        except FileNotFoundError:
            print("   ❌ Node.js not found")
            return False
            
        # Check npm
        try:
            result = subprocess.run(["npm", "--version"], capture_output=True, text=True, shell=True)
            if result.returncode == 0:
                print(f"   ✅ npm {result.stdout.strip()}")
            else:
                print("   ❌ npm not found")
                return False
        except (FileNotFoundError, Exception) as e:
            print(f"   ❌ npm not found: {e}")
            return False
            
        return True
        
    def setup_backend(self):
        """Setup backend dependencies"""
        print("\n🐍 Setting up backend...")
        os.chdir(self.backend_dir)
        
        # Install Python dependencies
        try:
            print("   Installing Python packages...")
            subprocess.run([sys.executable, "-m", "pip", "install", "-r", "requirements.txt"], 
                         check=True, capture_output=True)
            print("   ✅ Backend dependencies installed")
        except subprocess.CalledProcessError as e:
            print(f"   ❌ Failed to install backend dependencies: {e}")
            return False
            
        # Create data directory
        data_dir = self.project_root / "data"
        data_dir.mkdir(exist_ok=True)
        print(f"   ✅ Data directory created: {data_dir}")
        
        return True
        
    def setup_frontend(self):
        """Setup frontend dependencies"""
        print("\n⚛️ Setting up frontend...")
        os.chdir(self.frontend_dir)
        
        # Install Node.js dependencies
        try:
            print("   Installing Node.js packages...")
            subprocess.run(["npm", "install"], check=True, capture_output=True)
            print("   ✅ Frontend dependencies installed")
        except subprocess.CalledProcessError as e:
            print(f"   ❌ Failed to install frontend dependencies: {e}")
            return False
            
        return True
        
    def start_backend(self):
        """Start the backend server"""
        print("\n🔧 Starting backend server...")
        os.chdir(self.backend_dir)
        
        try:
            # Set environment variables
            env = os.environ.copy()
            env["PYTHONUNBUFFERED"] = "1"
            
            # Start uvicorn server
            process = subprocess.Popen(
                [sys.executable, "-m", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"],
                env=env,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                bufsize=1,
                universal_newlines=True
            )
            
            self.processes.append(("Backend", process))
            print("   ✅ Backend server starting on http://localhost:8000")
            
            # Start a thread to monitor backend output
            def monitor_backend():
                for line in iter(process.stdout.readline, ''):
                    if line and self.running:
                        print(f"   [Backend] {line.strip()}")
                        if "Uvicorn running on" in line:
                            print("   ✅ Backend server is ready!")
                            
            threading.Thread(target=monitor_backend, daemon=True).start()
            
            return True
            
        except Exception as e:
            print(f"   ❌ Failed to start backend: {e}")
            return False
            
    def start_frontend(self):
        """Start the frontend server"""
        print("\n🎨 Starting frontend server...")
        os.chdir(self.frontend_dir)
        
        try:
            # Start npm dev server
            process = subprocess.Popen(
                ["npm", "run", "dev"],
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                bufsize=1,
                universal_newlines=True
            )
            
            self.processes.append(("Frontend", process))
            print("   ✅ Frontend server starting...")
            
            # Start a thread to monitor frontend output
            def monitor_frontend():
                for line in iter(process.stdout.readline, ''):
                    if line and self.running:
                        print(f"   [Frontend] {line.strip()}")
                        if "Local:" in line and "Vite" in line:
                            print("   ✅ Frontend server is ready!")
                            
            threading.Thread(target=monitor_frontend, daemon=True).start()
            
            return True
            
        except Exception as e:
            print(f"   ❌ Failed to start frontend: {e}")
            return False
            
    def wait_for_services(self):
        """Wait for services to be ready"""
        print("\n⏳ Waiting for services to be ready...")
        
        # Wait for backend
        backend_ready = False
        frontend_ready = False
        
        for i in range(30):  # Wait up to 30 seconds
            try:
                # Check backend
                if not backend_ready:
                    import requests
                    try:
                        response = requests.get("http://localhost:8000/fx", timeout=1)
                        if response.status_code == 200:
                            backend_ready = True
                            print("   ✅ Backend API is responding!")
                    except:
                        pass
                        
                # Check frontend
                if not frontend_ready:
                    try:
                        response = requests.get("http://localhost:5173", timeout=1)
                        if response.status_code == 200:
                            frontend_ready = True
                            print("   ✅ Frontend is responding!")
                    except:
                        pass
                        
                if backend_ready and frontend_ready:
                    break
                    
                time.sleep(1)
                
            except KeyboardInterrupt:
                break
                
        return backend_ready and frontend_ready
        
    def print_success_message(self):
        """Print success message with URLs"""
        print("\n" + "=" * 60)
        print("🎉 APPLICATION STARTED SUCCESSFULLY!")
        print("=" * 60)
        print("🌐 Access your crypto portfolio tracker at:")
        print("   📱 Frontend: http://localhost:5173")
        print("   🔧 Backend API: http://localhost:8000")
        print("   📚 API Docs: http://localhost:8000/docs")
        print("=" * 60)
        print("📊 Available API Endpoints:")
        print("   • GET /fx - Forex rates")
        print("   • GET /portfolio - Portfolio tracking")
        print("   • POST /tx - Add transactions")
        print("   • GET /logs - Transaction history")
        print("   • WS /ws - Real-time WebSocket data")
        print("=" * 60)
        print("⌨️ Press Ctrl+C to stop the application")
        print("=" * 60)
        
    def cleanup(self):
        """Clean up processes"""
        print("\n🛑 Stopping application...")
        self.running = False
        
        for name, process in self.processes:
            try:
                print(f"   Stopping {name}...")
                process.terminate()
                process.wait(timeout=5)
                print(f"   ✅ {name} stopped")
            except subprocess.TimeoutExpired:
                print(f"   Force killing {name}...")
                process.kill()
                process.wait()
            except Exception as e:
                print(f"   ❌ Error stopping {name}: {e}")
                
        print("✅ Application stopped")
        
    def run(self):
        """Main run method"""
        self.print_header()
        
        # Check requirements
        if not self.check_requirements():
            print("\n❌ Please install the missing requirements and try again.")
            return False
            
        # Setup backend
        if not self.setup_backend():
            print("\n❌ Backend setup failed.")
            return False
            
        # Setup frontend
        if not self.setup_frontend():
            print("\n❌ Frontend setup failed.")
            return False
            
        # Start services
        if not self.start_backend():
            print("\n❌ Failed to start backend.")
            return False
            
        if not self.start_frontend():
            print("\n❌ Failed to start frontend.")
            return False
            
        # Wait for services
        if self.wait_for_services():
            self.print_success_message()
            
            # Keep running until interrupted
            try:
                while self.running:
                    time.sleep(1)
            except KeyboardInterrupt:
                pass
        else:
            print("\n❌ Services failed to start properly.")
            
        return True

def signal_handler(signum, frame):
    """Handle Ctrl+C"""
    print("\n\n⚠️ Interrupt received!")
    sys.exit(0)

if __name__ == "__main__":
    # Set up signal handler
    signal.signal(signal.SIGINT, signal_handler)
    
    # Create and run launcher
    launcher = CryptoAppLauncher()
    
    try:
        success = launcher.run()
        if success:
            launcher.cleanup()
        sys.exit(0 if success else 1)
    except Exception as e:
        print(f"\n❌ Fatal error: {e}")
        launcher.cleanup()
        sys.exit(1)
