from datetime import datetime, timezone
from .models import AnalyticsRequest, ProjectHealth

def compute_health(req: AnalyticsRequest) -> ProjectHealth:
    now = datetime.now(timezone.utc)
    total = len(req.tasks)
    done = sum(1 for t in req.tasks if t.status == "done")
    overdue = sum(
        1 for t in req.tasks
        if t.status != "done" and t.created_at < now.replace(hour=0, minute=0, second=0, microsecond=0)
    )
    cycle = [
        (t.completed_at - t.created_at).total_seconds() / 3600.0
        for t in req.tasks
        if t.completed_at and t.created_at
    ]
    return ProjectHealth(
        project_id=req.project_id,
        total=total,
        done=done,
        overdue=overdue,
        completion_rate=(done / total) if total else 0.0,
        avg_cycle_hours=(sum(cycle) / len(cycle)) if cycle else None,
    )