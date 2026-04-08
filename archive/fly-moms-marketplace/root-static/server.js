const http = require("http");
const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");
const { URL } = require("url");

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DB_PATH = path.join(ROOT, "db.json");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (url.pathname.startsWith("/api/")) {
      await handleApi(req, res, url);
      return;
    }

    serveStatic(url.pathname, res);
  } catch (error) {
    respond(res, 500, { error: error.message });
  }
});

async function handleApi(req, res, url) {
  const method = req.method || "GET";
  const data = readDb();
  const segments = url.pathname.split("/").filter(Boolean);

  if (method === "GET" && url.pathname === "/api/bootstrap") {
    respond(res, 200, data);
    return;
  }

  if (method === "POST" && url.pathname === "/api/projects") {
    const body = await readBody(req);
    const project = {
      id: randomUUID(),
      clientId: body.clientId,
      title: body.title,
      platform: body.platform || "Multi-platform",
      dueDate: body.dueDate,
      priority: body.priority || "Medium",
      deliverables: body.deliverables || "Pending deliverables",
      brief: body.brief || "Creative brief coming soon.",
      budget: estimateBudget(body.deliverables),
      stage: "incoming",
      progress: 10,
      assigneeIds: [],
      editorId: "",
      createdAt: new Date().toISOString(),
    };

    data.projects.unshift(project);
    data.messages.unshift({
      id: randomUUID(),
      projectId: project.id,
      senderId: "team-1",
      body: `New project created for ${project.title}. Kickoff the client intake and staffing handoff.`,
      createdAt: new Date().toISOString(),
    });
    writeDb(data);
    respond(res, 201, project);
    return;
  }

  if (segments[1] === "projects" && segments[2]) {
    const projectId = segments[2];
    const project = data.projects.find((entry) => entry.id === projectId);

    if (!project) {
      respond(res, 404, { error: "Project not found" });
      return;
    }

    if (method === "PATCH" && segments.length === 3) {
      const body = await readBody(req);
      Object.assign(project, sanitizeProjectPatch(body));
      writeDb(data);
      respond(res, 200, project);
      return;
    }

    if (method === "POST" && segments[3] === "messages") {
      const body = await readBody(req);
      const message = {
        id: randomUUID(),
        projectId,
        senderId: body.senderId,
        body: body.body,
        createdAt: new Date().toISOString(),
      };
      data.messages.push(message);
      writeDb(data);
      respond(res, 201, message);
      return;
    }

    if (method === "GET" && segments[3] === "recommendations") {
      const recommendations = getRecommendations(project, data.team);
      respond(res, 200, recommendations);
      return;
    }
  }

  respond(res, 404, { error: "Route not found" });
}

function sanitizeProjectPatch(body) {
  const patch = {};

  if (typeof body.stage === "string") patch.stage = body.stage;
  if (typeof body.progress === "number") patch.progress = body.progress;
  if (typeof body.editorId === "string") patch.editorId = body.editorId;
  if (Array.isArray(body.assigneeIds)) patch.assigneeIds = body.assigneeIds;

  return patch;
}

function getRecommendations(project, team) {
  return team
    .filter((person) => person.role === "Editor")
    .map((person) => {
      let score = 50;
      const matchesPlatform = person.skills.some((skill) =>
        [project.platform, "Short-form", "Storytelling", "UGC", "Ads"].includes(skill),
      );
      if (matchesPlatform) score += 25;
      if (person.status === "Available") score += 15;
      if (person.loadPercent < 70) score += 10;
      if (project.priority === "High" && person.skills.includes("Fast Turnarounds")) score += 8;

      return {
        id: person.id,
        name: person.name,
        role: person.role,
        location: person.location,
        skills: person.skills,
        score,
        reason: `${matchesPlatform ? "Skill match" : "Generalist fit"}, ${person.loadPercent}% utilized, ${person.status.toLowerCase()}.`,
      };
    })
    .sort((left, right) => right.score - left.score)
    .slice(0, 3);
}

function estimateBudget(deliverables = "") {
  const unitCount = (deliverables.match(/\d+/g) || []).reduce((sum, value) => sum + Number(value), 0);
  return Math.max(2400, unitCount * 450);
}

function readDb() {
  return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
}

function writeDb(data) {
  fs.writeFileSync(DB_PATH, `${JSON.stringify(data, null, 2)}\n`);
}

function serveStatic(requestPath, res) {
  const safePath = requestPath === "/" ? "/index.html" : requestPath;
  const filePath = path.join(ROOT, path.normalize(safePath));

  if (!filePath.startsWith(ROOT)) {
    respond(res, 403, { error: "Forbidden" });
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      if (error.code === "ENOENT") {
        respond(res, 404, { error: "Not found" });
        return;
      }
      respond(res, 500, { error: "Unable to read file" });
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    res.end(content);
  });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";

    req.on("data", (chunk) => {
      raw += chunk;
    });

    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (error) {
        reject(new Error("Invalid JSON body"));
      }
    });

    req.on("error", reject);
  });
}

function respond(res, status, payload) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

server.listen(PORT, () => {
  console.log(`Micro Mgmt running at http://localhost:${PORT}`);
});
