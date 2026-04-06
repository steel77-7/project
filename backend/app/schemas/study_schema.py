from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class SubjectBase(BaseModel):
    name: str
    description: Optional[str] = None

class SubjectCreate(SubjectBase):
    pass

class SubjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None

class SubjectResponse(SubjectBase):
    id: str
    user_id: str
    created_at: datetime
    updated_at: Optional[datetime] = None
    documents: List['StudyDocumentResponse'] = []
    
    class Config:
        from_attributes = True


# Study session timer schemas
class StudySessionStartRequest(BaseModel):
    subject: Optional[str] = None


class StudySessionResponse(BaseModel):
    id: str
    user_id: str
    subject: Optional[str] = None
    started_at: datetime
    ended_at: Optional[datetime] = None
    is_paused: bool
    paused_at: Optional[datetime] = None
    total_paused_seconds: int
    created_at: datetime

    class Config:
        from_attributes = True

class StudyDocumentBase(BaseModel):
    title: str
    content: str
    subject_id: str

class StudyDocumentCreate(StudyDocumentBase):
    pass

class StudyDocumentUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    subject_id: Optional[str] = None

class StudyDocumentResponse(StudyDocumentBase):
    id: str
    user_id: str
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

# Analytics schemas
class StudyActivity(BaseModel):
    date: str
    sessions: int
    minutes: int

class Insight(BaseModel):
    id: str
    text: str
    type: str  # 'mood', 'study', 'correlation', 'streak'
    created_at: datetime

class AnalyticsData(BaseModel):
    mood_trends: List[dict]
    study_activity: List[StudyActivity]
    insights: List[Insight]

class CorrelationData(BaseModel):
    date: str
    mood: int
    study_minutes: int
    sessions: int

# Forward reference resolution
SubjectResponse.model_rebuild()
