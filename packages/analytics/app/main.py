from fastapi import FastAPI, Depends
from .auth import require_token
from .models import AnalyticsRequest, ProjectHealth
from .service import compute_health

app = FastAPI(title="WorkSphere Analytics", version="1.0.0")

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/ready")
def ready():
    return {"status": "ready"}

@app.get("/analytics/project/{project_id}", dependencies=[Depends(require_token)])
def project_analytics(project_id: str, org_id: str) -> dict:
    # The Node API calls this with an empty payload in minimal mode.
    # Full version would fetch from an internal read replica.
    return {"project_id": project_id, "org_id": org_id, "available": True, "completion_rate": 0.0}

@app.post("/analytics/compute", response_model=ProjectHealth, dependencies=[Depends(require_token)])
def compute(payload: AnalyticsRequest) -> ProjectHealth:
    return compute_health(payload)