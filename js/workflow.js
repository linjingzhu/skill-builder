let workflowSteps = [];
let savedWorkflows = JSON.parse(localStorage.getItem("savedWorkflows") || "[]");

function renderWorkflowSteps() {
  const el = document.getElementById("wf-steps");
  if (!workflowSteps.length) {
    el.innerHTML = '<div class="help">단계를 추가하세요.</div>';
    return;
  }
  el.innerHTML = workflowSteps.map((s, i) => `
    <div class="flow-step" style="justify-content:space-between;">
      <div style="display:flex;align-items:center;gap:10px;">
        <span class="num">${i + 1}</span>
        <span style="font-size:11px;color:var(--muted);">${s.type}</span>
        <span>${s.text}</span>
      </div>
      <button class="secondary" style="padding:4px 8px;font-size:12px;" onclick="removeWorkflowStep(${i})">삭제</button>
    </div>
  `).join("");
}

function addWorkflowStep() {
  const type = document.getElementById("wf-step-type").value;
  const text = document.getElementById("wf-step-text").value.trim();
  if (!text) return;
  workflowSteps.push({ type, text });
  document.getElementById("wf-step-text").value = "";
  renderWorkflowSteps();
  updateWorkflowPreview();
}

function removeWorkflowStep(idx) {
  workflowSteps.splice(idx, 1);
  renderWorkflowSteps();
  updateWorkflowPreview();
}

function clearWorkflow() {
  workflowSteps = [];
  document.getElementById("wf-name").value = "";
  document.getElementById("wf-desc").value = "";
  renderWorkflowSteps();
  updateWorkflowPreview();
  document.getElementById("wf-status").textContent = "초기화됨.";
}

function updateWorkflowPreview() {
  const name = document.getElementById("wf-name").value.trim() || "workflow";
  const desc = document.getElementById("wf-desc").value.trim();
  let body = `# ${name}\n\n## 개요\n${desc || "워크플로우 설명"}\n\n## 단계\n`;
  if (workflowSteps.length) {
    body += workflowSteps.map((s, i) => `${i + 1}. [${s.type}] ${s.text}`).join("\n");
  } else {
    body += "1. 단계 추가 필요";
  }
  document.getElementById("wf-preview").textContent = body;
}

function generateFromWorkflow() {
  const name = document.getElementById("wf-name").value.trim();
  const desc = document.getElementById("wf-desc").value.trim();
  if (!name || !workflowSteps.length) {
    document.getElementById("wf-status").textContent = "이름과 최소 1개 단계 필요.";
    document.getElementById("wf-status").className = "status err";
    return;
  }
  document.getElementById("name").value = name;
  document.getElementById("description").value = desc || `${name} 워크플로우를 실행한다.`;
  document.getElementById("type").value = "workflow";
  let body = `# ${name}\n\n## 개요\n${desc || "자동화 워크플로우"}\n\n## 단계\n`;
  body += workflowSteps.map((s, i) => `${i + 1}. ${s.text}`).join("\n");
  body += "\n\n## 완료 조건\n- 모든 단계 성공 시 결과 반환";
  document.getElementById("body").value = body;
  document.querySelector('.nav-item[data-section="builder"]').click();
  generate();
  document.getElementById("wf-status").textContent = "스킬 제작기로 전달됨.";
  document.getElementById("wf-status").className = "status ok";
}

function saveWorkflow() {
  const name = document.getElementById("wf-name").value.trim();
  if (!name || !workflowSteps.length) return;
  const wf = {
    name,
    desc: document.getElementById("wf-desc").value.trim(),
    steps: [...workflowSteps],
    savedAt: new Date().toISOString()
  };
  const idx = savedWorkflows.findIndex(w => w.name === name);
  if (idx >= 0) savedWorkflows[idx] = wf; else savedWorkflows.push(wf);
  localStorage.setItem("savedWorkflows", JSON.stringify(savedWorkflows));
  renderSavedWorkflows();
  document.getElementById("wf-status").textContent = "저장됨.";
  document.getElementById("wf-status").className = "status ok";
}

function renderSavedWorkflows() {
  const el = document.getElementById("wf-saved");
  if (!savedWorkflows.length) {
    el.innerHTML = '<div class="help">저장된 워크플로우 없음</div>';
    return;
  }
  el.innerHTML = savedWorkflows.map(w => `
    <div class="skill-card" onclick="loadWorkflow('${w.name}')">
      <h3>${w.name}</h3>
      <p>${w.desc || ""}</p>
      <div class="tags"><span class="tag">${w.steps.length}단계</span></div>
    </div>
  `).join("");
}

function loadWorkflow(name) {
  const wf = savedWorkflows.find(w => w.name === name);
  if (!wf) return;
  document.getElementById("wf-name").value = wf.name;
  document.getElementById("wf-desc").value = wf.desc || "";
  workflowSteps = [...wf.steps];
  renderWorkflowSteps();
  updateWorkflowPreview();
}

// Init workflow
renderWorkflowSteps();
updateWorkflowPreview();
renderSavedWorkflows();
document.getElementById("wf-name")?.addEventListener("input", updateWorkflowPreview);
document.getElementById("wf-desc")?.addEventListener("input", updateWorkflowPreview);