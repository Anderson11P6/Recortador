import subprocess
import os
import signal
import sys

def run_servers():
    backend_process = subprocess.Popen(
        ['python', 'backend/app.py'],
        cwd=os.getcwd()
    )
    
    frontend_process = subprocess.Popen(
        ['npm', 'run', 'dev'],
        cwd=os.path.join(os.getcwd(), 'frontend')
    )
    
    def signal_handler(sig, frame):
        backend_process.terminate()
        frontend_process.terminate()
        sys.exit(0)
    
    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)
    
    try:
        frontend_process.wait()
    except KeyboardInterrupt:
        backend_process.terminate()
        frontend_process.terminate()

if __name__ == '__main__':
    run_servers()
