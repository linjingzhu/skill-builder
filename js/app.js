const CATEGORIES = ["코딩","문서","디자인","리서치","데이터","자동화","마케팅","기타"];

const OSS_SKILLS = [
  { name: "pdf-tools", desc: "PDF 회전, 분할, 텍스트 추출.", cats: ["문서작성","워크플로"], body: "# PDF Tools\n\n1. 파일 확인\n2. 요청된 작업 수행\n3. 결과 반환" },
  { name: "code-review", desc: "코드 리뷰 및 개선점 제안.", cats: ["코드리뷰","백엔드"], body: "# Code Review\n\n1. 변경사항 분석\n2. 이슈 목록화\n3. 수정 제안" },
  { name: "research-summary", desc: "자료 조사 후 요약 리포트 생성.", cats: ["리서치","요약"], body: "# Research Summary\n\n1. 소스 수집\n2. 핵심 추출\n3. 구조화된 요약" }
];

const DEFAULT_SKILLS = [
  { name: "commit-message", desc: "컨벤셔널 커밋 메시지 작성.", cats: ["코드리뷰","워크플로"], body: "# Commit Message\n\n1. 변경 요약\n2. 타입·스코프 결정\n3. 메시지 작성" },
  { name: "doc-generator", desc: "코드/API 문서 초안 생성.", cats: ["기술문서"], body: "# Doc Generator\n\n1. 대상 파악\n2. 구조 설계\n3. 초안 작성" }
];

let mySkills = JSON.parse(localStorage.getItem("mySkills") || "[]");

function validateName(name) {
  if (!name || name.length < 2 || name.length > 64) return "이름은 2~64자여야 합니다.";
  if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(name)) return "소문자, 숫자, 하이픈만. 시작/끝은 문자 또는 숫자.";
  if (name.includes("claude") || name.includes("anthropic")) return "claude/anthropic 포함 불가.";
  return null;
}

function getSelectedCats() {
  return Array.from(document.querySelectorAll("#builder .chip.active")).map(c => c.dataset.cat);
}

function buildSkillMd() {
  const name = document.getElementById("name").value.trim();
  const desc = document.getElementById("description").value.trim().replace(/"/g, '\\"');
  const body = document.getElementById("body").value;
  const type = document.getElementById("type").value;
  const grok = document.getElementById("p-grok").checked;
  let fm = `---\nname: ${name}\ndescription: "${desc}"`;
  if (grok) fm += `\ntype: ${type}\nlifecycle: active`;
  fm += `\n---\n\n${body.trim()}`;
  return fm;
}

function extractSteps(body) {
  const lines = body.split("\n");
  const steps = [];
  for (const line of lines) {
    const m = line.match(/^\s*(\d+)\.\s+(.+)/);
    if (m) steps.push(m[2]);
  }
  return steps.slice(0, 8);
}

function generate() {
  const name = document.getElementById("name").value.trim();
  const err = validateName(name);
  const status = document.getElementById("status");
  if (err) { status.textContent = err; status.className = "status err"; return; }
  if (!document.getElementById("description").value.trim()) { status.textContent = "설명을 입력하세요."; status.className = "status err"; return; }

  document.getElementById("preview-skill").textContent = buildSkillMd();

  const steps = extractSteps(document.getElementById("body").value);
  const flow = document.getElementById("flow-container");
  if (steps.length) {
    flow.innerHTML = `<label>실행 순서 시각화</label><div class="flow">${steps.map((s,i) => `<div class="flow-step"><span class="num">${i+1}</span>${s}</div>`).join("")}</div>`;
  } else {
    flow.innerHTML = `<label>실행 순서</label><div class="help">본문에 1. 2. 3. 형태 단계를 쓰면 시각화됩니다.</div>`;
  }

  const ex = document.getElementById("example-out").value.trim();
  const exPrev = document.getElementById("example-preview");
  if (ex) {
    exPrev.innerHTML = `<label>결과물 예시</label><div class="example-box"><strong>예시</strong><br>${ex.replace(/\n/g,"<br>")}</div>`;
  } else {
    exPrev.innerHTML = "";
  }

  status.textContent = "미리보기 갱신됨.";
  status.className = "status ok";
}

function saveToLibrary() {
  const name = document.getElementById("name").value.trim();
  const err = validateName(name);
  if (err) { document.getElementById("status").textContent = err; document.getElementById("status").className = "status err"; return; }
  const existing = mySkills.find(s => s.name === name) || {};
  const skill = {
    name,
    desc: document.getElementById("description").value.trim(),
    body: document.getElementById("body").value,
    example: document.getElementById("example-out").value.trim(),
    cats: getSelectedCats(),
    type: document.getElementById("type").value,
    platforms: {
      claude: document.getElementById("p-claude").checked,
      codex: document.getElementById("p-codex").checked,
      grok: document.getElementById("p-grok").checked
    },
    grokExtras: document.getElementById("include-grok-extras").checked,
    version: (existing.version || 0) + 1,
    history: [...(existing.history || []), { at: new Date().toISOString(), note: "saved" }],
    savedAt: new Date().toISOString()
  };
  const idx = mySkills.findIndex(s => s.name === name);
  if (idx >= 0) mySkills[idx] = skill; else mySkills.push(skill);
  localStorage.setItem("mySkills", JSON.stringify(mySkills));
  document.getElementById("status").textContent = "내 라이브러리에 저장됨.";
  document.getElementById("status").className = "status ok";
  renderMySkills();
}

async function downloadZip() {
  const name = document.getElementById("name").value.trim();
  if (validateName(name)) return;
  const zip = new JSZip();
  const folder = zip.folder(name);
  folder.file("SKILL.md", buildSkillMd());
  if (document.getElementById("p-grok").checked && document.getElementById("include-grok-extras").checked) {
    folder.file("CHANGELOG.md", `# Changelog\n\n## ${new Date().toISOString().slice(0,10)}\n- Initial creation\n`);
    const evals = folder.folder("evals");
    evals.file("evals.json", JSON.stringify({skill:name, test_cases:[{name:"basic",input:"예시",assertions:["기대"]}]}, null, 2));
    evals.file("triggers.json", JSON.stringify({skill:name, test_cases:[{input:"트리거",should_trigger:true}]}, null, 2));
  }
  const blob = await zip.generateAsync({type:"blob"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${name}.zip`;
  a.click();
}

function loadSkill(skill) {
  document.getElementById("name").value = skill.name;
  document.getElementById("description").value = skill.desc || "";
  document.getElementById("body").value = skill.body || "";
  document.getElementById("example-out").value = skill.example || "";
  document.querySelectorAll("#builder .chip").forEach(c => {
    c.classList.toggle("active", (skill.cats || []).includes(c.dataset.cat));
  });
  document.querySelector(".nav-item[data-section='builder']").click();
  generate();
}

function renderCards(containerId, skills, filter = "all", searchTerm = "") {
  const el = document.getElementById(containerId);
  let filtered = filter === "all" ? skills : skills.filter(s => (s.cats || []).includes(filter));
  if (searchTerm) {
    const q = searchTerm.toLowerCase();
    filtered = filtered.filter(s =>
      (s.name || "").toLowerCase().includes(q) ||
      (s.desc || "").toLowerCase().includes(q) ||
      (s.cats || []).some(c => c.toLowerCase().includes(q)) ||
      (s.body || "").toLowerCase().includes(q)
    );
  }
  if (!filtered.length) {
    el.innerHTML = `<div style="color:var(--muted);padding:20px;">해당 조건의 스킬이 없습니다.</div>`;
    return;
  }
  el.innerHTML = filtered.map(s => `
    <div class="skill-card" onclick='loadSkill(${JSON.stringify(s).replace(/'/g,"\\'")})'>
      <h3>${s.name} ${s.version ? `<span style="font-size:11px;color:var(--muted);">v${s.version}</span>` : ""}</h3>
      <p>${s.desc || ""}</p>
      <div class="tags">${(s.cats || []).map(c => `<span class="tag">${c}</span>`).join("")}</div>
    </div>
  `).join("");
}

function renderMySkills(filter) {
  const active = document.querySelector("#my-filter-chips .chip.active");
  const f = filter || (active ? active.dataset.filter : "all");
  const q = document.getElementById("my-search")?.value || "";
  renderCards("my-skills", mySkills, f, q);
}
function renderOSS(filter) {
  const active = document.querySelector("#oss-filter-chips .chip.active");
  const f = filter || (active ? active.dataset.filter : "all");
  const q = document.getElementById("oss-search")?.value || "";
  renderCards("oss-skills", OSS_SKILLS, f, q);
}
function renderDefault(filter) {
  const active = document.querySelector("#default-filter-chips .chip.active");
  const f = filter || (active ? active.dataset.filter : "all");
  const q = document.getElementById("default-search")?.value || "";
  renderCards("default-skills", DEFAULT_SKILLS, f, q);
}

function exportLibrary() {
  const blob = new Blob([JSON.stringify(mySkills, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `skills-library-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
}

function importLibrary(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const data = JSON.parse(e.target.result);
      if (!Array.isArray(data)) throw new Error("invalid");
      mySkills = data;
      localStorage.setItem("mySkills", JSON.stringify(mySkills));
      renderMySkills();
      alert(`${data.length}개 스킬 가져옴`);
    } catch {
      alert("유효하지 않은 JSON");
    }
  };
  reader.readAsText(file);
  input.value = "";
}

function clearLibrary() {
  if (confirm("내 라이브러리 전체를 삭제하시겠습니까?")) {
    mySkills = [];
    localStorage.removeItem("mySkills");
    renderMySkills();
  }
}

function applyTemplate(type) {
  if (type === "workflow") {
    document.getElementById("type").value = "workflow";
    document.getElementById("body").value = `# 워크플로우\n\n## 개요\n자동화 단계를 실행한다.\n\n## 단계\n1. 입력을 확인한다.\n2. 조건을 평가한다.\n3. 액션을 수행한다.\n4. 결과를 반환한다.\n\n## 완료 조건\n- 모든 단계 성공`;
  } else if (type === "review") {
    document.getElementById("type").value = "workflow";
    document.getElementById("body").value = `# 코드 리뷰\n\n## 개요\n변경사항을 검토하고 개선점을 제안한다.\n\n## 단계\n1. diff를 분석한다.\n2. 이슈를 목록화한다.\n3. 수정 제안을 작성한다.\n4. 요약을 반환한다.`;
  }
  generate();
}

// Navigation
document.querySelectorAll(".nav-item").forEach(item => {
  item.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
    item.classList.add("active");
    document.querySelectorAll(".section").forEach(s => s.classList.remove("active"));
    document.getElementById(item.dataset.section).classList.add("active");
  });
});

// Category chips
document.querySelectorAll("#builder .chip").forEach(chip => {
  chip.addEventListener("click", () => chip.classList.toggle("active"));
});

// Filter chips
function setupFilters(groupId, renderFn) {
  document.querySelectorAll(`#${groupId} .chip`).forEach(chip => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(`#${groupId} .chip`).forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
      renderFn(chip.dataset.filter);
    });
  });
}
setupFilters("my-filter-chips", renderMySkills);
setupFilters("oss-filter-chips", renderOSS);
setupFilters("default-filter-chips", renderDefault);

// Live update
["name","description","body","example-out","type"].forEach(id => {
  document.getElementById(id).addEventListener("input", generate);
});
document.querySelectorAll("#p-claude, #p-codex, #p-grok, #include-grok-extras").forEach(el => {
  el.addEventListener("change", generate);
});

generate();
renderMySkills();
renderOSS();
renderDefault();