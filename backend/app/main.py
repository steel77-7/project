from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api import auth_routes, notes_routes, journal_routes, mood_routes, chat_routes, study_routes, rag_routes

app = FastAPI(
    title="StAIchology API",
    description="Backend API for StAIchology student application",
    version="1.0.0"
)

# Configure CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://localhost:8081", "http://localhost:8082"],  # Support multiple frontend ports
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routes
app.include_router(auth_routes.router, prefix="/api/auth", tags=["authentication"])
app.include_router(notes_routes.router, prefix="/api/notes", tags=["notes"])
app.include_router(journal_routes.router, prefix="/api/journal", tags=["journal"])
app.include_router(mood_routes.router, prefix="/api/mood", tags=["mood"])
app.include_router(chat_routes.router, prefix="/api/chat", tags=["chat"])
app.include_router(study_routes.router, prefix="/api", tags=["study"])
app.include_router(rag_routes.router, prefix="/api/rag", tags=["rag"])

@app.get("/")
async def root():
    return {"message": "StAIchology API is running"}

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

@app.on_event("startup")
async def startup_event():
    # Database tables will be created via Alembic migrations
    # Run: alembic upgrade head
    pass
