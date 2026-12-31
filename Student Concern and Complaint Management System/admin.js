const CONCERNS_KEY = "campus_concerns";

const session = JSON.parse(localStorage.getItem("campus_session"));
if (!session || session.role !== "admin") {
  window.location.href = "Login.html";
}

const adminMeta = document.getElementById("adminMeta");
const logoutBtn = document.getElementById("logoutBtn");
const tabButtons = document.querySelectorAll(".tab-btn");
const tabPanels = document.querySelectorAll(".tab-panel");
const goManageBtn = document.getElementById("goManageBtn");

const adminSearchInput = document.getElementById("adminSearchInput");
const adminCategoryFilter = document.getElementById("adminCategoryFilter");
const adminStatusFilter = document.getElementById("adminStatusFilter");
const adminRecentList = document.getElementById("adminRecentList");
const adminConcernsList = document.getElementById("adminConcernsList");

const editorPlaceholder = document.getElementById("editorPlaceholder");
const adminResponseForm = document.getElementById("adminResponseForm");
const selectedMeta = document.getElementById("selectedMeta");
const statusSelect = document.getElementById("statusSelect");
const rejectionGroup = document.getElementById("rejectionGroup");
const rejectionReasonInput = document.getElementById("rejectionReason");
const adminMessageInput = document.getElementById("adminMessageInput");
const adminExplanationInput = document.getElementById("adminExplanationInput");
const actionsTakenInput = document.getElementById("actionsTakenInput");
const adminMessage = document.getElementById("adminMessage");

const reportFromDate = document.getElementById("reportFromDate");
const reportToDate = document.getElementById("reportToDate");
const clearDatesBtn = document.getElementById("clearDatesBtn");
const printReportBtn = document.getElementById("printReportBtn");
const reportTableBody = document.getElementById("reportTableBody");

let selectedConcernId = null;

if (adminMeta && session) {
  adminMeta.textContent = `${session.name} (${session.email})`;
}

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

goManageBtn.addEventListener("click", () => switchTab("manage"));

function getConcerns() {
  return JSON.parse(localStorage.getItem(CONCERNS_KEY)) || [];
}

function saveConcerns(concerns) {
  localStorage.setItem(CONCERNS_KEY, JSON.stringify(concerns));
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
  if (status === "In Progress") return "badge-progress";
  if (status === "Under Review") return "badge-review";
  if (status === "Rejected") return "badge-rejected";
  return "badge-pending";
}

function toggleRejectionField() {
  const isRejected = statusSelect.value === "Rejected";
  rejectionGroup.classList.toggle("hidden", !isRejected);
  rejectionReasonInput.required = isRejected;
}

statusSelect.addEventListener("change", toggleRejectionField);

function renderDashboard(concerns) {
  const total = concerns.length;
  const pending = concerns.filter((c) => c.status === "Pending").length;
  const inProgress = concerns.filter((c) => c.status === "In Progress").length;
  const resolved = concerns.filter((c) => c.status === "Resolved").length;

  document.getElementById("adminTotalCount").textContent = total;
  document.getElementById("adminPendingCount").textContent = pending;
  document.getElementById("adminProgressCount").textContent = inProgress;
  document.getElementById("adminResolvedCount").textContent = resolved;

  const recent = concerns.slice(0, 5);
  if (recent.length === 0) {
    adminRecentList.innerHTML = `<li class="empty-state">No student complaints submitted yet.</li>`;
    return;
  }

  adminRecentList.innerHTML = recent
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
          <p class="muted">${escapeHtml(item.studentName || item.studentEmail)} · ${escapeHtml(item.category)} · ${escapeHtml(item.dateSubmitted)}</p>
        </li>
      `
    )
    .join("");
}

function openEditor(concernId) {
  const concern = getConcerns().find((c) => c.id === concernId);
  if (!concern) return;

  selectedConcernId = concern.id;
  const response = concern.adminResponse || {};
  const attachmentHtml =
    concern.attachment && isSafeImageDataUrl(concern.attachment.dataUrl)
      ? `<img class="attachment-thumb" src="${concern.attachment.dataUrl}" alt="${escapeHtml(concern.attachment.name)}" />`
      : "";

  selectedMeta.innerHTML = `
    <div class="submission-top">
      <div>
        <strong>${escapeHtml(concern.title)}</strong>
        <span class="id-tag">${escapeHtml(concern.id)}</span>
      </div>
      <span class="badge ${badgeClass(concern.status)}">${escapeHtml(concern.status)}</span>
    </div>
    <p class="muted">Student: ${escapeHtml(concern.studentName || "Student")} (${escapeHtml(concern.studentEmail)})</p>
    <p class="muted">Category: ${escapeHtml(concern.category)} · Date: ${escapeHtml(concern.dateSubmitted)}</p>
    <p class="submission-body">${escapeHtml(concern.description)}</p>
    ${attachmentHtml}
  `;

  statusSelect.value = concern.status || "Pending";
  rejectionReasonInput.value = response.rejectionReason || "";
  adminMessageInput.value = response.message || "";
  adminExplanationInput.value = response.explanation || "";
  actionsTakenInput.value = response.actionTaken || "";
  adminMessage.textContent = "";

  toggleRejectionField();
  editorPlaceholder.classList.add("hidden");
  adminResponseForm.classList.remove("hidden");
  renderManageList(getConcerns());
}

function renderManageList(concerns) {
  const query = adminSearchInput.value.trim().toLowerCase();
  const category = adminCategoryFilter.value;
  const status = adminStatusFilter.value;

  const filtered = concerns.filter((item) => {
    const matchesCategory = category === "all" || item.category === category;
    const matchesStatus = status === "all" || item.status === status;
    const matchesQuery =
      !query ||
      item.id.toLowerCase().includes(query) ||
      item.title.toLowerCase().includes(query) ||
      (item.studentName || "").toLowerCase().includes(query) ||
      (item.studentEmail || "").toLowerCase().includes(query);
    return matchesCategory && matchesStatus && matchesQuery;
  });

  if (filtered.length === 0) {
    adminConcernsList.innerHTML = `<p class="empty-state">No complaints match the current filters.</p>`;
    return;
  }

  adminConcernsList.innerHTML = filtered
    .map((item) => {
      const isSelected = item.id === selectedConcernId ? "selected-card" : "";
      return `
        <article class="track-card ${isSelected}" data-id="${escapeHtml(item.id)}">
          <div class="submission-top">
            <div>
              <h3>${escapeHtml(item.title)}</h3>
              <p class="muted">${escapeHtml(item.id)} · ${escapeHtml(item.category)} · ${escapeHtml(item.dateSubmitted)}</p>
              <p class="muted">Student: ${escapeHtml(item.studentName || item.studentEmail)}</p>
            </div>
            <span class="badge ${badgeClass(item.status)}">${escapeHtml(item.status)}</span>
          </div>
          <p class="submission-body">${escapeHtml(item.description)}</p>
          <button type="button" class="btn-inline review-btn" data-id="${escapeHtml(item.id)}">
            Review / Respond
          </button>
        </article>
      `;
    })
    .join("");
}

function renderReports(concerns) {
  const fromVal = reportFromDate.value;
  const toVal = reportToDate.value;

  const filtered = concerns.filter((item) => {
    const d = item.dateSubmitted || "";
    if (fromVal && d < fromVal) return false;
    if (toVal && d > toVal) return false;
    return true;
  });

  const pendingCount = filtered.filter((c) => c.status === "Pending").length;
  const resolvedCount = filtered.filter((c) => c.status === "Resolved").length;

  document.getElementById("reportTotalCount").textContent = filtered.length;
  document.getElementById("reportPendingCount").textContent = pendingCount;
  document.getElementById("reportResolvedCount").textContent = resolvedCount;

  if (filtered.length === 0) {
    reportTableBody.innerHTML = `
      <tr>
        <td colspan="7" class="empty-state">No complaint records found for this date range.</td>
      </tr>
    `;
    return;
  }

  reportTableBody.innerHTML = filtered
    .map((item) => {
      const response = item.adminResponse || {};
      return `
        <tr>
          <td>${escapeHtml(item.id)}</td>
          <td>${escapeHtml(item.dateSubmitted)}</td>
          <td>${escapeHtml(item.studentName || item.studentEmail)}</td>
          <td>${escapeHtml(item.title)}</td>
          <td>${escapeHtml(item.category)}</td>
          <td><span class="badge ${badgeClass(item.status)}">${escapeHtml(item.status)}</span></td>
          <td>${escapeHtml(response.actionTaken || "—")}</td>
        </tr>
      `;
    })
    .join("");
}

function refreshAll() {
  const concerns = getConcerns().sort(
    (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
  );
  renderDashboard(concerns);
  renderManageList(concerns);
  renderReports(concerns);
}

adminConcernsList.addEventListener("click", (event) => {
  const btn = event.target.closest(".review-btn");
  if (!btn) return;
  openEditor(btn.dataset.id);
});

adminResponseForm.addEventListener("submit", function (event) {
  event.preventDefault();
  if (!selectedConcernId) return;

  const newStatus = statusSelect.value;
  const rejectionReason = rejectionReasonInput.value.trim();
  const messageText = adminMessageInput.value.trim();
  const explanationText = adminExplanationInput.value.trim();
  const actionsTakenText = actionsTakenInput.value.trim();

  if (newStatus === "Rejected" && !rejectionReason) {
    adminMessage.style.color = "#c0392b";
    adminMessage.textContent = "Please provide an explanation for rejecting this complaint.";
    return;
  }

  const concerns = getConcerns();
  const index = concerns.findIndex((c) => c.id === selectedConcernId);
  if (index === -1) return;

  const combinedMessage =
    newStatus === "Rejected" && rejectionReason
      ? `${messageText} (Reason: ${rejectionReason})`
      : messageText;

  concerns[index].status = newStatus;
  concerns[index].adminResponse = {
    message: combinedMessage,
    explanation: explanationText,
    rejectionReason: newStatus === "Rejected" ? rejectionReason : "",
    actionTaken: actionsTakenText,
    updatedAt: new Date().toISOString().split("T")[0],
    updatedBy: session.email
  };

  saveConcerns(concerns);

  adminMessage.style.color = "#1e8449";
  adminMessage.textContent = "Status and response saved.";
  refreshAll();
  openEditor(selectedConcernId);
});

adminSearchInput.addEventListener("input", () => renderManageList(getConcerns()));
adminCategoryFilter.addEventListener("change", () => renderManageList(getConcerns()));
adminStatusFilter.addEventListener("change", () => renderManageList(getConcerns()));

reportFromDate.addEventListener("change", () => renderReports(getConcerns()));
reportToDate.addEventListener("change", () => renderReports(getConcerns()));

clearDatesBtn.addEventListener("click", () => {
  reportFromDate.value = "";
  reportToDate.value = "";
  renderReports(getConcerns());
});

printReportBtn.addEventListener("click", () => {
  switchTab("reports");
  window.print();
});

logoutBtn.addEventListener("click", function () {
  localStorage.removeItem("campus_session");
  window.location.href = "Login.html";
});

refreshAll();
