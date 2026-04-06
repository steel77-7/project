from sqlalchemy.orm import Session
from app.repositories.study_repository import StudyRepository
from app.repositories.mood_repository import MoodRepository
from app.repositories.chat_repository import ChatRepository
from app.repositories.journal_repository import JournalRepository
from app.schemas.study_schema import (
    SubjectCreate, SubjectUpdate, SubjectResponse,
    StudyDocumentCreate, StudyDocumentUpdate, StudyDocumentResponse,
    AnalyticsData, StudyActivity, Insight, CorrelationData
)
from typing import List, Optional
from datetime import datetime, date, timedelta

class StudyService:
    def __init__(self, db: Session):
        self.repository = StudyRepository(db)
        self.mood_repository = MoodRepository(db)
        self.chat_repository = ChatRepository(db)
        self.journal_repository = JournalRepository(db)
    
    # Subject operations
    def get_all_subjects(self, user_id: str) -> List[SubjectResponse]:
        subjects = self.repository.get_subjects_by_user(user_id)
        return [SubjectResponse.from_orm(subject) for subject in subjects]
    
    def get_subject_by_id(self, subject_id: str, user_id: str) -> Optional[SubjectResponse]:
        subject = self.repository.get_subject_by_id(subject_id, user_id)
        if subject:
            return SubjectResponse.from_orm(subject)
        return None
    
    def create_subject(self, subject_create: SubjectCreate, user_id: str) -> SubjectResponse:
        subject = self.repository.create_subject(subject_create, user_id)
        return SubjectResponse.from_orm(subject)
    
    def update_subject(self, subject_id: str, subject_update: SubjectUpdate, user_id: str) -> Optional[SubjectResponse]:
        subject = self.repository.update_subject(subject_id, subject_update, user_id)
        if subject:
            return SubjectResponse.from_orm(subject)
        return None
    
    def delete_subject(self, subject_id: str, user_id: str) -> bool:
        return self.repository.delete_subject(subject_id, user_id)
    
    # Document operations
    def get_all_documents(self, user_id: str) -> List[StudyDocumentResponse]:
        documents = self.repository.get_documents_by_user(user_id)
        return [StudyDocumentResponse.from_orm(doc) for doc in documents]
    
    def get_documents_by_subject(self, subject_id: str, user_id: str) -> List[StudyDocumentResponse]:
        documents = self.repository.get_documents_by_subject(subject_id, user_id)
        return [StudyDocumentResponse.from_orm(doc) for doc in documents]
    
    def get_document_by_id(self, document_id: str, user_id: str) -> Optional[StudyDocumentResponse]:
        document = self.repository.get_document_by_id(document_id, user_id)
        if document:
            return StudyDocumentResponse.from_orm(document)
        return None
    
    def create_document(self, document_create: StudyDocumentCreate, user_id: str) -> StudyDocumentResponse:
        document = self.repository.create_document(document_create, user_id)
        return StudyDocumentResponse.from_orm(document)
    
    def update_document(self, document_id: str, document_update: StudyDocumentUpdate, user_id: str) -> Optional[StudyDocumentResponse]:
        document = self.repository.update_document(document_id, document_update, user_id)
        if document:
            return StudyDocumentResponse.from_orm(document)
        return None
    
    def delete_document(self, document_id: str, user_id: str) -> bool:
        return self.repository.delete_document(document_id, user_id)
    
    def search_documents(self, query: str, user_id: str) -> List[StudyDocumentResponse]:
        documents = self.repository.search_documents(query, user_id)
        return [StudyDocumentResponse.from_orm(doc) for doc in documents]
    
    # Analytics operations (derived from DB)
    def get_analytics(self, days: int, user_id: str) -> AnalyticsData:
        end_date = date.today()
        start_date = end_date - timedelta(days=days - 1)

        # Mood trends from DB
        mood_trends = self.mood_repository.get_mood_trends(days, user_id)

        # Study activity from DB (study_sessions timer)
        study_activity: List[StudyActivity] = []
        day_to_stats: dict = {}

        start_dt = datetime.combine(start_date, datetime.min.time())
        end_dt = datetime.combine(end_date, datetime.max.time())
        sessions = self.repository.get_study_sessions_for_range(user_id, start_dt, end_dt)

        now = datetime.utcnow()
        for s in sessions:
            day = s.started_at.date()
            if day < start_date or day > end_date:
                continue
            if day not in day_to_stats:
                day_to_stats[day] = {"sessions": 0, "seconds": 0}
            day_to_stats[day]["sessions"] += 1

            ended_at = s.ended_at or now
            duration_seconds = max(0, int((ended_at - s.started_at).total_seconds()))
            paused_seconds = int(s.total_paused_seconds or 0)
            # If currently paused and not ended, include ongoing paused time
            if s.ended_at is None and s.is_paused and s.paused_at:
                paused_seconds += max(0, int((now - s.paused_at).total_seconds()))
            active_seconds = max(0, duration_seconds - paused_seconds)
            day_to_stats[day]["seconds"] += active_seconds

        current_day = start_date
        while current_day <= end_date:
            stats = day_to_stats.get(current_day, {"sessions": 0, "seconds": 0})
            minutes = int(stats["seconds"] // 60)
            study_activity.append(
                StudyActivity(
                    date=current_day.isoformat(),
                    sessions=int(stats["sessions"]),
                    minutes=minutes,
                )
            )
            current_day += timedelta(days=1)

        # Insights from DB
        insights: List[Insight] = []
        documents = self.repository.get_documents_by_user(user_id)
        doc_count = len(documents)
        journal_streak = self.journal_repository.get_journaling_streak(user_id)
        avg_mood = self.mood_repository.get_average_mood(days, user_id)

        now = datetime.utcnow()
        if doc_count == 0:
            insights.append(
                Insight(
                    id="study_docs_0",
                    text="Start creating study documents to unlock personalized insights!",
                    type="study",
                    created_at=now,
                )
            )
        elif doc_count >= 5:
            insights.append(
                Insight(
                    id="study_docs_5",
                    text=f"You've created {doc_count} study documents. Consistent note-taking correlates with better retention.",
                    type="study",
                    created_at=now,
                )
            )

        if journal_streak >= 3:
            insights.append(
                Insight(
                    id="journal_streak",
                    text=f"You're on a {journal_streak}-day journaling streak. Consistency can really help with reflection and clarity.",
                    type="streak",
                    created_at=now,
                )
            )

        if avg_mood is not None and avg_mood > 0:
            insights.append(
                Insight(
                    id="mood_avg",
                    text=f"Your average mood over the last {days} days is {avg_mood:.1f}/5.",
                    type="mood",
                    created_at=now,
                )
            )

        return AnalyticsData(
            mood_trends=mood_trends,
            study_activity=study_activity,
            insights=insights,
        )
    
    def get_correlation_data(self, days: int, user_id: str) -> List[CorrelationData]:
        analytics = self.get_analytics(days, user_id)

        study_map = {a.date: a for a in analytics.study_activity}
        correlation_data: List[CorrelationData] = []

        for mood_trend in analytics.mood_trends:
            d = mood_trend.get("date")
            v = mood_trend.get("value") or 0
            study = study_map.get(d)
            correlation_data.append(
                CorrelationData(
                    date=d,
                    mood=int(v),
                    study_minutes=study.minutes if study else 0,
                    sessions=study.sessions if study else 0,
                )
            )

        return correlation_data

    # Study session timer API
    def get_active_study_session(self, user_id: str):
        return self.repository.get_active_study_session(user_id)

    def start_study_session(self, user_id: str, subject: Optional[str] = None):
        active = self.repository.get_active_study_session(user_id)
        if active:
            return active
        return self.repository.start_study_session(user_id, subject)

    def pause_study_session(self, session_id: str, user_id: str):
        return self.repository.pause_study_session(session_id, user_id)

    def resume_study_session(self, session_id: str, user_id: str):
        return self.repository.resume_study_session(session_id, user_id)

    def finish_study_session(self, session_id: str, user_id: str):
        return self.repository.finish_study_session(session_id, user_id)
