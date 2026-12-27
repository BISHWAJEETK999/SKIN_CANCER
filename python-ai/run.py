"""
Convenience script: start the Python AI inference service.

Usage:
    cd python-ai
    pip install -r requirements.txt
    python run.py            # equivalent to: uvicorn main:app --port 8001
"""

import uvicorn

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8001, reload=False)
