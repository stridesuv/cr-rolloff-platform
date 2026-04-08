const storageKeys = {
  auth: "microMgmt.auth",
  theme: "microMgmt.theme",
  screen: "microMgmt.screen",
  dm: "microMgmt.dm",
};

const state = {
  organizations: [],
  organization: null,
  users: [],
  viewer: null,
  clients: [],
  team: [],
  talents: [],
  projects: [],
  messages: [],
  directMessages: loadDirectMessages(),
  selectedOrganizationId: "",
  selectedViewerId: "",
  selectedProjectId: "",
  selectedTalentFilter: "All",
  auth: loadAuthState(),
  activeScreen: loadScreenState(),
  deliveryFilter: "upcoming",
  deliveryTab: "media",
  selectedCalendarDate: "",
  selectedDmMemberId: "",
  permissions: {
    canManageProjects: false,
    canAssignTeam: false,
    canViewInternalRoster: false,
  },
  activeProfile: null,
};

const onboardingSteps = [
  { title: "Create your profile", note: "Instagram-simple sign up with your brand, style, and content goals." },
  { title: "Browse talent", note: "Swipe through editors, videographers, and photographers matched to your needs." },
  { title: "Launch a project", note: "Drop a brief, due date, deliverables, and the roles you want on the job." },
  { title: "Stay in the thread", note: "Handle revisions, approvals, and status updates inside the same feed." },
];

const stages = [
  { id: "incoming", label: "Incoming" },
  { id: "planning", label: "Planning" },
  { id: "editing", label: "Editing" },
  { id: "review", label: "Review" },
];

const els = {
  authShell: document.getElementById("auth-shell"),
  appShell: document.getElementById("app-shell"),
  showSignup: document.getElementById("show-signup"),
  showLogin: document.getElementById("show-login"),
  signupForm: document.getElementById("signup-form"),
  loginForm: document.getElementById("login-form"),
  signupName: document.getElementById("signup-name"),
  signupEmail: document.getElementById("signup-email"),
  signupCompany: document.getElementById("signup-company"),
  signupService: document.getElementById("signup-service"),
  authStatus: document.getElementById("auth-status"),
  organizationSelect: document.getElementById("organization-select"),
  viewerSelect: document.getElementById("viewer-select"),
  workspaceTitle: document.getElementById("workspace-title"),
  mobileClubAvatar: document.getElementById("mobile-club-avatar"),
  mobileClubName: document.getElementById("mobile-club-name"),
  heroLabel: document.getElementById("hero-label"),
  heroMetrics: document.getElementById("hero-metrics"),
  clubActivityStrip: document.getElementById("club-activity-strip"),
  clubGroupList: document.getElementById("club-group-list"),
  clubFeatureGrid: document.getElementById("club-feature-grid"),
  pipelineBoard: document.getElementById("pipeline-board"),
  syncStatus: document.getElementById("sync-status"),
  projectDetail: document.getElementById("project-detail"),
  teamRoster: document.getElementById("team-roster"),
  rosterHeading: document.getElementById("roster-heading"),
  recommendations: document.getElementById("editor-recommendations"),
  chatThread: document.getElementById("chat-thread"),
  dmInbox: document.getElementById("dm-inbox"),
  dmThread: document.getElementById("dm-thread"),
  dmForm: document.getElementById("dm-form"),
  dmMessage: document.getElementById("dm-message"),
  dmTitle: document.getElementById("dm-title"),
  dmSubtitle: document.getElementById("dm-subtitle"),
  forumTitle: document.getElementById("forum-title"),
  forumSubtitle: document.getElementById("forum-subtitle"),
  forumMemberRow: document.getElementById("forum-member-row"),
  refreshData: document.getElementById("refresh-data"),
  logoutButton: document.getElementById("logout-button"),
  onboardingSteps: document.getElementById("onboarding-steps"),
  talentGrid: document.getElementById("talent-grid"),
  talentFilter: document.getElementById("talent-filter"),
  marketplaceNote: document.getElementById("marketplace-note"),
  bookingOverview: document.getElementById("booking-overview"),
  myTeamGrid: document.getElementById("my-team-grid"),
  calendarList: document.getElementById("calendar-list"),
  calendarMonthLabel: document.getElementById("calendar-month-label"),
  calendarDayDetail: document.getElementById("calendar-day-detail"),
  bookingWorkflowForm: document.getElementById("booking-workflow-form"),
  calendarProjectSelect: document.getElementById("calendar-project-select"),
  scheduleShootDate: document.getElementById("schedule-shoot-date"),
  scheduleEditDate: document.getElementById("schedule-edit-date"),
  scheduleReviewDate: document.getElementById("schedule-review-date"),
  availabilityForm: document.getElementById("availability-form"),
  availabilityTalentSelect: document.getElementById("availability-talent-select"),
  availabilityNextDate: document.getElementById("availability-next-date"),
  availabilityDays: document.getElementById("availability-days"),
  calendarStatus: document.getElementById("calendar-status"),
  assetUploadInput: document.getElementById("asset-upload-input"),
  assetUploadStatus: document.getElementById("asset-upload-status"),
  assetList: document.getElementById("asset-list"),
  deliveryQueue: document.getElementById("delivery-queue"),
  deliveryProjectTitle: document.getElementById("delivery-project-title"),
  deliveryDetailGrid: document.getElementById("delivery-detail-grid"),
  deliveryMediaGroups: document.getElementById("delivery-media-groups"),
  deliveryUpcomingButton: document.getElementById("delivery-upcoming-button"),
  deliveryPastButton: document.getElementById("delivery-past-button"),
  deliveryTabDetails: document.getElementById("delivery-tab-details"),
  deliveryTabMedia: document.getElementById("delivery-tab-media"),
  deliveryUploadButton: document.getElementById("delivery-upload-button"),
  deliverySubmitButton: document.getElementById("delivery-submit-button"),
  profileModal: document.getElementById("profile-modal"),
  profileBackdrop: document.getElementById("profile-backdrop"),
  profileClose: document.getElementById("profile-close"),
  profileSheetPhoto: document.getElementById("profile-sheet-photo"),
  profileSheetRole: document.getElementById("profile-sheet-role"),
  profileSheetName: document.getElementById("profile-sheet-name"),
  profileSheetMeta: document.getElementById("profile-sheet-meta"),
  profileStats: document.getElementById("profile-stats"),
  profileSheetBio: document.getElementById("profile-sheet-bio"),
  profileSheetTags: document.getElementById("profile-sheet-tags"),
  profileAvailabilitySummary: document.getElementById("profile-availability-summary"),
  profileAvailabilityDays: document.getElementById("profile-availability-days"),
  profileGallery: document.getElementById("profile-gallery"),
  profileBookButton: document.getElementById("profile-book-button"),
  profileMessageButton: document.getElementById("profile-message-button"),
  profileBookStatus: document.getElementById("profile-book-status"),
  newProjectForm: document.getElementById("new-project-form"),
  projectFormStatus: document.getElementById("project-form-status"),
  clientId: document.getElementById("client-id"),
  projectTitle: document.getElementById("project-title"),
  projectPlatform: document.getElementById("project-platform"),
  projectDueDate: document.getElementById("project-due-date"),
  projectPriority: document.getElementById("project-priority"),
  projectDeliverables: document.getElementById("project-deliverables"),
  projectServiceNeeds: document.getElementById("project-service-needs"),
  projectBrief: document.getElementById("project-brief"),
  chatForm: document.getElementById("chat-form"),
  chatSender: document.getElementById("chat-sender"),
  chatMessage: document.getElementById("chat-message"),
  projectCardTemplate: document.getElementById("project-card-template"),
  teamCardTemplate: document.getElementById("team-card-template"),
  recommendationTemplate: document.getElementById("recommendation-template"),
  chatMessageTemplate: document.getElementById("chat-message-template"),
  talentCardTemplate: document.getElementById("talent-card-template"),
  navLinks: Array.from(document.querySelectorAll(".nav-link")),
  screenSections: Array.from(document.querySelectorAll(".app-screen")),
  anchorLinks: Array.from(document.querySelectorAll('a[href^="#"]')),
  themeToggle: document.getElementById("theme-toggle"),
};

async function init() {
  setDefaultDueDate();
  bindEvents();
  applyStoredTheme();
  renderAuthState();
  setActiveScreen(state.activeScreen);
  renderOnboardingSteps();
  await loadData();
}

function bindEvents() {
  els.refreshData.addEventListener("click", loadData);
  els.organizationSelect.addEventListener("change", handleOrganizationChange);
  els.viewerSelect.addEventListener("change", handleViewerChange);
  els.newProjectForm.addEventListener("submit", handleCreateProject);
  els.chatForm.addEventListener("submit", handleSendMessage);
  els.dmForm.addEventListener("submit", handleSendDirectMessage);
  els.bookingWorkflowForm.addEventListener("submit", handleBookingWorkflowSave);
  els.calendarProjectSelect.addEventListener("change", syncCalendarProjectForm);
  els.availabilityForm.addEventListener("submit", handleAvailabilitySave);
  els.availabilityTalentSelect.addEventListener("change", syncAvailabilityForm);
  els.talentFilter.addEventListener("change", handleTalentFilterChange);
  els.showSignup.addEventListener("click", () => toggleAuthTab("signup"));
  els.showLogin.addEventListener("click", () => toggleAuthTab("login"));
  els.signupForm.addEventListener("submit", handleSignup);
  els.loginForm.addEventListener("submit", handleLogin);
  els.logoutButton.addEventListener("click", handleLogout);
  els.themeToggle.addEventListener("click", toggleTheme);
  els.assetUploadInput.addEventListener("change", handleAssetUpload);
  els.deliveryUploadButton.addEventListener("click", () => els.assetUploadInput.click());
  els.deliverySubmitButton.addEventListener("click", handleDeliverySubmit);
  els.deliveryUpcomingButton.addEventListener("click", () => setDeliveryFilter("upcoming"));
  els.deliveryPastButton.addEventListener("click", () => setDeliveryFilter("past"));
  els.deliveryTabDetails.addEventListener("click", () => setDeliveryTab("details"));
  els.deliveryTabMedia.addEventListener("click", () => setDeliveryTab("media"));
  els.profileClose.addEventListener("click", closeProfile);
  els.profileBackdrop.addEventListener("click", closeProfile);
  els.profileBookButton.addEventListener("click", handleProfileBooking);
  els.profileMessageButton.addEventListener("click", handleProfileMessage);
  els.navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      const screen = link.dataset.screen || "dashboard";
      setActiveScreen(screen);
    });
  });
  els.anchorLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      const targetId = link.getAttribute("href");
      const target = document.querySelector(targetId);
      if (!target) return;
      const screenHost = target.closest("[data-screen]");
      if (!screenHost) return;
      event.preventDefault();
      setActiveScreen(screenHost.dataset.screen || "dashboard");
      requestAnimationFrame(() => {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  });
}

function loadAuthState() {
  try {
    const raw = localStorage.getItem(storageKeys.auth);
    return raw ? JSON.parse(raw) : { isAuthenticated: false };
  } catch (error) {
    return { isAuthenticated: false };
  }
}

function loadDirectMessages() {
  try {
    const raw = localStorage.getItem(storageKeys.dm);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    return [];
  }
}

function loadScreenState() {
  return localStorage.getItem(storageKeys.screen) || "dashboard";
}

function persistAuthState() {
  localStorage.setItem(storageKeys.auth, JSON.stringify(state.auth));
}

function persistDirectMessages() {
  localStorage.setItem(storageKeys.dm, JSON.stringify(state.directMessages));
}

function persistScreenState() {
  localStorage.setItem(storageKeys.screen, state.activeScreen);
}

function applyStoredTheme() {
  const theme = localStorage.getItem(storageKeys.theme) || "light";
  document.body.dataset.theme = theme;
  els.themeToggle.textContent = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
}

function toggleTheme() {
  const nextTheme = document.body.dataset.theme === "light" ? "dark" : "light";
  document.body.dataset.theme = nextTheme;
  localStorage.setItem(storageKeys.theme, nextTheme);
  els.themeToggle.textContent = nextTheme === "dark" ? "Switch to light mode" : "Switch to dark mode";
}

function renderAuthState() {
  const isAuthenticated = Boolean(state.auth.isAuthenticated);
  els.authShell.classList.toggle("is-hidden", isAuthenticated);
  els.appShell.classList.toggle("is-hidden", !isAuthenticated);
}

function setActiveScreen(screen) {
  state.activeScreen = screen || "dashboard";
  persistScreenState();

  els.navLinks.forEach((link) => {
    link.classList.toggle("is-active", link.dataset.screen === state.activeScreen);
  });

  els.screenSections.forEach((section) => {
    section.classList.toggle("screen-hidden", section.dataset.screen !== state.activeScreen);
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function toggleAuthTab(tab) {
  const isSignup = tab === "signup";
  els.showSignup.classList.toggle("is-active", isSignup);
  els.showLogin.classList.toggle("is-active", !isSignup);
  els.signupForm.classList.toggle("auth-hidden", !isSignup);
  els.loginForm.classList.toggle("auth-hidden", isSignup);
}

function handleSignup(event) {
  event.preventDefault();

  state.auth = {
    isAuthenticated: true,
    name: els.signupName.value.trim(),
    email: els.signupEmail.value.trim(),
    company: els.signupCompany.value.trim(),
    service: els.signupService.value,
  };
  persistAuthState();
  renderAuthState();
  setActiveScreen("dashboard");
}

function handleLogin(event) {
  event.preventDefault();
  state.auth = {
    isAuthenticated: true,
    name: "Returning client",
    email: document.getElementById("login-email").value.trim(),
  };
  persistAuthState();
  renderAuthState();
  setActiveScreen("dashboard");
}

function handleLogout() {
  state.auth = { isAuthenticated: false };
  persistAuthState();
  renderAuthState();
  setActiveScreen("dashboard");
}

function renderOnboardingSteps() {
  els.onboardingSteps.innerHTML = onboardingSteps
    .map(
      (step, index) => `
        <article class="story-card">
          <span class="story-index">0${index + 1}</span>
          <strong>${step.title}</strong>
          <p>${step.note}</p>
        </article>
      `,
    )
    .join("");
}

function setDefaultDueDate() {
  const dueDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  const isoDate = dueDate.toISOString().split("T")[0];
  els.projectDueDate.value = isoDate;
  els.projectDueDate.min = new Date().toISOString().split("T")[0];
}

async function loadData() {
  setSyncStatus("Syncing", false);

  try {
    const params = new URLSearchParams();
    if (state.selectedOrganizationId) params.set("organizationId", state.selectedOrganizationId);
    if (state.selectedViewerId) params.set("viewerId", state.selectedViewerId);

    const data = await api(`/api/bootstrap?${params.toString()}`);

    state.organizations = data.organizations;
    state.organization = data.organization;
    state.users = data.users;
    state.viewer = data.viewer;
    state.clients = data.clients;
    state.team = data.team;
    state.talents = data.talents || [];
    state.projects = data.projects;
    state.messages = data.messages;
    state.permissions = data.permissions;
    state.selectedOrganizationId = data.organization.id;
    state.selectedViewerId = data.viewer.id;

    if (!state.selectedProjectId || !state.projects.some((project) => project.id === state.selectedProjectId)) {
      state.selectedProjectId = state.projects[0]?.id || "";
    }

    syncWorkspaceControls();
    renderClientOptions();
    renderSenderOptions();
    renderWorkspaceBranding();
    renderHeroMetrics();
    renderClubFeed();
    renderPipeline();
    renderBookings();
    renderMyTeamForum();
    renderCalendar();
    renderCalendarControls();
    renderProjectDetail();
    renderTeamRoster();
    renderRecommendations();
    renderTalentFeed();
    renderChat();
    renderDirectMessages();
    renderAssets();
    renderDeliveryWorkspace();
    renderPermissionState();
    setActiveScreen(state.activeScreen);
    setSyncStatus("Live", false);
  } catch (error) {
    console.error(error);
    setSyncStatus("Offline", true);
    setStatus(
      els.projectFormStatus,
      "The frontend could not reach the backend. Start the local server with `python3 server.py`.",
      "error",
    );
  }
}

function syncWorkspaceControls() {
  els.organizationSelect.innerHTML = state.organizations
    .map(
      (organization) =>
        `<option value="${organization.id}" ${organization.id === state.selectedOrganizationId ? "selected" : ""}>${organization.name} / ${organization.plan}</option>`,
    )
    .join("");

  els.viewerSelect.innerHTML = state.users
    .map(
      (user) =>
        `<option value="${user.id}" ${user.id === state.selectedViewerId ? "selected" : ""}>${user.name} / ${user.role}</option>`,
    )
    .join("");
}

function renderWorkspaceBranding() {
  els.workspaceTitle.textContent = state.auth.company
    ? `${state.auth.company} / powered by Micro Mgmt`
    : `${state.organization.name} Workspace`;
  els.mobileClubName.textContent = state.auth.name || state.viewer.name;
  els.mobileClubAvatar.src = state.viewer.photo || "https://i.pravatar.cc/100?img=11";
  els.mobileClubAvatar.alt = `${state.viewer.name} profile photo`;
  els.heroLabel.textContent =
    state.viewer.role === "Client" ? `${state.organization.name} Client Lounge` : `${state.organization.name} Studio Console`;
}

function renderClubFeed() {
  els.clubActivityStrip.innerHTML = state.talents
    .slice(0, 4)
    .map(
      (talent) => `
        <article class="club-activity-card" data-profile-id="${talent.id}">
          <img src="${talent.photo}" alt="${talent.name} cover" />
          <div class="club-activity-overlay">
            <span>${talent.role}</span>
            <strong>${talent.name}</strong>
          </div>
        </article>
      `,
    )
    .join("");

  els.clubGroupList.innerHTML = state.projects
    .slice(0, 4)
    .map((project) => {
      const client = state.clients.find((entry) => entry.id === project.clientId);
      const faces = (project.talentSelections || [])
        .map((talentId) => state.talents.find((talent) => talent.id === talentId))
        .filter(Boolean)
        .slice(0, 4)
        .map((talent) => `<img src="${talent.photo}" alt="${talent.name} avatar" />`)
        .join("");

      return `
        <article class="club-list-card" data-project-id="${project.id}">
          <div class="club-list-cover"></div>
          <div class="club-list-copy">
            <strong>${project.title}</strong>
            <p>${client?.name || "Studio client"} / ${project.platform}</p>
            <div class="club-list-meta">
              <div class="club-face-row">${faces || '<span class="club-face-empty">No team yet</span>'}</div>
              <span>+${Math.max((project.talentSelections || []).length, 1)}</span>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  els.clubFeatureGrid.innerHTML = state.talents
    .slice(0, 6)
    .map(
      (talent) => `
        <article class="club-feature-card" data-profile-id="${talent.id}">
          <img src="${talent.photo}" alt="${talent.name} feature" />
          <div class="club-feature-copy">
            <strong>${talent.name}</strong>
            <p>${talent.role}</p>
            <span>${talent.location}</span>
          </div>
        </article>
      `,
    )
    .join("");

  els.clubActivityStrip.querySelectorAll("[data-profile-id]").forEach((card) => {
    card.addEventListener("click", () => {
      const talent = state.talents.find((entry) => entry.id === card.dataset.profileId);
      if (talent) openProfile(talent, "talent");
    });
  });

  els.clubGroupList.querySelectorAll("[data-project-id]").forEach((card) => {
    card.addEventListener("click", () => {
      state.selectedProjectId = card.dataset.projectId;
      setActiveScreen("projects");
      renderHeroMetrics();
      renderBookings();
      renderCalendar();
      renderCalendarControls();
      renderPipeline();
      renderProjectDetail();
      renderRecommendations();
      renderTalentFeed();
      renderChat();
      renderAssets();
    });
  });

  els.clubFeatureGrid.querySelectorAll("[data-profile-id]").forEach((card) => {
    card.addEventListener("click", () => {
      const talent = state.talents.find((entry) => entry.id === card.dataset.profileId);
      if (talent) openProfile(talent, "talent");
    });
  });
}

function renderClientOptions() {
  els.clientId.innerHTML = "";
  state.clients.forEach((client) => {
    const option = document.createElement("option");
    option.value = client.id;
    option.textContent = client.name;
    els.clientId.appendChild(option);
  });
}

function renderSenderOptions() {
  els.chatSender.innerHTML = state.users
    .map((user) => `<option value="${user.id}" ${user.id === state.selectedViewerId ? "selected" : ""}>${user.name}</option>`)
    .join("");
}

function renderHeroMetrics() {
  const deliveryValue = state.projects.reduce((sum, project) => sum + Number(project.budget), 0);
  const selectedProject = getSelectedProject();
  const bookedTalent = selectedProject?.talentSelections?.length || 0;
  const liveTalents = state.talents.filter((talent) => talent.status === "Available").length;

  els.heroMetrics.innerHTML = `
    <div class="metric-grid">
      <article class="metric-card">
        <span class="eyebrow">For you</span>
        <strong>${state.auth.name || state.viewer.name}</strong>
        <span>${state.auth.service || "Content team"} onboarding ready</span>
      </article>
      <article class="metric-card">
        <span class="eyebrow">Bookable talent</span>
        <strong>${liveTalents}</strong>
        <span>Editors, videographers, and photographers online</span>
      </article>
      <article class="metric-card">
        <span class="eyebrow">Selected for project</span>
        <strong>${bookedTalent}</strong>
        <span>${selectedProject ? selectedProject.title : "Choose a project to save talent"}</span>
      </article>
      <article class="metric-card">
        <span class="eyebrow">Active spend</span>
        <strong>${formatCurrency(deliveryValue)}</strong>
        <span>Across visible projects in this workspace</span>
      </article>
    </div>
  `;
}

function renderTalentFeed() {
  const project = getSelectedProject();
  const talents = state.talents.filter((talent) => {
    if (state.selectedTalentFilter === "All") return true;
    return talent.role === state.selectedTalentFilter;
  });

  els.marketplaceNote.textContent = project
    ? `Saving talent into ${project.title}.`
    : "Pick a project first, then save talent directly into that workflow.";

  els.talentGrid.innerHTML = "";

  talents.forEach((talent) => {
    const fragment = els.talentCardTemplate.content.cloneNode(true);
    const alreadySelected = project?.talentSelections?.includes(talent.id);
    const card = fragment.querySelector(".talent-card");
    const photo = fragment.querySelector(".talent-photo");
    photo.src = talent.photo;
    photo.alt = `${talent.name} profile photo`;
    fragment.querySelector(".talent-category").textContent = talent.role;
    fragment.querySelector(".talent-name").textContent = talent.name;
    fragment.querySelector(".talent-price").textContent = talent.priceLabel;
    fragment.querySelector(".talent-bio").textContent = talent.bio;
    fragment.querySelector(".talent-location").textContent = talent.location;
    fragment.querySelector(".talent-rating").textContent = `${talent.rating} rating`;
    fragment.querySelector(".talent-availability").textContent =
      talent.availabilitySummary || "Availability on request";
    fragment.querySelector(".talent-tags").innerHTML = talent.tags.map((tag) => `<span>${tag}</span>`).join("");

    const button = fragment.querySelector(".talent-book");
    const messageButton = fragment.querySelector(".talent-message");
    button.textContent = alreadySelected ? "Added to team" : "Add to team";
    button.disabled = !project || !state.permissions.canAssignTeam || alreadySelected;
    messageButton.textContent = alreadySelected ? "Message" : "Inquire";
    card.addEventListener("click", () => openProfile(talent, "talent"));
    button.addEventListener("click", async (event) => {
      event.stopPropagation();
      if (!project) return;
      const nextSelections = [...(project.talentSelections || []), talent.id];
      await updateProject(project.id, { talentSelections: nextSelections });
    });
    messageButton.addEventListener("click", (event) => {
      event.stopPropagation();
      startMemberConversation(talent, "talent", { inquiry: !alreadySelected });
    });

    els.talentGrid.appendChild(fragment);
  });
}

function renderBookings() {
  els.bookingOverview.innerHTML = state.projects
    .slice(0, 4)
    .map((project) => {
      const talents = (project.talentSelections || [])
        .map((talentId) => state.talents.find((talent) => talent.id === talentId))
        .filter(Boolean);

      return `
        <article class="booking-card">
          <div>
            <p class="eyebrow">Booking</p>
            <h3>${project.title}</h3>
            <p>${project.deliverables}</p>
          </div>
          <div class="project-tags">
            ${talents.length ? talents.map((talent) => `<span>${talent.name} / ${talent.role}</span>`).join("") : "<span>No talent booked</span>"}
          </div>
        </article>
      `;
    })
    .join("");
}

function renderMyTeamForum() {
  const project = getSelectedProject();
  const members = getSelectedProjectMembers(project);

  if (!project || !members.length) {
    els.myTeamGrid.innerHTML = '<div class="empty-state">Save creators to a project and your team circle will show up here.</div>';
    els.forumTitle.textContent = "Select a project forum";
    els.forumSubtitle.textContent = "Your booked creators and internal team will appear here once a project is selected.";
    els.forumMemberRow.innerHTML = '<div class="empty-state">No team members connected yet.</div>';
    return;
  }

  els.myTeamGrid.innerHTML = members
    .map(
      (member) => `
        <article class="my-team-card" data-member-id="${member.id}" data-member-kind="${member.kind}">
          <div class="profile-head">
            <img class="profile-photo" src="${member.photo}" alt="${member.name} profile photo" />
            <div>
              <strong>${member.name}</strong>
              <p>${member.role}</p>
            </div>
          </div>
          <span>${member.meta}</span>
          <div class="card-actions">
            <button class="ghost-button my-team-message" data-message-id="${member.id}" data-message-kind="${member.kind}" type="button">Message</button>
          </div>
        </article>
      `,
    )
    .join("");

  els.forumTitle.textContent = `${project.title} forum`;
  els.forumSubtitle.textContent = `${members.length} people in this circle. Use the thread below for handoff notes, feedback, and creative conversation.`;
  els.forumMemberRow.innerHTML = members
    .map(
      (member) => `
        <button class="forum-member-pill" data-member-id="${member.id}" data-member-kind="${member.kind}" type="button">
          <img src="${member.photo}" alt="${member.name} avatar" />
          <span>${member.name}</span>
        </button>
      `,
    )
    .join("");

  els.myTeamGrid.querySelectorAll("[data-member-id]").forEach((card) => {
    card.addEventListener("click", () => openMemberProfile(card.dataset.memberId, card.dataset.memberKind));
  });

  els.myTeamGrid.querySelectorAll("[data-message-id]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      const member = members.find((entry) => entry.id === button.dataset.messageId);
      if (member) startMemberConversation(member, member.kind);
    });
  });

  els.forumMemberRow.querySelectorAll("[data-member-id]").forEach((button) => {
    button.addEventListener("click", () => openMemberProfile(button.dataset.memberId, button.dataset.memberKind));
  });
}

function renderCalendar() {
  const events = state.projects.flatMap((project) => {
    const schedule = project.schedule || {};
    return [
      { label: "Shoot", date: schedule.shootDate, title: project.title, projectId: project.id },
      { label: "Edit", date: schedule.editDate, title: project.title, projectId: project.id },
      { label: "Review", date: schedule.reviewDate, title: project.title, projectId: project.id },
      { label: "Due", date: project.dueDate, title: project.title, projectId: project.id },
    ].filter((event) => event.date);
  });

  const today = new Date();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  const startWeekday = monthStart.getDay();
  const totalDays = monthEnd.getDate();
  const days = [];

  els.calendarMonthLabel.textContent = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(monthStart);

  if (!state.selectedCalendarDate) {
    state.selectedCalendarDate = new Date(today.getFullYear(), today.getMonth(), today.getDate()).toISOString().split("T")[0];
  }

  for (let i = 0; i < startWeekday; i += 1) {
    days.push('<div class="calendar-day is-empty"></div>');
  }

  for (let day = 1; day <= totalDays; day += 1) {
    const isoDate = new Date(today.getFullYear(), today.getMonth(), day).toISOString().split("T")[0];
    const dayEvents = events.filter((event) => event.date === isoDate);
    const isToday = day === today.getDate();
    const isSelected = isoDate === state.selectedCalendarDate;

    days.push(`
      <button class="calendar-day ${isToday ? "is-today" : ""} ${isSelected ? "is-selected" : ""}" data-date="${isoDate}" type="button">
        <div class="calendar-day-number">${day}</div>
        <div class="calendar-day-events">
          ${dayEvents
            .slice(0, 3)
            .map((event) => `<span class="calendar-chip">${event.label}: ${event.title}</span>`)
            .join("")}
          ${dayEvents.length > 3 ? `<span class="calendar-more">+${dayEvents.length - 3} more</span>` : ""}
        </div>
      </button>
    `);
  }

  els.calendarList.innerHTML = `
    <div class="calendar-weekdays">
      <span>Sun</span>
      <span>Mon</span>
      <span>Tue</span>
      <span>Wed</span>
      <span>Thu</span>
      <span>Fri</span>
      <span>Sat</span>
    </div>
    <div class="calendar-grid-month">
      ${days.join("")}
    </div>
  `;

  els.calendarList.querySelectorAll("[data-date]").forEach((dayButton) => {
    dayButton.addEventListener("click", () => {
      state.selectedCalendarDate = dayButton.dataset.date;
      renderCalendar();
    });
  });

  renderCalendarDayDetail(events);
}

function renderCalendarDayDetail(events) {
  const selectedDate = state.selectedCalendarDate;
  const dateEvents = events.filter((event) => event.date === selectedDate);

  if (!selectedDate || !dateEvents.length) {
    els.calendarDayDetail.className = "calendar-day-detail empty-state";
    els.calendarDayDetail.innerHTML = `
      <strong>${selectedDate ? formatDate(selectedDate) : "No date selected"}</strong>
      <p>No projects or shoots are scheduled for this day yet.</p>
    `;
    return;
  }

  els.calendarDayDetail.className = "calendar-day-detail";
  els.calendarDayDetail.innerHTML = `
    <div class="calendar-day-detail-head">
      <strong>${formatDate(selectedDate)}</strong>
      <span>${dateEvents.length} item${dateEvents.length === 1 ? "" : "s"}</span>
    </div>
    <div class="calendar-day-detail-list">
      ${dateEvents
        .map((event) => {
          const project = state.projects.find((entry) => entry.id === event.projectId);
          const client = state.clients.find((entry) => entry.id === project?.clientId);
          return `
            <button class="calendar-detail-card" data-project-id="${event.projectId}" type="button">
              <div>
                <p class="eyebrow">${event.label}</p>
                <strong>${event.title}</strong>
                <p>${client?.name || "Studio client"} / ${project?.platform || "Project"}</p>
              </div>
              <span>${project?.deliverables || "View overview"}</span>
            </button>
          `;
        })
        .join("")}
    </div>
  `;

  els.calendarDayDetail.querySelectorAll("[data-project-id]").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedProjectId = button.dataset.projectId;
      setActiveScreen("projects");
      renderHeroMetrics();
      renderBookings();
      renderMyTeamForum();
      renderCalendar();
      renderCalendarControls();
      renderPipeline();
      renderProjectDetail();
      renderRecommendations();
      renderTalentFeed();
      renderChat();
      renderAssets();
      renderDeliveryWorkspace();
    });
  });
}

function renderCalendarControls() {
  els.calendarProjectSelect.innerHTML = state.projects
    .map(
      (project) =>
        `<option value="${project.id}" ${project.id === state.selectedProjectId ? "selected" : ""}>${project.title}</option>`,
    )
    .join("");

  els.availabilityTalentSelect.innerHTML = state.talents
    .map((talent) => `<option value="${talent.id}">${talent.name} / ${talent.role}</option>`)
    .join("");

  syncCalendarProjectForm();
  syncAvailabilityForm();
}

function syncCalendarProjectForm() {
  const projectId = els.calendarProjectSelect.value || state.selectedProjectId;
  const project = state.projects.find((entry) => entry.id === projectId);
  if (project) {
    state.selectedProjectId = project.id;
  }
  const schedule = project?.schedule || {};
  els.scheduleShootDate.value = schedule.shootDate || "";
  els.scheduleEditDate.value = schedule.editDate || "";
  els.scheduleReviewDate.value = schedule.reviewDate || "";
}

function syncAvailabilityForm() {
  const talent = state.talents.find((entry) => entry.id === els.availabilityTalentSelect.value) || state.talents[0];
  if (!talent) return;
  els.availabilityTalentSelect.value = talent.id;
  els.availabilityNextDate.value = talent.nextAvailableDate || "";
  Array.from(els.availabilityDays.options).forEach((option) => {
    option.selected = (talent.availabilityDays || []).includes(option.value);
  });
}

function renderAssets() {
  const project = getSelectedProject();
  const assets = project?.assets || [];

  if (!assets.length) {
    els.assetList.innerHTML = '<div class="empty-state">No assets uploaded yet for this project.</div>';
    return;
  }

  els.assetList.innerHTML = assets
    .map(
      (asset) => `
        <article class="asset-item">
          <strong>${asset.name}</strong>
          <span>${asset.type} / ${asset.sizeLabel}</span>
        </article>
      `,
    )
    .join("");
}

function setDeliveryFilter(filter) {
  state.deliveryFilter = filter;
  renderDeliveryWorkspace();
}

function setDeliveryTab(tab) {
  state.deliveryTab = tab;
  renderDeliveryWorkspace();
}

function renderDeliveryWorkspace() {
  const projects = [...state.projects]
    .filter((project) => {
      const hasUploads = (project.assets || []).length > 0;
      return state.deliveryFilter === "upcoming" ? !hasUploads || project.progress < 100 : hasUploads;
    })
    .sort((left, right) => new Date(left.dueDate) - new Date(right.dueDate));

  els.deliveryUpcomingButton.classList.toggle("is-active", state.deliveryFilter === "upcoming");
  els.deliveryPastButton.classList.toggle("is-active", state.deliveryFilter === "past");
  els.deliveryTabDetails.classList.toggle("is-active", state.deliveryTab === "details");
  els.deliveryTabMedia.classList.toggle("is-active", state.deliveryTab === "media");

  els.deliveryQueue.innerHTML = projects
    .map((project) => {
      const client = state.clients.find((entry) => entry.id === project.clientId);
      const hasUploads = (project.assets || []).length > 0;
      return `
        <article class="delivery-queue-card ${project.id === state.selectedProjectId ? "is-active" : ""}" data-project-id="${project.id}">
          <strong>${project.title}</strong>
          <p>${client?.name || "Studio client"}</p>
          <span>${formatDate(project.dueDate)} / ${project.platform}</span>
          <em class="${hasUploads ? "status-uploaded" : "status-pending"}">${hasUploads ? "Package in progress" : "Pending uploads"}</em>
        </article>
      `;
    })
    .join("");

  els.deliveryQueue.querySelectorAll("[data-project-id]").forEach((card) => {
    card.addEventListener("click", () => {
      state.selectedProjectId = card.dataset.projectId;
      renderHeroMetrics();
      renderBookings();
      renderMyTeamForum();
      renderCalendar();
      renderCalendarControls();
      renderPipeline();
      renderProjectDetail();
      renderRecommendations();
      renderTalentFeed();
      renderChat();
      renderAssets();
      renderDeliveryWorkspace();
    });
  });

  const project = getSelectedProject();
  if (!project) {
    els.deliveryProjectTitle.textContent = "Select a delivery";
    els.deliveryDetailGrid.innerHTML = '<div class="empty-state">Choose a project from the queue to open the delivery dashboard.</div>';
    els.deliveryMediaGroups.innerHTML = "";
    return;
  }

  const client = state.clients.find((entry) => entry.id === project.clientId);
  const uploads = buildDeliveryUploads(project);
  els.deliveryProjectTitle.textContent = `${project.title} for ${client?.name || "Client"}`;

  els.deliveryDetailGrid.innerHTML =
    state.deliveryTab === "details"
      ? `
        <article class="delivery-detail-card">
          <span class="eyebrow">Details</span>
          <h3>${project.title}</h3>
          <p>${project.brief || "No brief added yet."}</p>
          <div class="project-tags">
            <span>${project.platform}</span>
            <span>${project.priority} priority</span>
            <span>${project.deliverables}</span>
            <span>Due ${formatDate(project.dueDate)}</span>
          </div>
        </article>
        <article class="delivery-detail-card">
          <span class="eyebrow">Assigned</span>
          <h3>${getSelectedProjectMembers(project).length} team members</h3>
          <p>${getSelectedProjectMembers(project)
            .map((member) => `${member.name} / ${member.role}`)
            .join(", ") || "No one assigned yet."}</p>
        </article>
      `
      : `
        <article class="delivery-detail-card">
          <span class="eyebrow">Media Upload</span>
          <h3>${uploads.length} files in this package</h3>
          <p>Upload more files, check the package, and submit the handoff to your client when ready.</p>
          <div class="project-tags">
            <span>${uploads.filter((item) => item.status === "Ready").length} ready</span>
            <span>${uploads.filter((item) => item.status === "Review").length} in review</span>
          </div>
        </article>
      `;

  const grouped = groupDeliveryUploads(uploads);
  els.deliveryMediaGroups.innerHTML = Object.entries(grouped)
    .map(
      ([label, items]) => `
        <section class="delivery-media-group">
          <h3>${label}</h3>
          <div class="delivery-media-grid">
            ${items
              .map(
                (item) => `
                  <article class="delivery-media-card">
                    <img src="${item.preview}" alt="${item.title} preview" />
                    <div class="delivery-media-overlay">
                      <strong>${item.title}</strong>
                      <span>${item.status}</span>
                    </div>
                  </article>
                `,
              )
              .join("")}
          </div>
        </section>
      `,
    )
    .join("");
}

function buildDeliveryUploads(project) {
  const assets = project.assets || [];
  const serviceNeeds = project.serviceNeeds || ["Media"];

  if (assets.length) {
    return assets.map((asset, index) => ({
      title: asset.name,
      bucket: serviceNeeds[index % serviceNeeds.length] || "Media",
      status: index % 3 === 0 ? "Review" : "Ready",
      preview: `https://picsum.photos/seed/${encodeURIComponent(project.id + asset.name)}/640/420`,
    }));
  }

  return serviceNeeds.flatMap((need, index) =>
    Array.from({ length: 4 }, (_, itemIndex) => ({
      title: `${need} asset ${itemIndex + 1}`,
      bucket: need,
      status: itemIndex === 0 ? "Review" : "Ready",
      preview: `https://picsum.photos/seed/${encodeURIComponent(project.id + need + itemIndex)}/640/420`,
    })),
  );
}

function groupDeliveryUploads(items) {
  return items.reduce((groups, item) => {
    if (!groups[item.bucket]) groups[item.bucket] = [];
    groups[item.bucket].push(item);
    return groups;
  }, {});
}

function renderPipeline() {
  els.pipelineBoard.innerHTML = "";

  stages.forEach((stage) => {
    const column = document.createElement("section");
    column.className = "pipeline-column";
    const projects = state.projects.filter((project) => project.stage === stage.id);
    const stack = document.createElement("div");
    stack.className = "column-stack";

    projects.forEach((project) => {
      stack.appendChild(createProjectCard(project));
    });

    column.innerHTML = `<h3>${stage.label} (${projects.length})</h3>`;

    if (!projects.length) {
      stack.innerHTML = '<div class="empty-state">No campaigns in this stage.</div>';
    }

    column.appendChild(stack);
    els.pipelineBoard.appendChild(column);
  });
}

function createProjectCard(project) {
  const fragment = els.projectCardTemplate.content.cloneNode(true);
  const button = fragment.querySelector(".project-card");
  const client = state.clients.find((entry) => entry.id === project.clientId);

  button.classList.toggle("is-active", project.id === state.selectedProjectId);
  fragment.querySelector(".project-priority").className = `project-priority priority-${project.priority.toLowerCase()}`;
  fragment.querySelector(".project-priority").textContent = project.priority;
  fragment.querySelector(".project-progress").textContent = `${project.progress}%`;
  fragment.querySelector(".project-title").textContent = project.title;
  fragment.querySelector(".project-client").textContent = client ? client.name : "Unknown client";
  fragment.querySelector(".project-meta").textContent =
    `${project.platform} / Due ${formatDate(project.dueDate)} / ${(project.serviceNeeds || []).join(", ") || project.deliverables}`;

  button.addEventListener("click", () => {
    state.selectedProjectId = project.id;
    setActiveScreen("projects");
    renderHeroMetrics();
    renderBookings();
    renderCalendar();
    renderCalendarControls();
    renderPipeline();
    renderProjectDetail();
    renderRecommendations();
    renderTalentFeed();
    renderChat();
    renderAssets();
  });

  return fragment;
}

function renderProjectDetail() {
  const project = getSelectedProject();
  if (!project) {
    els.projectDetail.className = "project-detail empty-state";
    els.projectDetail.textContent = "Choose a campaign from the board to assign your team, book talent, and manage the conversation.";
    return;
  }

  const client = state.clients.find((entry) => entry.id === project.clientId);
  const selectedTalents = (project.talentSelections || [])
    .map((talentId) => state.talents.find((talent) => talent.id === talentId))
    .filter(Boolean);

  const editorOptions = buildEditorOptions(project.editorId);
  const ownerOptions = buildTeamOptions(project.assigneeIds);

  els.projectDetail.className = "project-detail";
  els.projectDetail.innerHTML = `
    <section class="project-detail-panel">
      <div class="project-detail-top">
        <div>
          <p class="eyebrow">Campaign</p>
          <h3>${project.title}</h3>
        </div>
        <span class="badge">${project.progress}% complete</span>
      </div>
      <p>${project.brief}</p>
      <div class="project-tags">
        <span>${client?.name || "Unknown client"}</span>
        <span>${project.platform}</span>
        <span>${(project.serviceNeeds || []).join(" / ") || "No roles selected"}</span>
        <span>Due ${formatDate(project.dueDate)}</span>
      </div>
    </section>

    <section class="project-detail-panel">
      <h3>Booked talent</h3>
      <div class="project-tags">
        ${
          selectedTalents.length
            ? selectedTalents.map((talent) => `<span>${talent.name} / ${talent.role}</span>`).join("")
            : "<span>No saved talent yet</span>"
        }
      </div>
    </section>

    <section class="project-detail-panel">
      <h3>Project controls</h3>
      <div class="assignment-grid">
        <div class="assignment-row">
          <label>
            Stage
            <select id="detail-stage">
              ${stages
                .map((stage) => `<option value="${stage.id}" ${stage.id === project.stage ? "selected" : ""}>${stage.label}</option>`)
                .join("")}
            </select>
          </label>
          <label>
            Progress
            <select id="detail-progress">
              ${[10, 25, 40, 60, 75, 90, 100]
                .map((value) => `<option value="${value}" ${value === project.progress ? "selected" : ""}>${value}%</option>`)
                .join("")}
            </select>
          </label>
        </div>
        <div class="assignment-row">
          <label>
            Project owner
            <select id="detail-owner">${ownerOptions}</select>
          </label>
          <button class="secondary-button" type="button" id="save-owner">Save owner</button>
        </div>
        <div class="assignment-row">
          <label>
            Lead editor
            <select id="detail-editor">${editorOptions}</select>
          </label>
          <button class="secondary-button" type="button" id="save-editor">Assign editor</button>
        </div>
      </div>
    </section>
  `;

  if (!state.permissions.canAssignTeam) {
    els.projectDetail.querySelectorAll("button, select").forEach((element) => {
      element.disabled = true;
    });
    return;
  }

  document.getElementById("detail-stage").addEventListener("change", async (event) => {
    await updateProject(project.id, { stage: event.target.value });
  });

  document.getElementById("detail-progress").addEventListener("change", async (event) => {
    await updateProject(project.id, { progress: Number(event.target.value) });
  });

  document.getElementById("save-owner").addEventListener("click", async () => {
    const assigneeId = document.getElementById("detail-owner").value;
    await updateProject(project.id, { assigneeIds: assigneeId ? [assigneeId] : [] });
  });

  document.getElementById("save-editor").addEventListener("click", async () => {
    const editorId = document.getElementById("detail-editor").value;
    await updateProject(project.id, { editorId });
  });
}

function renderTeamRoster() {
  els.teamRoster.innerHTML = "";

  if (!state.permissions.canViewInternalRoster) {
    els.rosterHeading.textContent = "Client view";
    els.teamRoster.innerHTML =
      '<div class="empty-state">Your portal keeps internal staffing private while still showing project progress and booked talent.</div>';
    return;
  }

  els.rosterHeading.textContent = "Inner circle";
  state.team.forEach((person) => {
    const fragment = els.teamCardTemplate.content.cloneNode(true);
    const card = fragment.querySelector(".team-card");
    const photo = fragment.querySelector(".team-photo");
    photo.src = person.photo;
    photo.alt = `${person.name} profile photo`;
    fragment.querySelector(".team-name").textContent = person.name;
    fragment.querySelector(".team-role").textContent = `${person.role} / ${person.location}`;
    fragment.querySelector(".team-status").textContent = person.status;
    fragment.querySelector(".team-skills").textContent = person.skills.join(" / ");
    fragment.querySelector(".load-bar").style.width = `${Math.min(person.loadPercent, 100)}%`;
    fragment.querySelector(".team-load").textContent =
      `${person.loadPercent}% utilized / ${person.capacityHours}h weekly capacity`;
    fragment.querySelector(".team-message").textContent = isUserInSelectedProject(person.id) ? "Message" : "Inquire";
    fragment.querySelector(".team-message").addEventListener("click", (event) => {
      event.stopPropagation();
      startMemberConversation(person, "user", { inquiry: !isUserInSelectedProject(person.id) });
    });
    card.addEventListener("click", () => openProfile(person, "user"));
    els.teamRoster.appendChild(fragment);
  });
}

function renderRecommendations() {
  const project = getSelectedProject();
  if (!project || !state.permissions.canAssignTeam) {
    els.recommendations.className = "recommendation-list empty-state";
    els.recommendations.textContent = "Pick a campaign to score the best available editors for that workload.";
    return;
  }

  api(
    `/api/projects/${project.id}/recommendations?organizationId=${encodeURIComponent(state.selectedOrganizationId)}&viewerId=${encodeURIComponent(state.selectedViewerId)}`,
  )
    .then((recommendations) => {
      els.recommendations.className = "recommendation-list";
      els.recommendations.innerHTML = "";
      recommendations.forEach((entry) => {
        const fragment = els.recommendationTemplate.content.cloneNode(true);
        const card = fragment.querySelector(".recommendation-card");
        const matchedTalent = state.talents.find((talent) => talent.name === entry.name) || state.team.find((person) => person.id === entry.id);
        fragment.querySelector(".recommendation-name").textContent = entry.name;
        fragment.querySelector(".recommendation-role").textContent = `${entry.location} / ${entry.skills.join(" / ")}`;
        fragment.querySelector(".recommendation-score").textContent = `${entry.score}`;
        fragment.querySelector(".recommendation-notes").textContent = entry.reason;
        card.addEventListener("click", () => {
          if (matchedTalent) openProfile(matchedTalent, matchedTalent.priceLabel ? "talent" : "user");
        });
        const messageButton = fragment.querySelector(".recommendation-message");
        if (matchedTalent) {
          const kind = matchedTalent.priceLabel ? "talent" : "user";
          messageButton.textContent = isProjectMember(matchedTalent.id, kind) ? "Message" : "Inquire";
          messageButton.addEventListener("click", (event) => {
            event.stopPropagation();
            startMemberConversation(matchedTalent, kind, { inquiry: !isProjectMember(matchedTalent.id, kind) });
          });
        }
        fragment.querySelector(".recommendation-assign").addEventListener("click", async (event) => {
          event.stopPropagation();
          await updateProject(project.id, { editorId: entry.id });
        });
        els.recommendations.appendChild(fragment);
      });
    })
    .catch(() => {
      els.recommendations.className = "recommendation-list empty-state";
      els.recommendations.textContent = "Recommendations are unavailable while the backend is offline.";
    });
}

function renderChat() {
  const project = getSelectedProject();
  if (!project) {
    els.chatThread.className = "chat-thread empty-state";
    els.chatThread.textContent = "Project chat appears here once a campaign is selected.";
    return;
  }

  const thread = state.messages.filter((message) => message.projectId === project.id);
  els.chatThread.className = "chat-thread";
  els.chatThread.innerHTML = "";

  if (!thread.length) {
    els.chatThread.innerHTML = '<div class="empty-state">No chat messages yet for this campaign.</div>';
    return;
  }

  thread.forEach((message) => {
    const fragment = els.chatMessageTemplate.content.cloneNode(true);
    const card = fragment.querySelector(".chat-message");
    const sender = state.users.find((person) => person.id === message.senderId);
    const photo = fragment.querySelector(".chat-photo");
    photo.src = sender?.photo || "https://i.pravatar.cc/100?img=12";
    photo.alt = `${sender?.name || "Workspace user"} profile photo`;
    fragment.querySelector(".chat-author").textContent = sender?.name || "Workspace user";
    fragment.querySelector(".chat-time").textContent = formatDateTime(message.createdAt);
    fragment.querySelector(".chat-body").textContent = message.body;
    if (sender) {
      card.addEventListener("click", () => openProfile(sender, "user"));
    }
    els.chatThread.appendChild(fragment);
  });
}

function renderDirectMessages() {
  const members = getDirectMessageMembers();
  if (!state.selectedDmMemberId && members.length) {
    state.selectedDmMemberId = members[0].id;
  }

  els.dmInbox.innerHTML = members.length
    ? members
        .map((member) => {
          const thread = getDirectMessageThread(member.id);
          const lastMessage = thread[thread.length - 1];
          return `
            <button class="dm-inbox-item ${member.id === state.selectedDmMemberId ? "is-active" : ""}" data-member-id="${member.id}" type="button">
              <div class="profile-head">
                <img class="profile-photo" src="${member.photo}" alt="${member.name} avatar" />
                <div>
                  <strong>${member.name}</strong>
                  <p>${member.role}</p>
                </div>
              </div>
              <span>${lastMessage ? lastMessage.body : "Start a private thread"}</span>
            </button>
          `;
        })
        .join("")
    : '<div class="empty-state">No private-message contacts yet. Book or assign team members first.</div>';

  els.dmInbox.querySelectorAll("[data-member-id]").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedDmMemberId = button.dataset.memberId;
      renderDirectMessages();
    });
  });

  const selected = members.find((member) => member.id === state.selectedDmMemberId);
  if (!selected) {
    els.dmTitle.textContent = "Select a team member";
    els.dmSubtitle.textContent = "Start a private conversation from a profile or inbox.";
    els.dmThread.className = "dm-thread empty-state";
    els.dmThread.textContent = "Choose a team member to open a direct message thread.";
    return;
  }

  const thread = getDirectMessageThread(selected.id);
  els.dmTitle.textContent = selected.name;
  els.dmSubtitle.textContent = `${selected.role} / ${selected.meta}`;
  els.dmThread.className = "dm-thread";
  els.dmThread.innerHTML = thread.length
    ? thread
        .map(
          (message) => `
            <article class="dm-bubble ${message.senderId === state.selectedViewerId ? "is-self" : ""}">
              <strong>${resolveDirectMessageSender(message.senderId)}</strong>
              <p>${message.body}</p>
              <span>${formatDateTime(message.createdAt)}</span>
            </article>
          `,
        )
        .join("")
    : '<div class="empty-state">No private messages yet with this person.</div>';
}

function getDirectMessageMembers() {
  const projectMembers = getSelectedProjectMembers(getSelectedProject());
  const deduped = new Map();

  projectMembers.forEach((member) => {
    deduped.set(member.id, member);
  });

  state.team.forEach((person) => {
    if (!deduped.has(person.id)) {
      deduped.set(person.id, {
        id: person.id,
        kind: "user",
        name: person.name,
        role: person.role,
        photo: person.photo,
        meta: person.location || person.status || "Internal team",
      });
    }
  });

  return Array.from(deduped.values());
}

function getDirectMessageThread(memberId) {
  return state.directMessages.filter((message) => {
    const pair = [message.senderId, message.recipientId];
    return pair.includes(state.selectedViewerId) && pair.includes(memberId);
  });
}

function resolveDirectMessageSender(senderId) {
  return (
    state.users.find((user) => user.id === senderId)?.name ||
    state.team.find((person) => person.id === senderId)?.name ||
    state.talents.find((talent) => talent.id === senderId)?.name ||
    "Team member"
  );
}

async function handleSendDirectMessage(event) {
  event.preventDefault();
  if (!state.selectedDmMemberId || !els.dmMessage.value.trim()) return;

  state.directMessages.push({
    id: crypto.randomUUID(),
    senderId: state.selectedViewerId,
    recipientId: state.selectedDmMemberId,
    body: els.dmMessage.value.trim(),
    createdAt: new Date().toISOString(),
  });

  persistDirectMessages();
  els.dmMessage.value = "";
  renderDirectMessages();
}

function startMemberConversation(member, kind, options = {}) {
  const inquiry = Boolean(options.inquiry);
  state.selectedDmMemberId = member.id;

  if (inquiry) {
    const alreadyExists = getDirectMessageThread(member.id).some((message) => message.body.startsWith("Inquiry:"));
    if (!alreadyExists) {
      state.directMessages.push({
        id: crypto.randomUUID(),
        senderId: state.selectedViewerId,
        recipientId: member.id,
        body: `Inquiry: Hi ${member.name.split(" ")[0]}, I’d love to connect about joining the ${getSelectedProject()?.title || "current"} project.`,
        createdAt: new Date().toISOString(),
      });
      persistDirectMessages();
    }
  }

  setActiveScreen("chats");
  renderDirectMessages();
}

function getSelectedProjectMembers(project) {
  if (!project) return [];

  const talents = (project.talentSelections || [])
    .map((talentId) => state.talents.find((talent) => talent.id === talentId))
    .filter(Boolean)
    .map((talent) => ({
      id: talent.id,
      kind: "talent",
      name: talent.name,
      role: talent.role,
      photo: talent.photo,
      meta: talent.availabilitySummary || talent.location,
    }));

  const internalIds = [...new Set([project.editorId, ...(project.assigneeIds || [])].filter(Boolean))];
  const internal = internalIds
    .map((userId) => state.team.find((person) => person.id === userId) || state.users.find((person) => person.id === userId))
    .filter(Boolean)
    .map((person) => ({
      id: person.id,
      kind: "user",
      name: person.name,
      role: person.role,
      photo: person.photo,
      meta: person.location || person.status || "Internal team",
    }));

  return [...talents, ...internal];
}

function openMemberProfile(memberId, kind) {
  if (kind === "talent") {
    const talent = state.talents.find((entry) => entry.id === memberId);
    if (talent) openProfile(talent, "talent");
    return;
  }

  const person = state.team.find((entry) => entry.id === memberId) || state.users.find((entry) => entry.id === memberId);
  if (person) openProfile(person, "user");
}

function handleProfileMessage() {
  const profile = state.activeProfile;
  if (!profile) return;
  closeProfile();
  startMemberConversation(profile, profile.priceLabel ? "talent" : "user", {
    inquiry: !isProjectMember(profile.id, profile.priceLabel ? "talent" : "user"),
  });
}

function isUserInSelectedProject(userId) {
  const project = getSelectedProject();
  if (!project) return false;
  return project.editorId === userId || (project.assigneeIds || []).includes(userId);
}

function isProjectMember(memberId, kind) {
  const project = getSelectedProject();
  if (!project) return false;
  if (kind === "talent") return (project.talentSelections || []).includes(memberId);
  return isUserInSelectedProject(memberId);
}

function renderPermissionState() {
  Array.from(els.newProjectForm.elements).forEach((field) => {
    if (field.tagName === "BUTTON") {
      field.disabled = !state.permissions.canManageProjects;
      return;
    }
    field.disabled = !state.permissions.canManageProjects;
  });

  if (state.permissions.canManageProjects) {
    setStatus(
      els.projectFormStatus,
      "Create your brief here, then save talent and manage delivery without leaving the workspace.",
      "muted",
    );
  } else {
    setStatus(
      els.projectFormStatus,
      "Client portal users can browse talent and follow project progress, while internal creation controls stay protected.",
      "muted",
    );
  }
}

async function handleCreateProject(event) {
  event.preventDefault();

  if (!state.permissions.canManageProjects) return;

  const payload = {
    organizationId: state.selectedOrganizationId,
    viewerId: state.selectedViewerId,
    clientId: els.clientId.value,
    title: els.projectTitle.value.trim(),
    platform: els.projectPlatform.value,
    dueDate: els.projectDueDate.value,
    priority: els.projectPriority.value,
    deliverables: els.projectDeliverables.value.trim(),
    serviceNeeds: selectedValues(els.projectServiceNeeds),
    brief: els.projectBrief.value.trim(),
  };

  if (!payload.title || !payload.dueDate) {
    setStatus(els.projectFormStatus, "Add at least a campaign name and due date.", "error");
    return;
  }

  try {
    const project = await api("/api/projects", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    state.selectedProjectId = project.id;
    els.newProjectForm.reset();
    setDefaultDueDate();
    setStatus(els.projectFormStatus, `${project.title} is live. Now choose your talent and move it into production.`, "success");
    await loadData();
    setActiveScreen("projects");
  } catch (error) {
    setStatus(els.projectFormStatus, "The project could not be created.", "error");
  }
}

async function handleSendMessage(event) {
  event.preventDefault();

  const project = getSelectedProject();
  if (!project) return;

  const payload = {
    organizationId: state.selectedOrganizationId,
    viewerId: state.selectedViewerId,
    senderId: els.chatSender.value,
    body: els.chatMessage.value.trim(),
  };

  if (!payload.senderId || !payload.body) return;

  await api(`/api/projects/${project.id}/messages`, {
    method: "POST",
    body: JSON.stringify(payload),
  });

  els.chatMessage.value = "";
  await loadData();
  setActiveScreen("messages");
}

async function handleBookingWorkflowSave(event) {
  event.preventDefault();

  const projectId = els.calendarProjectSelect.value;
  if (!projectId || !state.permissions.canManageProjects) {
    return;
  }

  await updateProject(projectId, {
    schedule: {
      shootDate: els.scheduleShootDate.value || "",
      editDate: els.scheduleEditDate.value || "",
      reviewDate: els.scheduleReviewDate.value || "",
    },
  });

  els.calendarStatus.textContent = "Booking workflow saved for the selected project.";
}

async function handleAvailabilitySave(event) {
  event.preventDefault();

  const talentId = els.availabilityTalentSelect.value;
  if (!talentId || !state.permissions.canAssignTeam) {
    return;
  }

  const nextDate = els.availabilityNextDate.value || "";
  const nextSummary = nextDate ? `Next opening: ${formatDate(nextDate)}` : "Availability on request";

  await updateTalent(talentId, {
    nextAvailableDate: nextDate,
    availabilitySummary: nextSummary,
    availabilityDays: selectedValues(els.availabilityDays),
  });

  els.calendarStatus.textContent = "Talent availability updated.";
}

async function handleAssetUpload(event) {
  const project = getSelectedProject();
  const files = Array.from(event.target.files || []);

  if (!project || !files.length || !state.permissions.canManageProjects) {
    return;
  }

  const nextAssets = [
    ...(project.assets || []),
    ...files.map((file) => ({
      id: crypto.randomUUID(),
      name: file.name,
      type: file.type || "file",
      sizeLabel: formatFileSize(file.size),
    })),
  ];

  await updateProject(project.id, { assets: nextAssets });
  els.assetUploadStatus.textContent = `${files.length} file(s) added to ${project.title}.`;
  event.target.value = "";
}

async function handleDeliverySubmit() {
  const project = getSelectedProject();
  if (!project) return;

  await updateProject(project.id, { stage: "review", progress: Math.max(project.progress, 90) });
  await api(`/api/projects/${project.id}/messages`, {
    method: "POST",
    body: JSON.stringify({
      organizationId: state.selectedOrganizationId,
      viewerId: state.selectedViewerId,
      senderId: state.selectedViewerId,
      body: `Delivery package submitted for client review with ${(project.assets || []).length || 1} uploaded file groups.`,
    }),
  });

  els.assetUploadStatus.textContent = `${project.title} was submitted to the client review forum.`;
  await loadData();
  setActiveScreen("messages");
}

function openProfile(profile, kind) {
  const derived = buildProfilePayload(profile, kind);
  state.activeProfile = derived;
  els.profileSheetPhoto.src = derived.photo;
  els.profileSheetPhoto.alt = `${derived.name} profile photo`;
  els.profileSheetRole.textContent = derived.role;
  els.profileSheetName.textContent = derived.name;
  els.profileSheetMeta.textContent = derived.meta;
  els.profileSheetBio.textContent = derived.bio;
  els.profileAvailabilitySummary.textContent = derived.availabilitySummary;
  els.profileAvailabilityDays.innerHTML = derived.availabilityDays
    .map((day) => `<span>${day}</span>`)
    .join("");
  els.profileStats.innerHTML = derived.stats
    .map(
      (stat) => `
        <article class="profile-stat">
          <strong>${stat.value}</strong>
          <span>${stat.label}</span>
        </article>
      `,
    )
    .join("");
  els.profileSheetTags.innerHTML = derived.tags.map((tag) => `<span>${tag}</span>`).join("");
  els.profileGallery.innerHTML = derived.gallery
    .map((image, index) => `<img src="${image}" alt="${derived.name} gallery image ${index + 1}" />`)
    .join("");
  updateProfileBookingUI();
  els.profileModal.classList.remove("is-hidden");
}

function closeProfile() {
  state.activeProfile = null;
  els.profileModal.classList.add("is-hidden");
}

function buildProfilePayload(profile, kind) {
  const name = profile.name;
  const role = profile.role;
  const tags = profile.tags || profile.skills || [];
  const photo = profile.photo || `https://i.pravatar.cc/300?u=${encodeURIComponent(profile.id || name)}`;
  const gallery = profile.gallery || [
    `https://picsum.photos/seed/${encodeURIComponent((profile.id || name) + "-1")}/800/1000`,
    `https://picsum.photos/seed/${encodeURIComponent((profile.id || name) + "-2")}/800/1000`,
    `https://picsum.photos/seed/${encodeURIComponent((profile.id || name) + "-3")}/800/1000`,
  ];

  if (kind === "talent" || profile.priceLabel) {
    return {
      id: profile.id,
      name,
      role,
      photo,
      meta: `${profile.location} / ${profile.priceLabel || "Available now"} / ${profile.rating || "4.9"} rating`,
      availabilitySummary: profile.availabilitySummary || "Next opening within 48 hours",
      availabilityDays: profile.availabilityDays || ["Mon", "Tue", "Thu"],
      bio:
        profile.bio ||
        `${name} is a ${role.toLowerCase()} inside Micro Mgmt with a style built for social-first campaigns, fast collaboration, and polished delivery.`,
      tags,
      gallery,
      stats: [
        { label: "Rating", value: profile.rating || "4.9" },
        { label: "Rate", value: profile.priceLabel || "$500/day" },
        { label: "Status", value: profile.status || "Available" },
      ],
    };
  }

  return {
    id: profile.id,
    name,
    role,
    photo,
    meta: `${profile.location} / ${profile.status || "Available"} / ${profile.capacityHours || 0}h capacity`,
    availabilitySummary: profile.availabilitySummary || "Internal availability managed by ops",
    availabilityDays: profile.availabilityDays || ["Mon", "Wed", "Fri"],
    bio:
      profile.bio ||
      `${name} helps run projects inside Micro Mgmt with strengths in ${tags.slice(0, 3).join(", ").toLowerCase()}.`,
    tags,
    gallery,
    stats: [
      { label: "Utilization", value: `${profile.loadPercent || 0}%` },
      { label: "Capacity", value: `${profile.capacityHours || 0}h` },
      { label: "Role", value: role },
    ],
  };
}

function updateProfileBookingUI() {
  const project = getSelectedProject();
  const profile = state.activeProfile;
  const matchedTalent = state.talents.find((talent) => talent.id === profile?.id || talent.name === profile?.name);
  const alreadyBooked = matchedTalent && project?.talentSelections?.includes(matchedTalent.id);
  const memberKind = matchedTalent ? "talent" : "user";
  const inProject = profile ? isProjectMember(profile.id, memberKind) : false;

  els.profileBookButton.disabled = !project || !matchedTalent || !state.permissions.canAssignTeam || alreadyBooked;
  els.profileBookButton.textContent = alreadyBooked ? "Already added" : "Add to team";
  els.profileMessageButton.textContent = inProject ? "Message privately" : "Inquire privately";

  if (alreadyBooked) {
    els.profileBookStatus.textContent = `${profile.name} is already saved to ${project.title}.`;
  } else if (!project) {
    els.profileBookStatus.textContent = "Select a project first, then add this creator to your team from their profile.";
  } else if (!matchedTalent) {
    els.profileBookStatus.textContent = "This profile is view-only and cannot be booked from the marketplace.";
  } else {
    els.profileBookStatus.textContent = `Add ${profile.name} directly into ${project.title}, or inquire privately first.`;
  }
}

async function handleProfileBooking() {
  const project = getSelectedProject();
  const profile = state.activeProfile;
  const matchedTalent = state.talents.find((talent) => talent.id === profile?.id || talent.name === profile?.name);

  if (!project || !matchedTalent || !state.permissions.canAssignTeam) {
    return;
  }

  const nextSelections = [...new Set([...(project.talentSelections || []), matchedTalent.id])];
  await updateProject(project.id, { talentSelections: nextSelections });
  updateProfileBookingUI();
  setActiveScreen("bookings");
}

async function updateProject(projectId, patch) {
  await api(`/api/projects/${projectId}`, {
    method: "PATCH",
    body: JSON.stringify({
      ...patch,
      organizationId: state.selectedOrganizationId,
      viewerId: state.selectedViewerId,
    }),
  });
  await loadData();
}

async function updateTalent(talentId, patch) {
  await api(`/api/talents/${talentId}`, {
    method: "PATCH",
    body: JSON.stringify({
      ...patch,
      organizationId: state.selectedOrganizationId,
      viewerId: state.selectedViewerId,
    }),
  });
  await loadData();
}

async function handleOrganizationChange(event) {
  state.selectedOrganizationId = event.target.value;
  state.selectedViewerId = "";
  state.selectedProjectId = "";
  await loadData();
}

async function handleViewerChange(event) {
  state.selectedViewerId = event.target.value;
  state.selectedProjectId = "";
  await loadData();
}

function handleTalentFilterChange(event) {
  state.selectedTalentFilter = event.target.value;
  renderTalentFeed();
}

function buildEditorOptions(selectedEditorId) {
  return [
    '<option value="">No editor yet</option>',
    ...state.team
      .filter((person) => person.role === "Editor")
      .map(
        (person) =>
          `<option value="${person.id}" ${selectedEditorId === person.id ? "selected" : ""}>${person.name} / ${person.skills.join(", ")}</option>`,
      ),
  ].join("");
}

function buildTeamOptions(selectedIds) {
  return [
    '<option value="">Unassigned</option>',
    ...state.team.map(
      (person) =>
        `<option value="${person.id}" ${selectedIds.includes(person.id) ? "selected" : ""}>${person.name} / ${person.role}</option>`,
    ),
  ].join("");
}

function selectedValues(selectElement) {
  return Array.from(selectElement.selectedOptions).map((option) => option.value);
}

function getSelectedProject() {
  return state.projects.find((project) => project.id === state.selectedProjectId);
}

function setSyncStatus(label, isError) {
  els.syncStatus.textContent = label;
  els.syncStatus.className = isError ? "badge status-risk" : "badge status-on-track";
}

function setStatus(element, message, tone) {
  element.className = `status-card ${tone}`;
  element.textContent = message;
}

async function api(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "Request failed");
  }

  return response.json();
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date(`${value}T12:00:00`));
}

function formatDateTime(value) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatFileSize(bytes) {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

init();
