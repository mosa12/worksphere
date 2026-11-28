from datetime import datetime, timedelta, timezone
from app.service import compute_health
from app.models import AnalyticsRequest, TaskEvent

def test_health_metrics():
    now = datetime.now(timezone.utc)
    tasks = [
        TaskEvent(task_id="1", status="done", created_at=now - timedelta(hours=10), completed_at=now),
        TaskEvent(task_id="2", status="in_progress", created_at=now - timedelta(days=2)),
    ]
    r = compute_health(AnalyticsRequest(org_id="o", project_id="p", tasks=tasks))
    assert r.total == 2
    assert r.done == 1
    assert r.overdue == 1
    assert r.completion_rate == 0.5
    assert r.avg_cycle_hours == 10.0