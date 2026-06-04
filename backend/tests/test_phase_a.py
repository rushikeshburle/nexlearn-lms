"""NexLearn Phase A backend tests: device binding, change-password, exams, AI, WebSocket."""
import os
import json
import uuid
import asyncio
import pytest
import requests

try:
    import websockets
except ImportError:
    websockets = None

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://skill-hub-platform.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"
WS_HOST = BASE_URL.replace("https://", "").replace("http://", "")
WS_SCHEME = "wss" if BASE_URL.startswith("https") else "ws"

ADMIN_EMAIL = "admin@nexlearn.com"
ADMIN_PASSWORD = "Admin@123"

state = {}


def _h(token):
    return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}


# ---------------- Setup: admin login, fetch subjects, create test student ----------------
def test_admin_login():
    r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, r.text
    state["admin_token"] = r.json()["token"]


def test_fetch_pfs_subject():
    r = requests.get(f"{API}/subjects", headers=_h(state["admin_token"]))
    assert r.status_code == 200
    pfs = next((s for s in r.json() if s["code"] == "PFS"), None)
    assert pfs, "PFS not found"
    state["pfs_id"] = pfs["id"]


def test_admin_creates_student_for_phase_a():
    email = f"TEST_pa_stu_{uuid.uuid4().hex[:8]}@example.com"
    r = requests.post(f"{API}/users", json={
        "name": "PhaseA Student", "email": email, "role": "student",
        "subject_ids": [state["pfs_id"]],
    }, headers=_h(state["admin_token"]))
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["user"]["must_change_password"] is True, "must_change_password should be True for admin-created user"
    state["stu_email"] = email
    state["stu_temp_pw"] = body["temp_password"]
    state["stu_user_id"] = body["user"]["id"]


# ---------------- Device binding ----------------
def test_first_device_auto_approved():
    """Login with DEV1 → first device, auto-approved, returns token."""
    r = requests.post(f"{API}/auth/login", json={
        "email": state["stu_email"], "password": state["stu_temp_pw"],
        "device_id": "DEV1", "device_name": "Test Laptop",
    })
    assert r.status_code == 200, r.text
    data = r.json()
    assert "token" in data
    state["stu_token_dev1"] = data["token"]


def test_second_device_blocked_pending():
    """Login with DEV2 → 403 awaiting approval."""
    r = requests.post(f"{API}/auth/login", json={
        "email": state["stu_email"], "password": state["stu_temp_pw"],
        "device_id": "DEV2", "device_name": "Test Phone",
    })
    assert r.status_code == 403, r.text
    assert "approval" in r.text.lower() or "approval" in r.json().get("detail", "").lower()


def test_dev1_still_works():
    """DEV1 still succeeds while DEV2 is pending."""
    r = requests.post(f"{API}/auth/login", json={
        "email": state["stu_email"], "password": state["stu_temp_pw"],
        "device_id": "DEV1",
    })
    assert r.status_code == 200, r.text


def test_pending_devices_admin_view():
    r = requests.get(f"{API}/pending-devices", headers=_h(state["admin_token"]))
    assert r.status_code == 200, r.text
    entries = r.json()
    me_entry = next((e for e in entries if e["user_id"] == state["stu_user_id"]), None)
    assert me_entry, f"Expected pending entry for our test student in {entries}"
    pending_ids = [d["device_id"] for d in me_entry["pending_devices"]]
    assert "DEV2" in pending_ids


def test_pending_devices_forbidden_for_student():
    r = requests.get(f"{API}/pending-devices", headers=_h(state["stu_token_dev1"]))
    assert r.status_code == 403


def test_approve_device_and_login_dev2():
    r = requests.post(
        f"{API}/users/{state['stu_user_id']}/devices/DEV2/approve",
        headers=_h(state["admin_token"]),
    )
    assert r.status_code == 200, r.text
    # Now DEV2 login should succeed
    r2 = requests.post(f"{API}/auth/login", json={
        "email": state["stu_email"], "password": state["stu_temp_pw"],
        "device_id": "DEV2",
    })
    assert r2.status_code == 200, r2.text


def test_approve_unknown_device_404():
    r = requests.post(
        f"{API}/users/{state['stu_user_id']}/devices/NOPE/approve",
        headers=_h(state["admin_token"]),
    )
    assert r.status_code == 404


# ---------------- Force change password ----------------
def test_must_change_password_then_change():
    # me with stu token shows must_change_password=true
    r = requests.get(f"{API}/auth/me", headers=_h(state["stu_token_dev1"]))
    assert r.status_code == 200
    assert r.json()["must_change_password"] is True

    # Change password
    new_pw = "NewPass@123"
    r2 = requests.post(f"{API}/auth/change-password", json={
        "current_password": state["stu_temp_pw"], "new_password": new_pw,
    }, headers=_h(state["stu_token_dev1"]))
    assert r2.status_code == 200, r2.text

    # Re-check me
    r3 = requests.get(f"{API}/auth/me", headers=_h(state["stu_token_dev1"]))
    assert r3.status_code == 200
    assert r3.json()["must_change_password"] is False

    # Old password no longer works
    r4 = requests.post(f"{API}/auth/login", json={
        "email": state["stu_email"], "password": state["stu_temp_pw"], "device_id": "DEV1",
    })
    assert r4.status_code == 401

    # New password works
    r5 = requests.post(f"{API}/auth/login", json={
        "email": state["stu_email"], "password": new_pw, "device_id": "DEV1",
    })
    assert r5.status_code == 200
    state["stu_password"] = new_pw
    state["stu_token"] = r5.json()["token"]


def test_change_password_wrong_current():
    r = requests.post(f"{API}/auth/change-password", json={
        "current_password": "wrong", "new_password": "AnotherPass@1",
    }, headers=_h(state["stu_token"]))
    assert r.status_code == 400


# ---------------- MCQ Exams ----------------
def test_admin_creates_exam():
    payload = {
        "subject_id": state["pfs_id"],
        "title": "TEST MCQ Exam",
        "duration_min": 10,
        "questions": [
            {"q": "2+2=?", "options": ["3", "4", "5", "6"], "correct_index": 1},
            {"q": "Capital of France?", "options": ["Berlin", "Paris", "Rome", "Madrid"], "correct_index": 1},
        ],
    }
    r = requests.post(f"{API}/exams", json=payload, headers=_h(state["admin_token"]))
    assert r.status_code == 200, r.text
    state["exam_id"] = r.json()["id"]


def test_student_lists_exams_no_correct_index():
    r = requests.get(f"{API}/exams", headers=_h(state["stu_token"]))
    assert r.status_code == 200, r.text
    exams = r.json()
    found = [e for e in exams if e["id"] == state["exam_id"]]
    assert found, "exam not visible to enrolled student"
    for q in found[0]["questions"]:
        assert "correct_index" not in q, "correct_index leaked to student"


def test_student_submits_exam():
    r = requests.post(
        f"{API}/exams/{state['exam_id']}/submit",
        json={"answers": [1, 0]},  # 1st correct, 2nd wrong
        headers=_h(state["stu_token"]),
    )
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["correct"] == 1
    assert data["total"] == 2
    assert data["score"] == 50.0
    assert len(data["detail"]) == 2
    assert data["detail"][0]["is_correct"] is True
    assert data["detail"][1]["is_correct"] is False


def test_student_cannot_resubmit():
    r = requests.post(
        f"{API}/exams/{state['exam_id']}/submit",
        json={"answers": [1, 1]},
        headers=_h(state["stu_token"]),
    )
    assert r.status_code == 400


def test_trainer_lists_attempts():
    r = requests.get(
        f"{API}/exams/{state['exam_id']}/attempts",
        headers=_h(state["admin_token"]),
    )
    assert r.status_code == 200
    assert len(r.json()) >= 1


def test_student_cannot_create_exam():
    r = requests.post(f"{API}/exams", json={
        "subject_id": state["pfs_id"], "title": "x", "duration_min": 5, "questions": []
    }, headers=_h(state["stu_token"]))
    assert r.status_code == 403


# ---------------- AI Doubt (Claude Sonnet 4.5) ----------------
def test_ai_ask_returns_answer():
    r = requests.post(f"{API}/ai/ask", json={
        "question": "In one sentence, what is a Python list?",
        "subject_id": state["pfs_id"],
    }, headers=_h(state["stu_token"]), timeout=90)
    assert r.status_code == 200, r.text
    data = r.json()
    assert isinstance(data.get("answer"), str) and len(data["answer"]) > 5
    assert data.get("session_id")
    state["ai_session_id"] = data["session_id"]


def test_ai_history_returns_conversation():
    r = requests.get(f"{API}/ai/history", headers=_h(state["stu_token"]))
    assert r.status_code == 200, r.text
    items = r.json()
    assert len(items) >= 1
    assert any("Python list" in (it.get("question") or "") for it in items)


# ---------------- WebSocket chat ----------------
@pytest.mark.asyncio
async def test_ws_chat_history_and_send():
    if websockets is None:
        pytest.skip("websockets package not installed")
    token = state["stu_token"]
    url = f"{WS_SCHEME}://{WS_HOST}/api/ws/chat/{state['pfs_id']}?token={token}"
    async with websockets.connect(url, open_timeout=15) as ws:
        # 1st frame should be history
        first = json.loads(await asyncio.wait_for(ws.recv(), timeout=10))
        assert first["type"] == "history"
        assert isinstance(first.get("messages"), list)
        # Send a message
        text = f"hello-ws-{uuid.uuid4().hex[:6]}"
        await ws.send(json.dumps({"text": text}))
        # Receive broadcast
        msg = json.loads(await asyncio.wait_for(ws.recv(), timeout=10))
        assert msg["type"] == "message"
        assert msg["message"]["text"] == text
        assert msg["message"]["user_role"] == "student"


@pytest.mark.asyncio
async def test_ws_missing_token_rejected():
    if websockets is None:
        pytest.skip("websockets package not installed")
    url = f"{WS_SCHEME}://{WS_HOST}/api/ws/chat/{state['pfs_id']}"
    with pytest.raises(Exception):
        async with websockets.connect(url, open_timeout=10) as ws:
            await asyncio.wait_for(ws.recv(), timeout=5)


@pytest.mark.asyncio
async def test_ws_invalid_token_rejected():
    if websockets is None:
        pytest.skip("websockets package not installed")
    url = f"{WS_SCHEME}://{WS_HOST}/api/ws/chat/{state['pfs_id']}?token=garbage"
    with pytest.raises(Exception):
        async with websockets.connect(url, open_timeout=10) as ws:
            await asyncio.wait_for(ws.recv(), timeout=5)
