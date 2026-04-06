# StAIchology Backend API

FastAPI backend for the StAIchology student application, providing authentication, data management, and API endpoints for the frontend.

## Features

- **Authentication**: JWT-based user registration and login
- **Notes Management**: Create, read, update, delete notes with tags and topics
- **Journal System**: Daily journal entries with mood tracking
- **Mood Tracking**: Track daily mood with analytics and trends
- **Chat System**: Study bot and talking bot conversations
- **Study Management**: Subjects and documents organization
- **Analytics**: Mood trends and study activity insights
- **Graph RAG Ready**: Architecture prepared for future AI integration

## Architecture

```
backend/
├── app/
│   ├── main.py              # FastAPI application entry point
│   ├── config.py            # Configuration settings
│   ├── api/                 # API route handlers
│   │   ├── auth_routes.py
│   │   ├── notes_routes.py
│   │   ├── journal_routes.py
│   │   ├── mood_routes.py
│   │   ├── chat_routes.py
│   │   ├── study_routes.py
│   │   └── rag_routes.py
│   ├── services/            # Business logic layer
│   │   ├── auth_service.py
│   │   ├── notes_service.py
│   │   ├── journal_service.py
│   │   ├── mood_service.py
│   │   ├── chat_service.py
│   │   ├── study_service.py
│   │   └── rag_pipeline.py
│   ├── models/              # SQLAlchemy database models
│   │   ├── user_models.py
│   │   ├── notes_models.py
│   │   ├── journal_models.py
│   │   ├── mood_models.py
│   │   ├── chat_models.py
│   │   ├── study_models.py
│   │   └── base.py
│   ├── schemas/             # Pydantic request/response schemas
│   │   ├── auth_schema.py
│   │   ├── notes_schema.py
│   │   ├── journal_schema.py
│   │   ├── mood_schema.py
│   │   ├── chat_schema.py
│   │   └── study_schema.py
│   ├── repositories/        # Data access layer
│   │   ├── user_repository.py
│   │   ├── notes_repository.py
│   │   ├── journal_repository.py
│   │   ├── mood_repository.py
│   │   ├── chat_repository.py
│   │   └── study_repository.py
│   └── database/            # Database configuration
│       └── database.py
├── requirements.txt
├── .env.example
└── README.md
```

## Setup

### Prerequisites

- Python 3.8+
- PostgreSQL database
- pip or poetry for package management

### Installation

1. **Clone and navigate to the backend directory:**
   ```bash
   cd backend
   ```

2. **Create a virtual environment:**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Set up environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env with your database URL and secret key
   ```

5. **Set up the database:**
   ```bash
   # Create PostgreSQL database named 'staichology'
   # Update DATABASE_URL in .env with your connection string
   ```

### Running the Server

```bash
# Development server with auto-reload
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Production server
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

## API Documentation

Once the server is running, visit:

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh token
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - User logout

### Notes
- `GET /api/notes` - Get all user notes
- `GET /api/notes/{id}` - Get specific note
- `POST /api/notes` - Create note
- `PUT /api/notes/{id}` - Update note
- `DELETE /api/notes/{id}` - Delete note
- `GET /api/notes/tags` - Get all tags

### Journal
- `GET /api/journal` - Get journal entries
- `GET /api/journal/{id}` - Get specific entry
- `GET /api/journal/date/{date}` - Get entry by date
- `POST /api/journal` - Create/update entry
- `PUT /api/journal/{id}` - Update entry
- `DELETE /api/journal/{id}` - Delete entry
- `GET /api/journal/dates` - Get dates with entries
- `GET /api/journal/streak` - Get journaling streak
- `GET /api/journal/prompt` - Get random prompt

### Mood Tracking
- `GET /api/mood` - Get mood entries
- `GET /api/mood/today` - Get today's mood
- `GET /api/mood/date/{date}` - Get mood by date
- `GET /api/mood/history` - Get mood history
- `GET /api/mood/trends` - Get mood trends
- `GET /api/mood/streak` - Get mood streak
- `GET /api/mood/average` - Get average mood
- `POST /api/mood` - Log mood
- `DELETE /api/mood/{id}` - Delete mood entry

### Chat System
- `GET /api/chat/study/conversations` - Get study conversations
- `GET /api/chat/talking/conversations` - Get talking conversations
- `POST /api/chat/study/conversation` - Create study conversation
- `POST /api/chat/talking/conversation` - Create talking conversation
- `POST /api/chat/study/message` - Send study message
- `POST /api/chat/talking/message` - Send talking message
- `GET /api/chat/conversation/{id}` - Get conversation
- `GET /api/chat/conversation/{id}/messages` - Get messages
- `DELETE /api/chat/conversation/{id}` - Delete conversation

### Study Management
- `GET /api/subjects` - Get subjects
- `GET /api/subjects/{id}` - Get specific subject
- `POST /api/subjects` - Create subject
- `PUT /api/subjects/{id}` - Update subject
- `DELETE /api/subjects/{id}` - Delete subject
- `GET /api/documents` - Get documents
- `GET /api/documents/{id}` - Get specific document
- `GET /api/subjects/{id}/documents` - Get documents by subject
- `POST /api/documents` - Create document
- `PUT /api/documents/{id}` - Update document
- `DELETE /api/documents/{id}` - Delete document

### Analytics
- `GET /api/analytics` - Get analytics data
- `GET /api/analytics/correlations` - Get correlation data

### Graph RAG (Placeholder)
- `POST /api/rag/ingest/document` - Ingest document (placeholder)
- `POST /api/rag/search` - RAG search (placeholder)
- `GET /api/rag/insights` - Knowledge insights (placeholder)
- `GET /api/rag/status` - RAG system status

## Database Schema

The application uses PostgreSQL with the following main tables:

- `users` - User accounts and authentication
- `notes` - User notes with tags and topics
- `journal_entries` - Daily journal entries
- `mood_entries` - Mood tracking data
- `conversations` - Chat conversations
- `chat_messages` - Individual chat messages
- `subjects` - Study subjects
- `study_documents` - Study documents
- `document_nodes` - Graph RAG document nodes (future)
- `document_relationships` - Graph RAG relationships (future)

## Frontend Integration

The backend is designed to integrate seamlessly with the existing React frontend:

1. **CORS**: Configured for `http://localhost:5173` (Vite default)
2. **Authentication**: JWT tokens match frontend expectations
3. **Data Models**: Pydantic schemas match TypeScript interfaces
4. **API Routes**: Endpoints match frontend service calls

## Development Notes

- **AI Features**: Chat responses return placeholders ("AI response will be generated by the LLM service later")
- **Graph RAG**: Architecture is prepared but not implemented
- **Analytics**: Currently uses mock data, ready for real implementation
- **Error Handling**: Comprehensive HTTP status codes and error messages
- **Validation**: Pydantic schemas provide request/response validation

## Future Enhancements

1. **Real AI Integration**: Connect to LLM services for chat responses
2. **Graph RAG Implementation**: Full document processing and knowledge graph
3. **File Upload**: Support for document file uploads
4. **Real-time Features**: WebSocket support for live chat
5. **Advanced Analytics**: Real mood and study correlation analysis
6. **Export Features**: Data export and backup functionality

## Security Considerations

- JWT tokens with configurable expiration
- Password hashing with bcrypt
- User-specific data isolation
- CORS configuration for frontend integration
- Input validation through Pydantic schemas

## Testing

To test the backend:

1. Start the server: `uvicorn app.main:app --reload`
2. Visit http://localhost:8000/docs for interactive API testing
3. Use the frontend application for end-to-end testing

## License

This backend is part of the StAIchology project.
