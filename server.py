import json
import uuid
from datetime import UTC, datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse


ROOT = Path(__file__).resolve().parent
DB_PATH = ROOT / "db.json"
PORT = 3000
INTERNAL_ROLES = {"Admin", "Strategist", "Producer", "Editor", "Designer"}

MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
}


def read_db():
    return json.loads(DB_PATH.read_text(encoding="utf-8"))


def write_db(data):
    DB_PATH.write_text(f"{json.dumps(data, indent=2)}\n", encoding="utf-8")


def estimate_budget(deliverables):
    numbers = []
    current = ""

    for char in deliverables or "":
        if char.isdigit():
            current += char
        elif current:
            numbers.append(int(current))
            current = ""

    if current:
        numbers.append(int(current))

    return max(2400, sum(numbers) * 450)


def utc_now():
    return datetime.now(UTC).isoformat().replace("+00:00", "Z")


def get_permissions(viewer):
    return {
        "canManageProjects": viewer["role"] in INTERNAL_ROLES,
        "canAssignTeam": viewer["role"] in {"Admin", "Strategist", "Producer"},
        "canViewInternalRoster": viewer["role"] in INTERNAL_ROLES,
    }


def get_context(data, organization_id=None, viewer_id=None):
    organizations = data["organizations"]
    organization = next(
        (item for item in organizations if item["id"] == organization_id),
        organizations[0],
    )

    users = [user for user in data["users"] if user["organizationId"] == organization["id"]]
    viewer = next((user for user in users if user["id"] == viewer_id), users[0])
    permissions = get_permissions(viewer)

    clients = [client for client in data["clients"] if client["organizationId"] == organization["id"]]
    internal_team = [user for user in users if user["role"] in INTERNAL_ROLES]

    projects = [project for project in data["projects"] if project["organizationId"] == organization["id"]]
    if viewer["role"] == "Client":
        projects = [project for project in projects if project["clientId"] == viewer["clientId"]]

    project_ids = {project["id"] for project in projects}
    messages = [
        message
        for message in data["messages"]
        if message["organizationId"] == organization["id"] and message["projectId"] in project_ids
    ]

    return {
        "organizations": organizations,
        "organization": organization,
        "users": users,
        "viewer": viewer,
        "clients": clients,
        "team": internal_team,
        "talents": data.get("talents", []),
        "projects": projects,
        "messages": messages,
        "permissions": permissions,
    }


def require_internal(viewer, action):
    if viewer["role"] not in INTERNAL_ROLES:
        raise PermissionError(f"Client portal users cannot {action}.")


def get_recommendations(project, team):
    recommendations = []

    for person in team:
        if person["role"] != "Editor":
            continue

        score = 50
        skills = set(person["skills"])
        platform_match = any(
            skill in skills
            for skill in [project["platform"], "Short-form", "Storytelling", "UGC", "Ads"]
        )
        if platform_match:
            score += 25
        if person["status"] == "Available":
            score += 15
        if person["loadPercent"] < 70:
            score += 10
        if project["priority"] == "High" and "Fast Turnarounds" in skills:
            score += 8

        recommendations.append(
            {
                "id": person["id"],
                "name": person["name"],
                "role": person["role"],
                "location": person["location"],
                "skills": person["skills"],
                "score": score,
                "reason": f"{'Skill match' if platform_match else 'Generalist fit'}, "
                f"{person['loadPercent']}% utilized, {person['status'].lower()}.",
            }
        )

    recommendations.sort(key=lambda item: item["score"], reverse=True)
    return recommendations[:3]


class RequestHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        parsed = urlparse(self.path)
        query = parse_qs(parsed.query)

        if parsed.path == "/api/bootstrap":
            data = read_db()
            context = get_context(
                data,
                first_value(query, "organizationId"),
                first_value(query, "viewerId"),
            )
            self.respond_json(200, context)
            return

        if parsed.path.startswith("/api/projects/") and parsed.path.endswith("/recommendations"):
            data = read_db()
            context = get_context(
                data,
                first_value(query, "organizationId"),
                first_value(query, "viewerId"),
            )
            require_internal(context["viewer"], "view staffing recommendations")

            project_id = parsed.path.strip("/").split("/")[2]
            project = next((item for item in context["projects"] if item["id"] == project_id), None)
            if not project:
                self.respond_json(404, {"error": "Project not found"})
                return

            self.respond_json(200, get_recommendations(project, context["team"]))
            return

        self.serve_static(parsed.path)

    def do_POST(self):
        parsed = urlparse(self.path)
        data = read_db()
        body = self.read_json()
        context = get_context(data, body.get("organizationId"), body.get("viewerId"))

        if parsed.path == "/api/projects":
            require_internal(context["viewer"], "create projects")

            project = {
                "id": str(uuid.uuid4()),
                "organizationId": context["organization"]["id"],
                "clientId": body.get("clientId"),
                "title": body.get("title"),
                "platform": body.get("platform", "Multi-platform"),
                "dueDate": body.get("dueDate"),
                "priority": body.get("priority", "Medium"),
                "deliverables": body.get("deliverables") or "Pending deliverables",
                "brief": body.get("brief") or "Creative brief coming soon.",
                "budget": estimate_budget(body.get("deliverables", "")),
                "stage": "incoming",
                "progress": 10,
                "assigneeIds": [],
                "editorId": "",
                "serviceNeeds": body.get("serviceNeeds", []),
                "talentSelections": [],
                "assets": [],
                "createdAt": utc_now(),
            }

            data["projects"].insert(0, project)
            data["messages"].insert(
                0,
                {
                    "id": str(uuid.uuid4()),
                    "organizationId": context["organization"]["id"],
                    "projectId": project["id"],
                    "senderId": context["viewer"]["id"],
                    "body": f"New project created for {project['title']}. Kickoff the client intake and staffing handoff.",
                    "createdAt": utc_now(),
                },
            )
            write_db(data)
            self.respond_json(201, project)
            return

        if parsed.path.startswith("/api/projects/") and parsed.path.endswith("/messages"):
            project_id = parsed.path.strip("/").split("/")[2]
            project = next((item for item in context["projects"] if item["id"] == project_id), None)
            if not project:
                self.respond_json(404, {"error": "Project not found"})
                return

            message = {
                "id": str(uuid.uuid4()),
                "organizationId": context["organization"]["id"],
                "projectId": project_id,
                "senderId": body.get("senderId"),
                "body": body.get("body"),
                "createdAt": utc_now(),
            }
            data["messages"].append(message)
            write_db(data)
            self.respond_json(201, message)
            return

        self.respond_json(404, {"error": "Route not found"})

    def do_PATCH(self):
        parsed = urlparse(self.path)
        if not parsed.path.startswith("/api/projects/") and not parsed.path.startswith("/api/talents/"):
            self.respond_json(404, {"error": "Route not found"})
            return

        data = read_db()
        body = self.read_json()
        context = get_context(data, body.get("organizationId"), body.get("viewerId"))
        require_internal(context["viewer"], "update internal project controls")

        if parsed.path.startswith("/api/talents/"):
            talent_id = parsed.path.strip("/").split("/")[2]
            talent = next((item for item in data.get("talents", []) if item["id"] == talent_id), None)
            if not talent:
                self.respond_json(404, {"error": "Talent not found"})
                return

            for field in ["nextAvailableDate", "availabilitySummary", "availabilityDays", "status"]:
                if field in body:
                    talent[field] = body[field]

            write_db(data)
            self.respond_json(200, talent)
            return

        project_id = parsed.path.strip("/").split("/")[2]
        project = next((item for item in data["projects"] if item["id"] == project_id), None)
        if not project or project["organizationId"] != context["organization"]["id"]:
            self.respond_json(404, {"error": "Project not found"})
            return

        for field in ["stage", "progress", "editorId", "assigneeIds", "serviceNeeds", "talentSelections", "assets", "schedule"]:
            if field in body:
                project[field] = body[field]

        write_db(data)
        self.respond_json(200, project)

    def serve_static(self, raw_path):
        path = Path(raw_path.lstrip("/") or "index.html")
        file_path = (ROOT / path).resolve()

        if ROOT not in file_path.parents and file_path != ROOT / "index.html":
            self.respond_json(403, {"error": "Forbidden"})
            return

        if not file_path.exists() or not file_path.is_file():
            self.respond_json(404, {"error": "Not found"})
            return

        self.send_response(200)
        self.send_header("Content-Type", MIME_TYPES.get(file_path.suffix, "application/octet-stream"))
        self.end_headers()
        self.wfile.write(file_path.read_bytes())

    def read_json(self):
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length) if length else b"{}"
        return json.loads(raw.decode("utf-8"))

    def respond_json(self, status, payload):
        encoded = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(encoded)))
        self.end_headers()
        self.wfile.write(encoded)

    def log_message(self, format, *args):
        return

    def handle_one_request(self):
        try:
            super().handle_one_request()
        except PermissionError as error:
            self.respond_json(403, {"error": str(error)})


def first_value(query, key):
    values = query.get(key, [])
    return values[0] if values else None


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", PORT), RequestHandler)
    print(f"Micro Mgmt running at http://127.0.0.1:{PORT}")
    server.serve_forever()
