# Face Authentication System

Production-ready biometric authentication with RetinaFace detection, ArcFace embeddings, MediaPipe liveness detection, and pgvector similarity search.

## Architecture

```
Browser
  └── React + TypeScript
        ├── MediaPipe Face Mesh  (liveness: blink + head pose)
        └── Webcam capture       (JPEG frames → base64)

FastAPI Backend
  ├── InsightFace buffalo_l
  │     ├── RetinaFace           (face detection + alignment)
  │     └── ArcFace R100         (512-D embeddings)
  ├── Liveness verification      (quality score + blur detection)
  ├── JWT authentication
  └── Rate limiting (slowapi)

PostgreSQL + pgvector
  ├── employees                  (id, name, email, role, …)
  └── face_embeddings            (employee_id, embedding VECTOR(512))
        └── IVFFlat cosine index (fast ANN search)
```

## Quick Start

```bash
# 1. Clone and configure
cp .env.example .env
# Edit .env — set DB_PASSWORD and SECRET_KEY

# 2. Build and start all services
docker compose up --build

# 3. Open the app
open http://localhost          # Frontend
open http://localhost:8000/docs  # API docs (development only)
```

Default admin account (created by migration):
- **Email:** `admin@company.com`
- **Password:** `Admin@1234`
- ⚠️ Change this immediately in production.

## Services

| Service   | Port | Description               |
|-----------|------|---------------------------|
| Frontend  | 80   | React app (nginx)         |
| Backend   | 8000 | FastAPI (uvicorn)         |
| Database  | 5432 | PostgreSQL + pgvector     |

## Authentication Flow

### Face Login
1. User opens `/login` → clicks **Start Face Login**
2. MediaPipe Face Mesh starts tracking:
   - Challenge 1: **Blink twice** (EAR < 0.22)
   - Challenge 2: **Look left** (nose tip x > 0.62)
   - Challenge 3: **Look right** (nose tip x < 0.38)
3. After all challenges pass, a JPEG frame is captured
4. Backend: InsightFace extracts 512-D ArcFace embedding
5. pgvector IVFFlat index finds nearest neighbour (cosine distance)
6. If `distance < 0.45`: issue JWT → redirect to dashboard

### Face Registration
1. Admin creates employee account
2. Employee navigates to `/register-face`
3. Camera captures 8 frames (400ms apart)
4. Backend processes each frame → extracts embeddings → averages them
5. Averaged 512-D vector stored in `face_embeddings`

## API Reference

| Method | Path                    | Auth     | Description                  |
|--------|-------------------------|----------|------------------------------|
| POST   | `/auth/login-password`  | None     | Password login → JWT         |
| POST   | `/auth/login-face`      | None     | Face login → JWT             |
| POST   | `/auth/register-face`   | JWT      | Register face embeddings     |
| GET    | `/auth/me`              | JWT      | Current user info            |
| GET    | `/employees`            | Admin    | List all employees           |
| POST   | `/employees`            | Admin    | Create employee              |
| GET    | `/employees/{id}`       | JWT      | Get employee                 |
| PATCH  | `/employees/{id}`       | Admin    | Update employee              |
| DELETE | `/employees/{id}`       | Admin    | Delete employee              |
| GET    | `/health`               | None     | Health check                 |

## Security

- **Liveness detection:** 3-step MediaPipe challenge prevents photo/video spoofing
- **Backend quality check:** InsightFace detection confidence ≥ 0.70; Laplacian variance ≥ 80 (blur detection)
- **JWT:** HS256, 30-minute access tokens; stored in localStorage
- **Passwords:** bcrypt (cost 12)
- **Rate limiting:** 10 login attempts / minute per IP
- **CORS:** Restricted to configured origins
- **No model training:** All models are pretrained (InsightFace buffalo_l)

## GPU Support

To enable GPU acceleration (3–5× faster embedding extraction):

```yaml
# docker-compose.yml — backend service
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: 1
              capabilities: [gpu]
```

The backend auto-detects CUDA via `CUDAExecutionProvider` before falling back to CPU.

## Environment Variables

| Variable                  | Default              | Description                     |
|---------------------------|----------------------|---------------------------------|
| `DB_PASSWORD`             | `faceauth_dev`       | PostgreSQL password             |
| `SECRET_KEY`              | *(required)*         | JWT signing key (min 32 chars)  |
| `FACE_SIMILARITY_THRESHOLD` | `0.45`             | Cosine distance cutoff          |
| `ENV`                     | `development`        | `development` or `production`   |
| `DEBUG`                   | `false`              | Enable FastAPI docs + SQL echo  |

## Development (without Docker)

```bash
# Backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # configure DATABASE_URL to local postgres
uvicorn app.main:app --reload

# Frontend
cd frontend
npm install
npm run dev            # http://localhost:5173
```

## Database Migrations

Migrations are plain SQL files in `backend/migrations/` applied automatically by
Docker Compose at first startup via `docker-entrypoint-initdb.d/`.

For subsequent migrations, apply manually:
```bash
docker compose exec db psql -U faceauth -d faceauth -f /dev/stdin < migrations/002_next.sql
```
