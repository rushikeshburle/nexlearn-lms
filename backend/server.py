from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import uuid
import logging
import bcrypt
import jwt as pyjwt
import requests
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, UploadFile, File, Form, Query, Response, WebSocket, WebSocketDisconnect
from fastapi.responses import StreamingResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr

# -----------------------------------------------------------------------------
# Config / DB
# -----------------------------------------------------------------------------
MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALG = "HS256"
APP_NAME = os.environ.get("APP_NAME", "nexlearn")
EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="NexLearn API")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("nexlearn")

# -----------------------------------------------------------------------------
# Object Storage
# -----------------------------------------------------------------------------
_storage_key: Optional[str] = None

def init_storage() -> Optional[str]:
    global _storage_key
    if _storage_key:
        return _storage_key
    if not EMERGENT_LLM_KEY:
        return None
    try:
        r = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_LLM_KEY}, timeout=30)
        r.raise_for_status()
        _storage_key = r.json()["storage_key"]
        return _storage_key
    except Exception as e:
        logger.error(f"Storage init failed: {e}")
        return None

def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    if not key:
        raise HTTPException(500, "Storage not initialized")
    r = requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data, timeout=180,
    )
    r.raise_for_status()
    return r.json()

def get_object(path: str):
    key = init_storage()
    if not key:
        raise HTTPException(500, "Storage not initialized")
    r = requests.get(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": key}, timeout=120)
    r.raise_for_status()
    return r.content, r.headers.get("Content-Type", "application/octet-stream")

# -----------------------------------------------------------------------------
# Auth helpers
# -----------------------------------------------------------------------------
def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()

def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False

def create_token(user_id: str, role: str, ttl_minutes: int = 60 * 24 * 7) -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=ttl_minutes),
        "iat": datetime.now(timezone.utc),
    }
    return pyjwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(401, "Not authenticated")
    try:
        payload = pyjwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except pyjwt.ExpiredSignatureError:
        raise HTTPException(401, "Token expired")
    except pyjwt.InvalidTokenError:
        raise HTTPException(401, "Invalid token")
    user = await db.users.find_one({"id": payload["sub"]}, {"password_hash": 0, "_id": 0})
    if not user:
        raise HTTPException(401, "User not found")
    return user

def require_roles(*roles: str):
    async def _checker(user: dict = Depends(get_current_user)) -> dict:
        if user.get("role") not in roles:
            raise HTTPException(403, f"Requires role: {', '.join(roles)}")
        return user
    return _checker

# -----------------------------------------------------------------------------
# Models
# -----------------------------------------------------------------------------
Role = Literal["admin", "trainer", "student"]

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = None
    role: Role
    student_id: Optional[str] = None
    subject_ids: List[str] = []  # subjects assigned (trainer) or enrolled (student)
    password: Optional[str] = None  # if not provided, admin sees temp password

class UserOut(BaseModel):
    id: str
    name: str
    email: EmailStr
    phone: Optional[str] = None
    role: Role
    student_id: Optional[str] = None
    subject_ids: List[str] = []
    must_change_password: bool = False
    created_at: str

class LoginRequest(BaseModel):
    email: str
    password: str
    device_id: Optional[str] = None
    device_name: Optional[str] = None

class SignupRequest(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = None
    password: str

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

class SubjectCreate(BaseModel):
    name: str
    code: str
    description: Optional[str] = ""
    cover_image: Optional[str] = ""
    trainer_id: Optional[str] = None

class MaterialCreate(BaseModel):
    subject_id: str
    title: str
    type: Literal["note", "pdf", "video", "link"]
    content: Optional[str] = ""  # text for notes, URL for links/videos
    file_path: Optional[str] = ""  # storage path if uploaded

class AssignmentCreate(BaseModel):
    subject_id: str
    title: str
    description: str
    deadline: str  # ISO datetime
    max_marks: int = 100

class SubmissionCreate(BaseModel):
    assignment_id: str
    content: str = ""
    file_path: Optional[str] = ""

class SubmissionGrade(BaseModel):
    marks: int
    feedback: str = ""

class AttendanceMark(BaseModel):
    subject_id: str
    date: str  # YYYY-MM-DD
    records: List[dict]  # [{student_id, status: "present"|"absent"|"late"}]

class ChatMessageCreate(BaseModel):
    subject_id: str
    text: str

class LiveClassCreate(BaseModel):
    subject_id: str
    title: str
    link: str
    scheduled_at: str  # ISO
    duration_min: int = 60

class JobCreate(BaseModel):
    title: str
    company: str
    location: str
    type: Literal["job", "internship"]
    description: str
    salary: Optional[str] = ""
    apply_link: Optional[str] = ""
    deadline: Optional[str] = ""

class JobApplicationCreate(BaseModel):
    job_id: str
    cover_note: str = ""
    resume_path: Optional[str] = ""

class NotificationCreate(BaseModel):
    title: str
    message: str
    target_role: Literal["all", "student", "trainer"] = "all"

class BatchCreate(BaseModel):
    name: str
    course_subject_ids: List[str] = []
    student_ids: List[str] = []
    start_date: Optional[str] = ""
    end_date: Optional[str] = ""

# -----------------------------------------------------------------------------
# Helpers
# -----------------------------------------------------------------------------
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()

def new_id() -> str:
    return str(uuid.uuid4())

def public_user(u: dict) -> dict:
    return {
        "id": u["id"],
        "name": u["name"],
        "email": u["email"],
        "phone": u.get("phone"),
        "role": u["role"],
        "student_id": u.get("student_id"),
        "subject_ids": u.get("subject_ids", []),
        "must_change_password": u.get("must_change_password", False),
        "devices": u.get("devices", []),
        "created_at": u.get("created_at", now_iso()),
    }

# -----------------------------------------------------------------------------
# Startup: indexes + admin seed + default subjects
# -----------------------------------------------------------------------------
@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    await db.users.create_index("student_id")
    await db.subjects.create_index("code", unique=True)
    await db.subjects.create_index("id", unique=True)
    await db.materials.create_index("subject_id")
    await db.assignments.create_index("subject_id")
    await db.submissions.create_index([("assignment_id", 1), ("student_id", 1)])
    await db.attendance.create_index([("subject_id", 1), ("date", 1), ("student_id", 1)])
    await db.chat.create_index([("subject_id", 1), ("created_at", 1)])
    await db.live_classes.create_index("subject_id")
    await db.jobs.create_index("created_at")
    await db.applications.create_index([("job_id", 1), ("student_id", 1)])
    await db.exams.create_index("subject_id")
    await db.exam_attempts.create_index([("exam_id", 1), ("student_id", 1)])
    await db.ai_conversations.create_index([("user_id", 1), ("session_id", 1)])

    # seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@nexlearn.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "Admin@123")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "id": new_id(),
            "name": "Administrator",
            "email": admin_email,
            "role": "admin",
            "password_hash": hash_password(admin_password),
            "phone": None,
            "subject_ids": [],
            "must_change_password": False,
            "created_at": now_iso(),
        })
        logger.info(f"Seeded admin: {admin_email}")
    elif not verify_password(admin_password, existing.get("password_hash", "")):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})
        logger.info("Updated admin password from env")

    # seed default subjects
    default_subjects = [
        {"name": "Python Full Stack", "code": "PFS", "description": "Python, Django, React full stack"},
        {"name": "Data Analyst", "code": "DA", "description": "SQL, Excel, Python, Tableau"},
        {"name": "AI & ML", "code": "AIML", "description": "Machine Learning, Deep Learning, NLP"},
        {"name": "Java Full Stack", "code": "JFS", "description": "Java, Spring Boot, React"},
        {"name": "Power BI", "code": "PBI", "description": "Power BI, DAX, Data Modeling"},
    ]
    for s in default_subjects:
        if not await db.subjects.find_one({"code": s["code"]}):
            await db.subjects.insert_one({
                "id": new_id(),
                "name": s["name"],
                "code": s["code"],
                "description": s["description"],
                "cover_image": "",
                "trainer_id": None,
                "created_at": now_iso(),
            })

    init_storage()
    logger.info("NexLearn API started")

@app.on_event("shutdown")
async def shutdown():
    client.close()

# -----------------------------------------------------------------------------
# Auth endpoints
# -----------------------------------------------------------------------------
@api.post("/auth/signup")
async def signup(req: SignupRequest, response: Response):
    email = req.email.lower().strip()
    if len(req.password) < 6:
        raise HTTPException(400, "Password must be at least 6 characters")
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "Email already registered. Please sign in.")
    count = await db.users.count_documents({"role": "student"})
    student_id = f"NEX{1000 + count + 1}"
    user_doc = {
        "id": new_id(),
        "name": req.name.strip(),
        "email": email,
        "phone": req.phone,
        "role": "student",
        "student_id": student_id,
        "subject_ids": [],
        "password_hash": hash_password(req.password),
        "must_change_password": False,
        "created_at": now_iso(),
    }
    await db.users.insert_one(user_doc)
    token = create_token(user_doc["id"], user_doc["role"])
    response.set_cookie("access_token", token, httponly=True, secure=False, samesite="lax", max_age=60*60*24*7, path="/")
    return {"token": token, "user": public_user(user_doc)}

@api.post("/auth/login")
async def login(req: LoginRequest, response: Response):
    user = await db.users.find_one({"email": req.email.lower().strip()})
    if not user or not verify_password(req.password, user.get("password_hash", "")):
        raise HTTPException(401, "Invalid email or password")

    # Device binding (skipped for admin role to avoid lockout)
    if user["role"] != "admin" and req.device_id:
        devices = user.get("devices", [])
        existing = next((d for d in devices if d["device_id"] == req.device_id), None)
        if existing:
            if not existing.get("approved", False):
                raise HTTPException(403, "This device is awaiting administrator approval.")
            # update last_seen
            await db.users.update_one(
                {"id": user["id"], "devices.device_id": req.device_id},
                {"$set": {"devices.$.last_seen": now_iso()}},
            )
        else:
            # First device → auto-approve. Subsequent → pending.
            approved = len(devices) == 0
            new_device = {
                "device_id": req.device_id,
                "name": req.device_name or "Unknown device",
                "approved": approved,
                "added_at": now_iso(),
                "last_seen": now_iso(),
            }
            await db.users.update_one({"id": user["id"]}, {"$push": {"devices": new_device}})
            if not approved:
                raise HTTPException(403, "New device detected. Awaiting administrator approval.")

    token = create_token(user["id"], user["role"])
    response.set_cookie("access_token", token, httponly=True, secure=False, samesite="lax", max_age=60*60*24*7, path="/")
    return {"token": token, "user": public_user(user)}

@api.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}

@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return public_user(user)

@api.post("/auth/change-password")
async def change_password(req: ChangePasswordRequest, user: dict = Depends(get_current_user)):
    db_user = await db.users.find_one({"id": user["id"]})
    if not verify_password(req.current_password, db_user.get("password_hash", "")):
        raise HTTPException(400, "Current password is incorrect")
    if len(req.new_password) < 6:
        raise HTTPException(400, "New password must be at least 6 characters")
    await db.users.update_one({"id": user["id"]}, {"$set": {
        "password_hash": hash_password(req.new_password),
        "must_change_password": False,
    }})
    return {"ok": True}

# -----------------------------------------------------------------------------
# Admin: User management
# -----------------------------------------------------------------------------
@api.get("/users")
async def list_users(role: Optional[str] = None, _: dict = Depends(require_roles("admin", "trainer"))):
    q = {}
    if role:
        q["role"] = role
    users = await db.users.find(q, {"password_hash": 0, "_id": 0}).sort("created_at", -1).to_list(2000)
    return [public_user(u) for u in users]

@api.post("/users")
async def create_user(body: UserCreate, _: dict = Depends(require_roles("admin"))):
    email = body.email.lower().strip()
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "Email already exists")
    temp_password = body.password or f"Welcome@{uuid.uuid4().hex[:6]}"
    student_id = body.student_id
    if body.role == "student" and not student_id:
        count = await db.users.count_documents({"role": "student"})
        student_id = f"NEX{1000 + count + 1}"
    user_doc = {
        "id": new_id(),
        "name": body.name,
        "email": email,
        "phone": body.phone,
        "role": body.role,
        "student_id": student_id,
        "subject_ids": body.subject_ids,
        "password_hash": hash_password(temp_password),
        "must_change_password": True,
        "created_at": now_iso(),
    }
    await db.users.insert_one(user_doc)
    return {"user": public_user(user_doc), "temp_password": temp_password}

@api.patch("/users/{user_id}")
async def update_user(user_id: str, body: dict, _: dict = Depends(require_roles("admin"))):
    allowed = {k: v for k, v in body.items() if k in {"name", "phone", "subject_ids", "student_id"}}
    if "password" in body and body["password"]:
        allowed["password_hash"] = hash_password(body["password"])
        allowed["must_change_password"] = True
    await db.users.update_one({"id": user_id}, {"$set": allowed})
    u = await db.users.find_one({"id": user_id}, {"password_hash": 0, "_id": 0})
    return public_user(u)

@api.delete("/users/{user_id}")
async def delete_user(user_id: str, _: dict = Depends(require_roles("admin"))):
    await db.users.delete_one({"id": user_id})
    return {"ok": True}

@api.post("/users/{user_id}/reset-password")
async def reset_password(user_id: str, _: dict = Depends(require_roles("admin"))):
    temp = f"Reset@{uuid.uuid4().hex[:6]}"
    await db.users.update_one({"id": user_id}, {"$set": {
        "password_hash": hash_password(temp),
        "must_change_password": True,
    }})
    return {"temp_password": temp}

# -----------------------------------------------------------------------------
# Subjects
# -----------------------------------------------------------------------------
@api.get("/subjects")
async def list_subjects(user: dict = Depends(get_current_user)):
    subjects = await db.subjects.find({}, {"_id": 0}).sort("created_at", 1).to_list(500)
    # filter for students by enrolled
    if user["role"] == "student":
        enrolled = set(user.get("subject_ids", []))
        subjects = [s for s in subjects if s["id"] in enrolled]
    elif user["role"] == "trainer":
        subjects = [s for s in subjects if s.get("trainer_id") == user["id"] or s["id"] in user.get("subject_ids", [])]
    # attach trainer name
    trainer_ids = {s.get("trainer_id") for s in subjects if s.get("trainer_id")}
    trainers = {t["id"]: t["name"] for t in await db.users.find({"id": {"$in": list(trainer_ids)}}, {"_id": 0}).to_list(100)} if trainer_ids else {}
    for s in subjects:
        s["trainer_name"] = trainers.get(s.get("trainer_id"), "Unassigned")
    return subjects

@api.get("/subjects/{subject_id}")
async def get_subject(subject_id: str, _: dict = Depends(get_current_user)):
    s = await db.subjects.find_one({"id": subject_id}, {"_id": 0})
    if not s:
        raise HTTPException(404, "Subject not found")
    if s.get("trainer_id"):
        t = await db.users.find_one({"id": s["trainer_id"]}, {"_id": 0})
        s["trainer_name"] = t["name"] if t else "Unassigned"
    else:
        s["trainer_name"] = "Unassigned"
    return s

@api.post("/subjects")
async def create_subject(body: SubjectCreate, _: dict = Depends(require_roles("admin"))):
    if await db.subjects.find_one({"code": body.code}):
        raise HTTPException(400, "Subject code exists")
    doc = {
        "id": new_id(),
        "name": body.name,
        "code": body.code,
        "description": body.description or "",
        "cover_image": body.cover_image or "",
        "trainer_id": body.trainer_id,
        "created_at": now_iso(),
    }
    await db.subjects.insert_one(doc)
    return {k: v for k, v in doc.items() if k != "_id"}

@api.patch("/subjects/{subject_id}")
async def update_subject(subject_id: str, body: dict, _: dict = Depends(require_roles("admin"))):
    allowed = {k: v for k, v in body.items() if k in {"name", "description", "cover_image", "trainer_id"}}
    await db.subjects.update_one({"id": subject_id}, {"$set": allowed})
    return await db.subjects.find_one({"id": subject_id}, {"_id": 0})

@api.delete("/subjects/{subject_id}")
async def delete_subject(subject_id: str, _: dict = Depends(require_roles("admin"))):
    await db.subjects.delete_one({"id": subject_id})
    return {"ok": True}

# -----------------------------------------------------------------------------
# Materials (notes, pdfs, videos, links)
# -----------------------------------------------------------------------------
@api.get("/materials")
async def list_materials(subject_id: str = Query(...), _: dict = Depends(get_current_user)):
    items = await db.materials.find({"subject_id": subject_id}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return items

@api.post("/materials")
async def create_material(body: MaterialCreate, user: dict = Depends(require_roles("admin", "trainer"))):
    doc = body.model_dump()
    doc.update({"id": new_id(), "uploaded_by": user["id"], "uploaded_by_name": user["name"], "created_at": now_iso()})
    await db.materials.insert_one(doc)
    return {k: v for k, v in doc.items() if k != "_id"}

@api.delete("/materials/{material_id}")
async def delete_material(material_id: str, _: dict = Depends(require_roles("admin", "trainer"))):
    await db.materials.delete_one({"id": material_id})
    return {"ok": True}

# -----------------------------------------------------------------------------
# Upload
# -----------------------------------------------------------------------------
@api.post("/upload")
async def upload(file: UploadFile = File(...), folder: str = Form("misc"), user: dict = Depends(get_current_user)):
    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else "bin"
    path = f"{APP_NAME}/{folder}/{user['id']}/{uuid.uuid4()}.{ext}"
    data = await file.read()
    result = put_object(path, data, file.content_type or "application/octet-stream")
    await db.files.insert_one({
        "id": new_id(),
        "storage_path": result["path"],
        "original_filename": file.filename,
        "content_type": file.content_type,
        "size": result.get("size", len(data)),
        "uploaded_by": user["id"],
        "folder": folder,
        "is_deleted": False,
        "created_at": now_iso(),
    })
    return {"path": result["path"], "size": result.get("size", len(data)), "filename": file.filename}

@api.get("/files/{path:path}")
async def download(path: str, user: dict = Depends(get_current_user)):
    data, ctype = get_object(path)
    return Response(content=data, media_type=ctype)

# -----------------------------------------------------------------------------
# Assignments
# -----------------------------------------------------------------------------
@api.get("/assignments")
async def list_assignments(subject_id: Optional[str] = None, user: dict = Depends(get_current_user)):
    q = {}
    if subject_id:
        q["subject_id"] = subject_id
    elif user["role"] == "student":
        q["subject_id"] = {"$in": user.get("subject_ids", [])}
    items = await db.assignments.find(q, {"_id": 0}).sort("deadline", 1).to_list(500)
    # attach submission status for student
    if user["role"] == "student":
        subs = await db.submissions.find({"student_id": user["id"], "assignment_id": {"$in": [a["id"] for a in items]}}, {"_id": 0}).to_list(500)
        sub_map = {s["assignment_id"]: s for s in subs}
        for a in items:
            a["my_submission"] = sub_map.get(a["id"])
    return items

@api.post("/assignments")
async def create_assignment(body: AssignmentCreate, user: dict = Depends(require_roles("admin", "trainer"))):
    doc = body.model_dump()
    doc.update({
        "id": new_id(),
        "created_by": user["id"],
        "created_by_name": user["name"],
        "created_at": now_iso(),
    })
    await db.assignments.insert_one(doc)
    return {k: v for k, v in doc.items() if k != "_id"}

@api.delete("/assignments/{assignment_id}")
async def delete_assignment(assignment_id: str, _: dict = Depends(require_roles("admin", "trainer"))):
    await db.assignments.delete_one({"id": assignment_id})
    await db.submissions.delete_many({"assignment_id": assignment_id})
    return {"ok": True}

@api.post("/submissions")
async def submit_assignment(body: SubmissionCreate, user: dict = Depends(require_roles("student"))):
    existing = await db.submissions.find_one({"assignment_id": body.assignment_id, "student_id": user["id"]})
    if existing:
        await db.submissions.update_one(
            {"id": existing["id"]},
            {"$set": {"content": body.content, "file_path": body.file_path, "submitted_at": now_iso()}},
        )
        return await db.submissions.find_one({"id": existing["id"]}, {"_id": 0})
    doc = {
        "id": new_id(),
        "assignment_id": body.assignment_id,
        "student_id": user["id"],
        "student_name": user["name"],
        "content": body.content,
        "file_path": body.file_path,
        "submitted_at": now_iso(),
        "marks": None,
        "feedback": "",
        "graded": False,
    }
    await db.submissions.insert_one(doc)
    return {k: v for k, v in doc.items() if k != "_id"}

@api.get("/submissions")
async def list_submissions(assignment_id: str = Query(...), _: dict = Depends(require_roles("admin", "trainer"))):
    items = await db.submissions.find({"assignment_id": assignment_id}, {"_id": 0}).to_list(1000)
    return items

@api.post("/submissions/{submission_id}/grade")
async def grade_submission(submission_id: str, body: SubmissionGrade, _: dict = Depends(require_roles("admin", "trainer"))):
    await db.submissions.update_one({"id": submission_id}, {"$set": {
        "marks": body.marks, "feedback": body.feedback, "graded": True, "graded_at": now_iso(),
    }})
    return await db.submissions.find_one({"id": submission_id}, {"_id": 0})

# -----------------------------------------------------------------------------
# Attendance
# -----------------------------------------------------------------------------
@api.post("/attendance")
async def mark_attendance(body: AttendanceMark, user: dict = Depends(require_roles("admin", "trainer"))):
    for rec in body.records:
        await db.attendance.update_one(
            {"subject_id": body.subject_id, "date": body.date, "student_id": rec["student_id"]},
            {"$set": {
                "id": rec.get("id") or new_id(),
                "subject_id": body.subject_id,
                "date": body.date,
                "student_id": rec["student_id"],
                "status": rec.get("status", "present"),
                "marked_by": user["id"],
                "marked_at": now_iso(),
            }},
            upsert=True,
        )
    return {"ok": True, "count": len(body.records)}

@api.get("/attendance")
async def get_attendance(subject_id: Optional[str] = None, student_id: Optional[str] = None, date: Optional[str] = None, user: dict = Depends(get_current_user)):
    q = {}
    if subject_id: q["subject_id"] = subject_id
    if date: q["date"] = date
    if student_id:
        q["student_id"] = student_id
    elif user["role"] == "student":
        q["student_id"] = user["id"]
    items = await db.attendance.find(q, {"_id": 0}).sort("date", -1).to_list(2000)
    return items

@api.get("/attendance/summary")
async def attendance_summary(student_id: Optional[str] = None, user: dict = Depends(get_current_user)):
    sid = student_id if (student_id and user["role"] in {"admin", "trainer"}) else user["id"]
    records = await db.attendance.find({"student_id": sid}, {"_id": 0}).to_list(5000)
    by_subject: dict = {}
    for r in records:
        b = by_subject.setdefault(r["subject_id"], {"total": 0, "present": 0, "absent": 0, "late": 0})
        b["total"] += 1
        b[r.get("status", "present")] = b.get(r.get("status", "present"), 0) + 1
    # join subject names
    subj_ids = list(by_subject.keys())
    subjects = await db.subjects.find({"id": {"$in": subj_ids}}, {"_id": 0}).to_list(100) if subj_ids else []
    sname = {s["id"]: s["name"] for s in subjects}
    out = []
    for sid_, v in by_subject.items():
        pct = round((v["present"] / v["total"]) * 100, 1) if v["total"] else 0
        out.append({"subject_id": sid_, "subject_name": sname.get(sid_, "Unknown"), "percentage": pct, **v})
    return out

# -----------------------------------------------------------------------------
# Chat (subject-wise)
# -----------------------------------------------------------------------------
@api.get("/chat")
async def list_chat(subject_id: str = Query(...), user: dict = Depends(get_current_user)):
    # access check
    if user["role"] == "student" and subject_id not in user.get("subject_ids", []):
        raise HTTPException(403, "Not enrolled in this subject")
    msgs = await db.chat.find({"subject_id": subject_id}, {"_id": 0}).sort("created_at", 1).to_list(500)
    return msgs

@api.post("/chat")
async def post_chat(body: ChatMessageCreate, user: dict = Depends(get_current_user)):
    if user["role"] == "student" and body.subject_id not in user.get("subject_ids", []):
        raise HTTPException(403, "Not enrolled in this subject")
    doc = {
        "id": new_id(),
        "subject_id": body.subject_id,
        "text": body.text,
        "user_id": user["id"],
        "user_name": user["name"],
        "user_role": user["role"],
        "created_at": now_iso(),
    }
    await db.chat.insert_one(doc)
    return {k: v for k, v in doc.items() if k != "_id"}

# -----------------------------------------------------------------------------
# Live classes
# -----------------------------------------------------------------------------
@api.get("/live-classes")
async def list_live(subject_id: Optional[str] = None, user: dict = Depends(get_current_user)):
    q = {}
    if subject_id:
        q["subject_id"] = subject_id
    elif user["role"] == "student":
        q["subject_id"] = {"$in": user.get("subject_ids", [])}
    items = await db.live_classes.find(q, {"_id": 0}).sort("scheduled_at", -1).to_list(200)
    return items

@api.post("/live-classes")
async def create_live(body: LiveClassCreate, user: dict = Depends(require_roles("admin", "trainer"))):
    doc = body.model_dump()
    doc.update({"id": new_id(), "created_by": user["id"], "created_at": now_iso()})
    await db.live_classes.insert_one(doc)
    return {k: v for k, v in doc.items() if k != "_id"}

@api.delete("/live-classes/{class_id}")
async def delete_live(class_id: str, _: dict = Depends(require_roles("admin", "trainer"))):
    await db.live_classes.delete_one({"id": class_id})
    return {"ok": True}

# -----------------------------------------------------------------------------
# Placements / Jobs
# -----------------------------------------------------------------------------
@api.get("/jobs")
async def list_jobs(_: dict = Depends(get_current_user)):
    items = await db.jobs.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return items

@api.post("/jobs")
async def create_job(body: JobCreate, user: dict = Depends(require_roles("admin"))):
    doc = body.model_dump()
    doc.update({"id": new_id(), "created_by": user["id"], "created_at": now_iso()})
    await db.jobs.insert_one(doc)
    return {k: v for k, v in doc.items() if k != "_id"}

@api.delete("/jobs/{job_id}")
async def delete_job(job_id: str, _: dict = Depends(require_roles("admin"))):
    await db.jobs.delete_one({"id": job_id})
    return {"ok": True}

@api.post("/applications")
async def apply_job(body: JobApplicationCreate, user: dict = Depends(require_roles("student"))):
    existing = await db.applications.find_one({"job_id": body.job_id, "student_id": user["id"]})
    if existing:
        raise HTTPException(400, "Already applied")
    doc = {
        "id": new_id(),
        "job_id": body.job_id,
        "student_id": user["id"],
        "student_name": user["name"],
        "cover_note": body.cover_note,
        "resume_path": body.resume_path,
        "status": "submitted",
        "created_at": now_iso(),
    }
    await db.applications.insert_one(doc)
    return {k: v for k, v in doc.items() if k != "_id"}

@api.get("/applications")
async def list_applications(job_id: Optional[str] = None, user: dict = Depends(get_current_user)):
    q = {}
    if user["role"] == "student":
        q["student_id"] = user["id"]
    elif job_id:
        q["job_id"] = job_id
    items = await db.applications.find(q, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return items

# -----------------------------------------------------------------------------
# Analytics (admin)
# -----------------------------------------------------------------------------
@api.get("/analytics/summary")
async def analytics_summary(_: dict = Depends(require_roles("admin"))):
    total_students = await db.users.count_documents({"role": "student"})
    total_trainers = await db.users.count_documents({"role": "trainer"})
    total_subjects = await db.subjects.count_documents({})
    total_assignments = await db.assignments.count_documents({})
    total_jobs = await db.jobs.count_documents({})
    total_applications = await db.applications.count_documents({})

    # attendance by subject
    pipeline = [
        {"$group": {
            "_id": "$subject_id",
            "total": {"$sum": 1},
            "present": {"$sum": {"$cond": [{"$eq": ["$status", "present"]}, 1, 0]}},
        }},
    ]
    rows = await db.attendance.aggregate(pipeline).to_list(100)
    subj_ids = [r["_id"] for r in rows]
    subjects = await db.subjects.find({"id": {"$in": subj_ids}}, {"_id": 0}).to_list(100) if subj_ids else []
    sname = {s["id"]: s["name"] for s in subjects}
    attendance_by_subject = [{
        "subject": sname.get(r["_id"], "Unknown"),
        "percentage": round((r["present"] / r["total"]) * 100, 1) if r["total"] else 0,
        "total": r["total"], "present": r["present"],
    } for r in rows]

    # Enrollments per subject
    enroll_pipeline = [
        {"$match": {"role": "student"}},
        {"$unwind": "$subject_ids"},
        {"$group": {"_id": "$subject_ids", "count": {"$sum": 1}}},
    ]
    enr = await db.users.aggregate(enroll_pipeline).to_list(100)
    all_subjects = await db.subjects.find({}, {"_id": 0}).to_list(100)
    sn = {s["id"]: s["name"] for s in all_subjects}
    enrollments = [{"subject": sn.get(r["_id"], "Unknown"), "students": r["count"]} for r in enr]

    return {
        "totals": {
            "students": total_students,
            "trainers": total_trainers,
            "subjects": total_subjects,
            "assignments": total_assignments,
            "jobs": total_jobs,
            "applications": total_applications,
        },
        "attendance_by_subject": attendance_by_subject,
        "enrollments": enrollments,
    }

# -----------------------------------------------------------------------------
# Device Management (admin)
# -----------------------------------------------------------------------------
@api.get("/users/{user_id}/devices")
async def list_devices(user_id: str, _: dict = Depends(require_roles("admin"))):
    u = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not u:
        raise HTTPException(404, "User not found")
    return u.get("devices", [])

@api.post("/users/{user_id}/devices/{device_id}/approve")
async def approve_device(user_id: str, device_id: str, _: dict = Depends(require_roles("admin"))):
    res = await db.users.update_one(
        {"id": user_id, "devices.device_id": device_id},
        {"$set": {"devices.$.approved": True}},
    )
    if res.matched_count == 0:
        raise HTTPException(404, "Device not found")
    return {"ok": True}

@api.delete("/users/{user_id}/devices/{device_id}")
async def revoke_device(user_id: str, device_id: str, _: dict = Depends(require_roles("admin"))):
    await db.users.update_one(
        {"id": user_id},
        {"$pull": {"devices": {"device_id": device_id}}},
    )
    return {"ok": True}

@api.get("/pending-devices")
async def pending_devices(_: dict = Depends(require_roles("admin"))):
    """Return users that have any pending (unapproved) devices."""
    users = await db.users.find({"devices.approved": False}, {"_id": 0, "password_hash": 0}).to_list(500)
    out = []
    for u in users:
        pending = [d for d in u.get("devices", []) if not d.get("approved")]
        if pending:
            out.append({
                "user_id": u["id"],
                "name": u["name"],
                "email": u["email"],
                "role": u["role"],
                "pending_devices": pending,
            })
    return out

# -----------------------------------------------------------------------------
# Exams (MCQ)
# -----------------------------------------------------------------------------
class ExamCreate(BaseModel):
    subject_id: str
    title: str
    duration_min: int = 30
    questions: List[dict]  # [{q, options:[str], correct_index:int}]

class ExamSubmit(BaseModel):
    answers: List[int]  # selected option indices, -1 for unanswered

@api.get("/exams")
async def list_exams(subject_id: Optional[str] = None, user: dict = Depends(get_current_user)):
    q = {}
    if subject_id:
        q["subject_id"] = subject_id
    elif user["role"] == "student":
        q["subject_id"] = {"$in": user.get("subject_ids", [])}
    exams = await db.exams.find(q, {"_id": 0, "questions.correct_index": 0} if user["role"] == "student" else {"_id": 0}).sort("created_at", -1).to_list(200)
    if user["role"] == "student":
        attempts = await db.exam_attempts.find({"student_id": user["id"]}, {"_id": 0}).to_list(500)
        amap = {a["exam_id"]: a for a in attempts}
        for e in exams:
            e["my_attempt"] = amap.get(e["id"])
    return exams

@api.get("/exams/{exam_id}")
async def get_exam(exam_id: str, user: dict = Depends(get_current_user)):
    proj = {"_id": 0}
    if user["role"] == "student":
        proj["questions.correct_index"] = 0
    e = await db.exams.find_one({"id": exam_id}, proj)
    if not e:
        raise HTTPException(404, "Exam not found")
    return e

@api.post("/exams")
async def create_exam(body: ExamCreate, user: dict = Depends(require_roles("admin", "trainer"))):
    doc = body.model_dump()
    doc.update({
        "id": new_id(),
        "created_by": user["id"],
        "created_by_name": user["name"],
        "created_at": now_iso(),
    })
    await db.exams.insert_one(doc)
    return {k: v for k, v in doc.items() if k != "_id"}

@api.delete("/exams/{exam_id}")
async def delete_exam(exam_id: str, _: dict = Depends(require_roles("admin", "trainer"))):
    await db.exams.delete_one({"id": exam_id})
    await db.exam_attempts.delete_many({"exam_id": exam_id})
    return {"ok": True}

@api.post("/exams/{exam_id}/submit")
async def submit_exam(exam_id: str, body: ExamSubmit, user: dict = Depends(require_roles("student"))):
    exam = await db.exams.find_one({"id": exam_id}, {"_id": 0})
    if not exam:
        raise HTTPException(404, "Exam not found")
    existing = await db.exam_attempts.find_one({"exam_id": exam_id, "student_id": user["id"]})
    if existing:
        raise HTTPException(400, "You have already submitted this exam")
    qs = exam.get("questions", [])
    correct = 0
    detail = []
    for i, q in enumerate(qs):
        sel = body.answers[i] if i < len(body.answers) else -1
        ok = sel == q.get("correct_index")
        if ok:
            correct += 1
        detail.append({"question": q.get("q"), "selected": sel, "correct_index": q.get("correct_index"), "is_correct": ok})
    total = len(qs)
    score = round((correct / total) * 100, 1) if total else 0
    attempt = {
        "id": new_id(),
        "exam_id": exam_id,
        "exam_title": exam.get("title"),
        "subject_id": exam.get("subject_id"),
        "student_id": user["id"],
        "student_name": user["name"],
        "answers": body.answers,
        "correct": correct,
        "total": total,
        "score": score,
        "detail": detail,
        "submitted_at": now_iso(),
    }
    await db.exam_attempts.insert_one(attempt)
    return {k: v for k, v in attempt.items() if k != "_id"}

@api.get("/exams/{exam_id}/attempts")
async def list_attempts(exam_id: str, _: dict = Depends(require_roles("admin", "trainer"))):
    attempts = await db.exam_attempts.find({"exam_id": exam_id}, {"_id": 0}).sort("submitted_at", -1).to_list(500)
    return attempts

# -----------------------------------------------------------------------------
# AI Doubt Support (Claude Sonnet 4.5)
# -----------------------------------------------------------------------------
class AiQuery(BaseModel):
    question: str
    subject_id: Optional[str] = None
    session_id: Optional[str] = None

@api.post("/ai/ask")
async def ai_ask(body: AiQuery, user: dict = Depends(get_current_user)):
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    if not EMERGENT_LLM_KEY:
        raise HTTPException(500, "AI not configured")

    subject_context = ""
    if body.subject_id:
        sub = await db.subjects.find_one({"id": body.subject_id}, {"_id": 0})
        if sub:
            subject_context = f"\nSubject context: {sub['name']} ({sub.get('description', '')})."

    session_id = body.session_id or f"{user['id']}-default"

    system_message = (
        "You are NexLearn AI Tutor, a friendly, concise, and supportive coding & data-science tutor "
        "for students of a training institute. Always explain step by step with small examples. "
        "If the student asks something outside the course, gently redirect to their training topics. "
        f"The student name is {user['name']}.{subject_context}"
    )

    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id,
        system_message=system_message,
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")

    try:
        reply = await chat.send_message(UserMessage(text=body.question))
    except Exception as e:
        logger.exception("AI error")
        raise HTTPException(500, f"AI error: {e}")

    # persist conversation
    await db.ai_conversations.insert_one({
        "id": new_id(),
        "user_id": user["id"],
        "session_id": session_id,
        "subject_id": body.subject_id,
        "question": body.question,
        "answer": reply,
        "created_at": now_iso(),
    })
    return {"answer": reply, "session_id": session_id}

@api.get("/ai/history")
async def ai_history(session_id: Optional[str] = None, user: dict = Depends(get_current_user)):
    q = {"user_id": user["id"]}
    if session_id:
        q["session_id"] = session_id
    items = await db.ai_conversations.find(q, {"_id": 0}).sort("created_at", -1).to_list(50)
    return items

# -----------------------------------------------------------------------------
# WebSocket Chat (subject-wise, real-time)
# -----------------------------------------------------------------------------
class _WSManager:
    def __init__(self):
        self.rooms: dict = {}  # subject_id -> set[WebSocket]
    async def connect(self, subject_id: str, ws: WebSocket):
        await ws.accept()
        self.rooms.setdefault(subject_id, set()).add(ws)
    def disconnect(self, subject_id: str, ws: WebSocket):
        room = self.rooms.get(subject_id)
        if room and ws in room:
            room.remove(ws)
    async def broadcast(self, subject_id: str, message: dict):
        dead = []
        for ws in list(self.rooms.get(subject_id, set())):
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(subject_id, ws)

ws_manager = _WSManager()

@app.websocket("/api/ws/chat/{subject_id}")
async def ws_chat(websocket: WebSocket, subject_id: str, token: Optional[str] = Query(None)):
    if not token:
        await websocket.close(code=4401)
        return
    try:
        payload = pyjwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except Exception:
        await websocket.close(code=4401)
        return
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user:
        await websocket.close(code=4401)
        return
    if user["role"] == "student" and subject_id not in user.get("subject_ids", []):
        await websocket.close(code=4403)
        return

    await ws_manager.connect(subject_id, websocket)
    try:
        # Send last 50 messages on connect
        history = await db.chat.find({"subject_id": subject_id}, {"_id": 0}).sort("created_at", 1).to_list(100)
        await websocket.send_json({"type": "history", "messages": history})

        while True:
            data = await websocket.receive_json()
            text = (data.get("text") or "").strip()
            if not text:
                continue
            doc = {
                "id": new_id(),
                "subject_id": subject_id,
                "text": text,
                "user_id": user["id"],
                "user_name": user["name"],
                "user_role": user["role"],
                "created_at": now_iso(),
            }
            await db.chat.insert_one(doc)
            await ws_manager.broadcast(subject_id, {"type": "message", "message": {k: v for k, v in doc.items() if k != "_id"}})
    except WebSocketDisconnect:
        ws_manager.disconnect(subject_id, websocket)
    except Exception:
        ws_manager.disconnect(subject_id, websocket)

@api.get("/")
async def root():
    return {"app": "NexLearn", "status": "ok"}

# -----------------------------------------------------------------------------
# Notifications
# -----------------------------------------------------------------------------
@api.get("/notifications")
async def list_notifications(user: dict = Depends(get_current_user)):
    q = {"$or": [{"target_role": "all"}, {"target_role": user["role"]}]}
    items = await db.notifications.find(q, {"_id": 0}).sort("created_at", -1).to_list(100)
    return items

@api.post("/notifications")
async def create_notification(body: NotificationCreate, user: dict = Depends(require_roles("admin"))):
    doc = body.model_dump()
    doc.update({"id": new_id(), "created_by": user["id"], "created_by_name": user["name"], "created_at": now_iso()})
    await db.notifications.insert_one(doc)
    return {k: v for k, v in doc.items() if k != "_id"}

@api.delete("/notifications/{nid}")
async def delete_notification(nid: str, _: dict = Depends(require_roles("admin"))):
    await db.notifications.delete_one({"id": nid})
    return {"ok": True}

# -----------------------------------------------------------------------------
# Batches
# -----------------------------------------------------------------------------
@api.get("/batches")
async def list_batches(user: dict = Depends(get_current_user)):
    q = {}
    if user["role"] == "student":
        q["student_ids"] = user["id"]
    items = await db.batches.find(q, {"_id": 0}).sort("created_at", -1).to_list(200)
    return items

@api.post("/batches")
async def create_batch(body: BatchCreate, user: dict = Depends(require_roles("admin"))):
    doc = body.model_dump()
    doc.update({"id": new_id(), "created_by": user["id"], "created_at": now_iso()})
    await db.batches.insert_one(doc)
    return {k: v for k, v in doc.items() if k != "_id"}

@api.patch("/batches/{bid}")
async def update_batch(bid: str, body: dict, _: dict = Depends(require_roles("admin"))):
    allowed = {k: v for k, v in body.items() if k in {"name", "course_subject_ids", "student_ids", "start_date", "end_date"}}
    await db.batches.update_one({"id": bid}, {"$set": allowed})
    return await db.batches.find_one({"id": bid}, {"_id": 0})

@api.delete("/batches/{bid}")
async def delete_batch(bid: str, _: dict = Depends(require_roles("admin"))):
    await db.batches.delete_one({"id": bid})
    return {"ok": True}

# -----------------------------------------------------------------------------
# Mount
# -----------------------------------------------------------------------------
app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
