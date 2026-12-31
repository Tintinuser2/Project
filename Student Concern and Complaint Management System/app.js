const CONCERNS_KEY = "campus_concerns";
const MAX_IMAGE_BYTES = 700 * 1024;

const session = JSON.parse(localStorage.getItem("campus_session"));
if (!session || session.role !== "student") {
  window.location.href = "Login.html";
}

const studentMeta = document.getElementById("studentMeta");
const logoutBtn = document.getElementById("logoutBtn");
const tabButtons = document.querySelectorAll(".tab-btn");
const tabPanels = document.querySelectorAll(".tab-panel");
const quickSubmitBtn = document.getElementById("quickSubmitBtn");

const concernForm = document.getElementById("concernForm");
const titleInput = document.getElementById("title");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("dateSubmitted");
const descriptionInput = document.getElementById("description");
const attachmentInput = document.getElementById("attachment");
const previewBox = document.getElementById("previewBox");
const previewImg = document.getElementById("previewImg");
const clearAttachmentBtn = document.getElementById("clearAttachmentBtn");
const concernMessage = document.getElementById("concernMessage");

const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const recentList = document.getElementById("recentList");
const trackList = document.getElementById("trackList");
const responsesList = document.getElementById("responsesList");

let currentAttachment = null;

if (studentMeta && session) {
  studentMeta.textContent = `${session.name} (${session.email})`;
}

dateInput.value = new Date().toISOString().split("T")[0];

function switchTab(tabName) {
  tabButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tabName);
  });
  tabPanels.forEach((panel) => {
    panel.classList.toggle("active", panel.id === `tab-${tabName}`);
  });
}

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

quickSubmitBtn.addEventListener("click", () => switchTab("submit"));

function getConcerns() {
  return JSON.parse(localStorage.getItem(CONCERNS_KEY)) || [];
}

function saveConcerns(concerns) {
  localStorage.setItem(CONCERNS_KEY, JSON.stringify(concerns));
}

function getMyConcerns() {
  return getConcerns()
    .filter((item) => item.studentEmail === session.email)
    .sort((a, b) => b.createdAt - a.createdAt);
}

function escapeHtml(text = "") {
  const div = document.createElement("div");
  div.textContent = String(text);
  return div.innerHTML;
}

function isSafeImageDataUrl(url = "") {
  return /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(url);
}

function badgeClass(status) {
  if (status === "Resolved") return "badge-resolved";
  if (status === "In Review") return "badge-review";
  return "badge-pending";
}

function setFormMessage(text, isError = true) {
  concernMessage.style.color = isError ? "#c0392b" : "#1e8449";
  concernMessage.textContent = text;
}

function resetAttachment() {
  currentAttachment = null;
  attachmentInput.value = "";
  previewImg.src = "";
  previewBox.classList.add("hidden");
}

attachmentInput.addEventListener("change", function () {
  const file = attachmentInput.files[0];
  if (!file) {
    resetAttachment();
    return;
  }

  if (!file.type.startsWith("image/")) {
    setFormMessage("Please select an image file.");
    resetAttachment();
    return;
  }

  if (file.size > MAX_IMAGE_BYTES) {
    setFormMessage("Image must be 700 KB or smaller for local storage.");
    resetAttachment();
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    currentAttachment = {
      name: file.name,
      dataUrl: reader.result
    };
    previewImg.src = reader.result;
    previewBox.classList.remove("hidden");
    setFormMessage("", false);
  };
  reader.readAsDataURL(file);
});

clearAttachmentBtn.addEventListener("click", resetAttachment);

function renderDashboard(concerns) {
  document.getElementById("totalCount").textContent = concerns.length;
  document.getElementById("pendingCount").textContent = concerns.filter(
    (c) => c.status === "Pending"
  ).length;
  document.getElementById("resolvedCount").textContent = concerns.filter(
    (c) => c.status === "Resolved"
  ).length;

  const recent = concerns.slice(0, 5);
  if (recent.length === 0) {
    recentList.innerHTML = `<li class="empty-state">No concerns submitted yet.</li>`;
    return;
  }

  recentList.innerHTML = recent
    .map(
      (item) => `
        <li class="submission-item">
          <div class="submission-top">
            <div>
              <strong>${escapeHtml(item.title)}</strong>
              <span class="id-tag">${escapeHtml(item.id)}</span>
            </div>
            <span class="badge ${badgeClass(item.status)}">${escapeHtml(item.status)}</span>
          </div>
          <p class="muted">${escapeHtml(item.category)} · Submitted ${escapeHtml(item.dateSubmitted)}</p>
        </li>
      `
    )
    .join("");
}

function renderTracking(concerns) {
  const query = searchInput.value.trim().toLowerCase();
  const status = statusFilter.value;

  const filtered = concerns.filter((item) => {
    const matchesStatus = status === "all" || item.status === status;
    const matchesQuery =
      !query ||
      item.title.toLowerCase().includes(query) ||
      item.id.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query);
    return matchesStatus && matchesQuery;
  });

  if (filtered.length === 0) {
    trackList.innerHTML = `<p class="empty-state">No matching concerns found.</p>`;
    return;
  }

  trackList.innerHTML = filtered
    .map((item) => {
      const response = item.adminResponse || {};
      const feedback = response.message || "Awaiting administrator feedback.";
      const attachmentHtml =
        item.attachment && isSafeImageDataUrl(item.attachment.dataUrl)
          ? `<img class="attachment-thumb" src="${item.attachment.dataUrl}" alt="${escapeHtml(item.attachment.name)}" />`
          : "";

      return `
        <article class="track-card" data-id="${escapeHtml(item.id)}">
          <div class="submission-top">
            <div>
              <h3>${escapeHtml(item.title)}</h3>
              <p class="muted">${escapeHtml(item.id)} · ${escapeHtml(item.category)} · ${escapeHtml(item.dateSubmitted)}</p>
            </div>
            <span class="badge ${badgeClass(item.status)}">${escapeHtml(item.status)}</span>
          </div>
          <p class="submission-body">${escapeHtml(item.description)}</p>
          ${attachmentHtml}
          <div class="feedback-box">
            <strong>Admin feedback:</strong>
            <p>${escapeHtml(feedback)}</p>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderResponses(concerns) {
  const withResponses = concerns.filter((item) => {
    const r = item.adminResponse;
    return r && (r.message || r.actionTaken || r.resolutionDetails);
  });

  if (withResponses.length === 0) {
    responsesList.innerHTML = `<p class="empty-state">No administrator responses recorded yet.</p>`;
    return;
  }

  responsesList.innerHTML = withResponses
    .map((item) => {
      const r = item.adminResponse;
      return `
        <article class="response-card" data-id="${escapeHtml(item.id)}">
          <div class="submission-top">
            <div>
              <h3>${escapeHtml(item.title)}</h3>
              <p class="muted">${escapeHtml(item.id)} · Updated ${escapeHtml(r.updatedAt || item.dateSubmitted)}</p>
            </div>
            <span class="badge ${badgeClass(item.status)}">${escapeHtml(item.status)}</span>
          </div>
          <div class="response-grid">
            <div>
              <span class="detail-label">Administrator message</span>
              <p>${escapeHtml(r.message || "—")}</p>
            </div>
            <div>
              <span class="detail-label">Action taken</span>
              <p>${escapeHtml(r.actionTaken || "—")}</p>
            </div>
            <div>
              <span class="detail-label">Resolution details</span>
              <p>${escapeHtml(r.resolutionDetails || "Pending final resolution.")}</p>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function refreshAll() {
  const myConcerns = getMyConcerns();
  renderDashboard(myConcerns);
  renderTracking(myConcerns);
  renderResponses(myConcerns);
}

concernForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const title = titleInput.value.trim();
  const category = categoryInput.value;
  const dateSubmitted = dateInput.value;
  const description = descriptionInput.value.trim();

  if (!title || !category || !dateSubmitted || !description) {
    setFormMessage("Please fill out all required fields.");
    return;
  }

  const allConcerns = getConcerns();
  allConcerns.push({
    id: "CMP-" + String(Date.now()).slice(-6),
    studentId: session.id,
    studentEmail: session.email,
    studentName: session.name,
    title,
    category,
    dateSubmitted,
    description,
    attachment: currentAttachment,
    status: "Pending",
    adminResponse: {
      message: "",
      actionTaken: "",
      resolutionDetails: "",
      updatedAt: ""
    },
    createdAt: Date.now()
  });

  try {
    saveConcerns(allConcerns);
  } catch (err) {
    setFormMessage("Storage limit reached. Try submitting without the image attachment.");
    return;
  }

  concernForm.reset();
  resetAttachment();
  dateInput.value = new Date().toISOString().split("T")[0];
  setFormMessage("Concern submitted successfully.", false);
  refreshAll();
  switchTab("track");
});

searchInput.addEventListener("input", () => renderTracking(getMyConcerns()));
statusFilter.addEventListener("change", () => renderTracking(getMyConcerns()));

logoutBtn.addEventListener("click", function () {
  localStorage.removeItem("campus_session");
  window.location.href = "Login.html";
});

refreshAll();