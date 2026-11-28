from pydantic import BaseModel, Field
from typing import Literal, Optional
from datetime import datetime

class TaskEvent(BaseModel):
    task_id: str
    status: Literal["todo", "in_progress", "review", "done"]
    created_at: datetime
    completed_at: Optional[datetime] = None
    assignee_id: Optional[str] = None

class AnalyticsRequest(BaseModel):
    org_id: str
    project_id: str
    tasks: list[TaskEvent] = Field(default_factory=list)

class ProjectHealth(BaseModel):
    project_id: str
    total: int
    done: int
    overdue: int
    completion_rate: float
    avg_cycle_hours: Optional[float] = None