// AmbitionBridge Application State and Engine
class AmbitionBridgeApp {
  constructor() {
    this.currentView = 'landing';
    this.currentStudentTab = 'verify';
    this.currentRecruiterTab = 'drives';
    this.evidenceWeight = 50; // default starting weight (50% Evidence, 50% Test)
    this.mockStudents = [];
    this.selectedCandidateForDetail = null;
    this.currentScanInterval = null;
    this.activeDetailSkillKey = null;
    this.currentStudent = null;
    this.currentRecruiter = null;
    this.currentCollege = null;
    this.devBypass = true;
    this.pendingEvidenceFiles = [];
    this.filePreviewUrls = {}; // runtime map: skillKey -> [{name, url, size, type}]

    // Core dummy skills library
    this.allAvailableSkills = [
      { key: 'python', name: 'Python (Data Science & Analytics)', domain: 'cse' },
      { key: 'sql', name: 'SQL Database Management', domain: 'cse' },
      { key: 'autocad', name: 'AutoCAD Drafting & Detailing', domain: 'civil' },
      { key: 'staad', name: 'STAAD Pro Structural Design', domain: 'civil' },
      { key: 'machine-learning', name: 'Machine Learning (Scikit-Learn)', domain: 'cse' },
      { key: 'react', name: 'React.js Frontend Framework', domain: 'cse' },
      { key: 'aws', name: 'AWS Cloud Architecture', domain: 'cse' },
      { key: 'java', name: 'Java SpringBoot (Enterprise APIs)', domain: 'cse' },
      { key: 'docker-kubernetes', name: 'Docker & Kubernetes (Containerization)', domain: 'cse' },
      { key: 'node-express', name: 'Node.js & Express (Backend Web Dev)', domain: 'cse' },
      { key: 'cpp', name: 'C++ Programming (OOP & Data Structures)', domain: 'cse' },
      { key: 'typescript', name: 'TypeScript (Typed JavaScript)', domain: 'cse' },
      { key: 'revit', name: 'Revit (BIM Modeling & Coordination)', domain: 'civil' },
      { key: 'gis-arcgis', name: 'QGIS & ArcGIS (Geographic Data Systems)', domain: 'civil' },
      { key: 'primavera', name: 'Primavera P6 (Construction Scheduling)', domain: 'civil' },
      { key: 'etabs', name: 'ETABS (Building Structure Analysis)', domain: 'civil' },
      { key: 'civil3d', name: 'AutoCAD Civil 3D (Land Detailing)', domain: 'civil' }
    ];

    this.init();
  }

  init() {
    // 1. Check or seed mock database in LocalStorage
    this.loadOrCreateDatabase();

    // Restore sessions if present
    const savedId = localStorage.getItem('currentStudentId');
    if (savedId) {
      this.currentStudent = this.mockStudents.find(s => s.id === savedId) || null;
    }
    const savedRecruiterId = localStorage.getItem('currentRecruiterId');
    if (savedRecruiterId) {
      this.currentRecruiter = this.mockRecruiters.find(r => r.id === savedRecruiterId) || null;
    }
    const savedCollegeCode = localStorage.getItem('currentCollegeCode');
    if (savedCollegeCode) {
      this.currentCollege = this.mockColleges.find(c => c.code === savedCollegeCode) || null;
    }



    // 2. Initialize DOM event listeners
    this.bindEvents();

    // 3. Render initial tables & views
    this.renderCandidateTable();
    this.renderStudentScorecard();

    // Render student skills search lists
    this.renderAvailableSkills();
    this.renderMySkills();

    console.log("AmbitionBridge App Initialized!");
  }

  // Seed initial data based on PRD requirements
  loadOrCreateDatabase() {
    const stored = localStorage.getItem('ab_students_db');
    if (stored) {
      this.mockStudents = JSON.parse(stored);
    } else {
      this.mockStudents = [
        {
          id: "2023CSE052",
          name: "Aman Sharma",
          branch: "CSE",
          college: "VNIT Nagpur",
          email: "aman.sharma@vnit.edu",
          cgpa: 8.45,
          skills: {
            "python": {
              verified: true,
              evidenceScore: 8.0,
              testScore: 8.8,
              combinedScore: 8.4,
              repoUrl: "github.com/vnit-student/python-churn-model",
              unlocked: false,
              consent: true,
              scanLogs: [
                "Analyzing repository structure...",
                "Detected 14 historical commits.",
                "Commit velocity check: Consistent daily spacing (No bulk loading).",
                "Authenticity verification: 96% genuine code match.",
                "Complexity check: Meaningful use of Pandas merging & classification models."
              ],
              testLogs: {
                stage1Plan: "Generator streaming outline submitted: Avoid holding large datasets in memory.",
                stage2Selection: "Option A (Streaming generator loop) selected.",
                stage3Justification: "Prevents memory allocation errors by yielding processed lines iteratively."
              }
            },
            "sql": {
              verified: true,
              evidenceScore: 7.5,
              testScore: 8.2,
              combinedScore: 7.9,
              repoUrl: "github.com/vnit-student/ecommerce-schema-design",
              unlocked: false,
              consent: true,
              scanLogs: [
                "Parsing SQL files...",
                "Detected relational schemas with 8 tables.",
                "Authenticity check: 90% unique database design.",
                "Complexity check: Complex indices & outer joins analyzed."
              ],
              testLogs: {
                stage1Plan: "Optimized indexing strategies suggested for nested query joins.",
                stage2Selection: "Option A selected.",
                stage3Justification: "Increases query efficiency from O(N) to O(log N) through custom index mapping."
              }
            }
          }
        },
        {
          id: "2023CSE110",
          name: "Rohan Deshmukh",
          branch: "CSE",
          college: "VNIT Nagpur",
          email: "rohan.d@vnit.edu",
          cgpa: 7.90,
          skills: {
            "python": {
              verified: true,
              evidenceScore: 6.0,
              testScore: 7.0,
              combinedScore: 6.5,
              repoUrl: "github.com/rohan-d/pandas-analysis",
              unlocked: false,
              consent: false, // Student has NOT consented to share details
              scanLogs: [
                "Scanning repository...",
                "Detected 3 commits.",
                "Warning: Commit history shows bulk push (potential copied template).",
                "Complexity check: Simple csv read & plot routines."
              ],
              testLogs: {
                stage1Plan: "Standard linear execution plan.",
                stage2Selection: "Option B chosen (In-memory array buffer).",
                stage3Justification: "Small dataset assumed, did not optimize for memory."
              }
            }
          }
        },
        {
          id: "2023CIV014",
          name: "Priya Patel",
          branch: "Civil",
          college: "VNIT Nagpur",
          email: "priya.patel@vnit.edu",
          cgpa: 8.20,
          skills: {
            "autocad": {
              verified: true,
              evidenceScore: 9.2,
              testScore: 9.0,
              combinedScore: 9.1,
              repoUrl: "autocad-server/priyap/bridge-detailing.dwg",
              unlocked: false,
              consent: true,
              scanLogs: [
                "Analyzing CAD vectors & detailing layers...",
                "Checked layers integrity: Correct nomenclature (Beam-Detail, Reinforcement-Layer).",
                "Design guidelines check: Conforms to IS 456-2000 reinforcement specifications.",
                "Authenticity: Original design signature verified."
              ],
              testLogs: {
                stage1Plan: "Beam load calculations layout established before generating detailing layers.",
                stage2Selection: "Option A selected.",
                stage3Justification: "Ensured deflection check compliance under live shear loads."
              }
            }
          }
        },
        {
          id: "2023CIV088",
          name: "Vikram Rao",
          branch: "Civil",
          college: "VNIT Nagpur",
          email: "vikram.rao@vnit.edu",
          cgpa: 7.50,
          skills: {
            "staad": {
              verified: true,
              evidenceScore: 7.5,
              testScore: 6.9,
              combinedScore: 7.2,
              repoUrl: "drive.google.com/vikram-r/industrial-shed-analysis",
              unlocked: false,
              consent: true,
              scanLogs: [
                "Opening structural analysis logs...",
                "Parsed truss models: 36 load cases analyzed.",
                "Complexity: Standard industrial shed design configuration.",
                "Authenticity: Valid node coordinate grids."
              ],
              testLogs: {
                stage1Plan: "Plan for modeling wind forces on sloping roof sheets.",
                stage2Selection: "Option B selected.",
                stage3Justification: "Medium accuracy estimation sufficient for preliminary frames."
              }
            }
          }
        }
      ];
      this.saveToLocalStorage();
    }

    // Seed recruiters
    const savedRecruiters = localStorage.getItem('mockRecruiters');
    if (savedRecruiters) {
      this.mockRecruiters = JSON.parse(savedRecruiters);
    } else {
      this.mockRecruiters = [
        { id: 'REC-GGL', name: 'Google India', focus: 'CSE', email: 'campus@google.com' },
        { id: 'REC-LNT', name: 'L&T Construction', focus: 'Civil', email: 'hiring@lntech.com' },
        { id: 'REC-MSF', name: 'Microsoft Campus Hiring', focus: 'CSE', email: 'careers@microsoft.com' },
        { id: 'REC-TCE', name: 'Tata Consulting Engineers', focus: 'Civil', email: 'talents@tce.co.in' }
      ];
      localStorage.setItem('mockRecruiters', JSON.stringify(this.mockRecruiters));
    }

    // Seed colleges
    const savedColleges = localStorage.getItem('mockColleges');
    if (savedColleges) {
      this.mockColleges = JSON.parse(savedColleges);
    } else {
      this.mockColleges = [
        { code: 'VNIT-NGP', name: 'VNIT Nagpur', officer: 'Dr. S. K. Singh', email: 'placements@vnit.ac.in', metrics: { rate: '82.4%', avgScore: '7.8 / 10', change: '+5.2% this week' } },
        { code: 'BITS-PIL', name: 'BITS Pilani', officer: 'Prof. R. K. Mittal', email: 'placement@bits-pilani.ac.in', metrics: { rate: '89.2%', avgScore: '8.1 / 10', change: '+3.8% this week' } },
        { code: 'COEP-PUN', name: 'COEP Pune', officer: 'Dr. A. P. Bhat', email: 'placements@coep.org.in', metrics: { rate: '76.5%', avgScore: '7.2 / 10', change: '+4.1% this week' } }
      ];
      localStorage.setItem('mockColleges', JSON.stringify(this.mockColleges));
    }
  }

  saveToLocalStorage() {
    localStorage.setItem('ab_students_db', JSON.stringify(this.mockStudents));
    localStorage.setItem('mockRecruiters', JSON.stringify(this.mockRecruiters || []));
    localStorage.setItem('mockColleges', JSON.stringify(this.mockColleges || []));
  }

  bindEvents() {
    // Synchronize UI widgets with weights
    const slider = document.getElementById('weight-range-slider');
    if (slider) {
      slider.value = this.evidenceWeight;
      document.getElementById('weight-slider-val').innerText = `${100 - this.evidenceWeight} / ${this.evidenceWeight}`;
    }
  }

  // Routing mechanism
  showView(viewName) {
    this.currentView = viewName;

    // Hide all views
    document.querySelectorAll('.portal-view').forEach(view => {
      view.classList.remove('active');
    });

    // Show select view
    const viewEl = document.getElementById(`${viewName}-view`);
    if (viewEl) {
      viewEl.classList.add('active');
    }

    // Update navbar active state
    document.querySelectorAll('.nav-link').forEach(link => {
      link.classList.remove('active');
    });

    // Update Dev switcher buttons active state
    document.querySelectorAll('.role-btn').forEach(btn => {
      btn.classList.remove('active');
    });

    const roleBtn = document.getElementById(`role-btn-${viewName}`);
    if (roleBtn) {
      roleBtn.classList.add('active');
    }

    // Re-render corresponding views
    if (viewName === 'student') {
      this.initStudentPortal();
    } else if (viewName === 'recruiter') {
      this.initRecruiterPortal();
    } else if (viewName === 'college') {
      this.initCollegePortal();
    }

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Student portal tabs
  showStudentTab(tabName) {
    this.currentStudentTab = tabName;

    // Hide shared detail sub-pages
    document.getElementById('student-skill-detail-container').style.display = 'none';
    document.getElementById('student-test-wizard-container').style.display = 'none';

    // Toggle active tab content
    document.querySelectorAll('.student-tab').forEach(tab => {
      tab.classList.remove('active');
    });
    document.getElementById(`student-tab-${tabName}`).classList.add('active');

    // Toggle sidebar menu selection
    const sidebarItems = document.querySelectorAll('#student-view .sidebar-menu li');
    sidebarItems.forEach(item => item.classList.remove('active'));

    if (tabName === 'verify') {
      sidebarItems[0].classList.add('active');
      document.getElementById('student-skills-list-container').style.display = 'block';
      this.renderAvailableSkills();
    }
    if (tabName === 'scorecard') {
      sidebarItems[1].classList.add('active');
      this.renderMySkills();
      this.renderStudentScorecard();
    }
    if (tabName === 'profile') {
      sidebarItems[2].classList.add('active');
      this.backToProfileMain();
    }
  }

  // Recruiter portal tabs
  showRecruiterTab(tabName) {
    this.currentRecruiterTab = tabName;

    document.querySelectorAll('.recruiter-tab').forEach(tab => {
      tab.classList.remove('active');
    });
    document.getElementById(`recruiter-tab-${tabName}`).classList.add('active');

    const sidebarItems = document.querySelectorAll('#recruiter-view .sidebar-menu li');
    sidebarItems.forEach(item => item.classList.remove('active'));

    if (tabName === 'drives') sidebarItems[0].classList.add('active');
    if (tabName === 'db') sidebarItems[1].classList.add('active');
  }

  // Change active branch on Student profile and save
  onStudentBranchChange() {
    this.renderAvailableSkills();
    this.renderMySkills();
  }

  // Load profile values into inputs and summary cards
  loadStudentProfile() {
    const student = this.currentStudent || this.mockStudents[0]; // demo logs in as Aman Sharma first
    document.getElementById('profile-name').value = student.name;
    document.getElementById('profile-id').value = student.id;
    document.getElementById('profile-college').value = student.college;
    document.getElementById('profile-branch').value = student.branch;
    document.getElementById('profile-cgpa').value = student.cgpa;
    document.getElementById('profile-email').value = student.email;

    // Sync profile summary card outer layer
    const initialEl = document.getElementById('profile-card-initial');
    const nameCardEl = document.getElementById('profile-card-name');
    const collegeEl = document.getElementById('profile-card-college-details');
    const enrollEl = document.getElementById('profile-card-enroll-id');
    const cgpaEl = document.getElementById('profile-card-cgpa');

    if (initialEl) initialEl.innerText = student.name.charAt(0);
    if (nameCardEl) nameCardEl.innerText = student.name;
    if (collegeEl) collegeEl.innerText = `${student.college} • ${student.branch}`;
    if (enrollEl) enrollEl.innerText = student.id;
    if (cgpaEl) cgpaEl.innerText = student.cgpa.toFixed(2);

    // Sync sidebar name and details dynamically
    const sidebarInitial = document.getElementById('student-avatar-initial');
    const sidebarName = document.getElementById('sidebar-student-name');
    const sidebarCollege = document.getElementById('sidebar-student-college');
    if (sidebarInitial) sidebarInitial.innerText = student.name.charAt(0);
    if (sidebarName) sidebarName.innerText = student.name;
    if (sidebarCollege) sidebarCollege.innerText = `${student.college} • ${student.branch}`;

    const verifiedCount = Object.keys(student.skills).filter(k => student.skills[k].verified && student.skills[k].testLogs).length;
    const verifiedCountEl = document.getElementById('profile-card-verified-count');
    if (verifiedCountEl) verifiedCountEl.innerText = verifiedCount;

    // Sync sharing consent toggle on load
    const toggle = document.getElementById('student-consent-toggle');
    const label = document.getElementById('consent-status-label');
    if (toggle && label) {
      const consent = student.skills.python ? student.skills.python.consent : true;
      toggle.checked = consent;
      label.innerText = consent ? "ON" : "OFF";
      label.className = consent ? "badge badge-green" : "badge badge-muted";
    }

    this.onStudentBranchChange();
  }

  toggleStudentConsent() {
    const student = this.currentStudent || this.mockStudents[0];
    const toggle = document.getElementById('student-consent-toggle');
    const label = document.getElementById('consent-status-label');
    if (toggle && label) {
      const consent = toggle.checked;
      label.innerText = consent ? "ON" : "OFF";
      label.className = consent ? "badge badge-green" : "badge badge-muted";
      
      // Update all skills consent
      Object.keys(student.skills).forEach(key => {
        student.skills[key].consent = consent;
      });
      this.saveToLocalStorage();
    }
  }

  saveStudentProfile() {
    const name = document.getElementById('profile-name').value;
    const id = document.getElementById('profile-id').value;
    const branch = document.getElementById('profile-branch').value;
    const cgpa = parseFloat(document.getElementById('profile-cgpa').value);
    const email = document.getElementById('profile-email').value;

    // Save to active mock student state
    const student = this.currentStudent || this.mockStudents[0];
    student.name = name;
    student.id = id;
    student.branch = branch;
    student.cgpa = cgpa;
    student.email = email;

    this.saveToLocalStorage();

    // Sync sidebar and templates
    document.getElementById('sidebar-student-name').innerText = name;
    document.getElementById('sidebar-student-college').innerText = `VNIT Nagpur • ${branch}`;
    document.getElementById('student-avatar-initial').innerText = name.charAt(0);

    // Sync profile summary card outer layer
    const initialEl = document.getElementById('profile-card-initial');
    const nameCardEl = document.getElementById('profile-card-name');
    const collegeEl = document.getElementById('profile-card-college-details');
    const enrollEl = document.getElementById('profile-card-enroll-id');
    const cgpaEl = document.getElementById('profile-card-cgpa');

    if (initialEl) initialEl.innerText = name.charAt(0);
    if (nameCardEl) nameCardEl.innerText = name;
    if (collegeEl) collegeEl.innerText = `VNIT Nagpur • ${branch}`;
    if (enrollEl) enrollEl.innerText = id;
    if (cgpaEl) cgpaEl.innerText = cgpa.toFixed(2);

    // Recount verified skills
    const verifiedCount = Object.keys(student.skills).filter(k => student.skills[k].verified && student.skills[k].testLogs).length;
    const verifiedCountEl = document.getElementById('profile-card-verified-count');
    if (verifiedCountEl) verifiedCountEl.innerText = verifiedCount;

    // Render tables and scorecard list to reflect updates
    this.renderStudentScorecard();
    this.renderCandidateTable();

    alert("Profile saved successfully!");
    this.backToProfileMain();
  }

  // Interactive Live Demo Scanner (Landing Page)
  runDemoScanner() {
    const input = document.getElementById('demo-repo-input').value;
    const consoleEl = document.getElementById('demo-scanner-output');
    const lineEl = document.getElementById('demo-scanner-line');

    if (!input) {
      alert("Please enter a mock repository URL first.");
      return;
    }

    lineEl.style.display = 'block';
    consoleEl.innerHTML = '';
    consoleEl.appendChild(lineEl);

    const logs = [
      `> Connecting to source: ${input}...`,
      "> Connection success. Reading commit histories...",
      "> Analysis: 14 commits found in tree.",
      "> Author verification: matching user key...",
      "> Integrity: Commit timestamps suggest consistent work (Authentic claim).",
      "> Complexity Check: Analyzing python package utilization...",
      "> Detected: pandas (data wrangling), sklearn (model fitting).",
      "> Plausibility score calculation finalized.",
      "> Scan complete! Verified Evidence Score: 8.2 / 10"
    ];

    let index = 0;
    const interval = setInterval(() => {
      if (index < logs.length) {
        const p = document.createElement('p');
        p.innerText = logs[index];
        if (index === logs.length - 1) {
          p.style.color = '#10b981';
          p.style.fontWeight = 'bold';
          lineEl.style.display = 'none';
        }
        consoleEl.appendChild(p);
        consoleEl.scrollTop = consoleEl.scrollHeight;
        index++;
      } else {
        clearInterval(interval);
      }
    }, 450);
  }

  // Dynamic autocomplete rendering for Search
  renderAvailableSkills() {
    const input = document.getElementById('skill-search-input');
    const query = input ? input.value.toLowerCase() : '';
    const container = document.getElementById('available-skills-pills');
    if (!container) return;

    container.innerHTML = '';
    const student = this.currentStudent || this.mockStudents[0];

    const filtered = this.allAvailableSkills.filter(skill => {
      // Filter by search query AND exclude skills already registered by the student
      const matchesQuery = skill.name.toLowerCase().includes(query) || skill.key.toLowerCase().includes(query);
      const isAlreadyAdded = student.skills && student.skills[skill.key];
      return matchesQuery && !isAlreadyAdded;
    });

    filtered.forEach(skill => {
      const btn = document.createElement('button');
      btn.className = 'skill-pill-btn';
      btn.innerText = `+ ${skill.name}`;
      btn.onclick = () => this.proposeRegisterSkill(skill.key);
      container.appendChild(btn);
    });

    if (filtered.length === 0) {
      container.innerHTML = '<span style="color: var(--text-muted); font-size: 13px;">No matching unregistered skills found.</span>';
    }
  }

  filterSearchSkills() {
    this.renderAvailableSkills();
  }

  addSkillToStudent(skillKey) {
    const student = this.currentStudent || this.mockStudents[0];
    const skillObj = this.allAvailableSkills.find(s => s.key === skillKey);
    if (!skillObj) return;

    // Add skill structure
    if (!student.skills) student.skills = {};

    student.skills[skillKey] = {
      verified: false,
      evidenceScore: 0,
      testScore: 0,
      combinedScore: 0,
      repoUrl: "",
      unlocked: false,
      consent: true,
      scanLogs: [],
      testLogs: null,
      evidenceStatus: 'PENDING',
      test2Paid: false
    };

    this.saveToLocalStorage();

    // Redirect to Scorecard tab so they see it in their registered list
    this.currentStudentTab = 'scorecard';
    this.showStudentTab('scorecard');

    // Open verification detail view
    this.openSkillDetailPage(skillKey);
  }

  renderMySkills() {
    const listEl = document.getElementById('my-skills-list');
    const countEl = document.getElementById('my-skills-count');
    if (!listEl) return;

    listEl.innerHTML = '';
    const student = this.currentStudent || this.mockStudents[0];

    const skillKeys = Object.keys(student.skills || {});
    if (countEl) {
      countEl.innerText = `${skillKeys.length} Registered`;
    }

    skillKeys.forEach(skillKey => {
      const skill = student.skills[skillKey];
      const card = document.createElement('div');
      card.className = 'my-skill-item-card';
      card.onclick = () => this.openSkillDetailPage(skillKey);

      const skillObj = this.allAvailableSkills.find(s => s.key === skillKey) || { name: skillKey.toUpperCase() };

      const isSkipped = skill.repoUrl === 'SKIPPED' || skill.evidenceStatus === 'SKIPPED';
      const t1Val = isSkipped ? 'Skipped' : (skill.repoUrl ? `${skill.evidenceScore.toFixed(1)} / 10` : 'Not Taken');
      const t2Val = skill.testLogs ? `${skill.testScore.toFixed(1)} / 10` : 'Not Taken';

      const t1Class = isSkipped ? 'muted' : (skill.repoUrl ? 'blue' : 'muted');
      const t2Class = skill.testLogs ? 'green' : 'muted';

      card.innerHTML = `
        <div class="my-skill-card-header" style="display: flex; justify-content: space-between; align-items: center;">
          <div style="display: flex; flex-direction: column; gap: 4px;">
            <div class="my-skill-card-title">${skillObj.name}</div>
            ${isSkipped ? '<div style="margin-top: 2px;"><span class="badge" style="background: rgba(239, 68, 68, 0.1); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.2); font-size: 9px; padding: 1px 6px;">Evidence Skipped</span></div>' : ''}
          </div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span class="badge ${skill.verified && skill.testLogs ? 'badge-green' : 'badge-amber'}">
              ${skill.verified && skill.testLogs ? 'Verified' : 'Pending'}
            </span>
            <button class="btn-trash" onclick="event.stopPropagation(); app.removeSkillFromStudent('${skillKey}')" title="Remove Skill" style="background: none; border: none; color: var(--accent-rose); cursor: pointer; padding: 4px; display: flex; align-items: center; justify-content: center; transition: transform 0.2s;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
            </button>
          </div>
        </div>
        
        <div class="my-skill-scores-row">
          <div class="my-skill-score-box">
            <div class="my-skill-score-title">Test 1 (Evidence)</div>
            <div class="my-skill-score-value ${t1Class}">${t1Val}</div>
          </div>
          <div class="my-skill-score-box">
            <div class="my-skill-score-title">Test 2 (Process)</div>
            <div class="my-skill-score-value ${t2Class}">${t2Val}</div>
          </div>
        </div>
      `;
      listEl.appendChild(card);
    });

    if (skillKeys.length === 0) {
      listEl.innerHTML = '<div class="card" style="grid-column: span 2; text-align: center; padding: 32px;"><p style="color: var(--text-secondary);">No skills added yet. Search above to add and verify your skills!</p></div>';
    }
  }

  // Opens a detail page replacing the listing view
  openSkillDetailPage(skillKey) {
    this.activeDetailSkillKey = skillKey;
    const student = this.currentStudent || this.mockStudents[0];
    const skill = student.skills[skillKey];
    const skillObj = this.allAvailableSkills.find(s => s.key === skillKey) || { name: skillKey.toUpperCase() };

    // Hide all tab views completely
    document.querySelectorAll('.student-tab').forEach(tab => {
      tab.classList.remove('active');
    });

    // Toggle detail containers
    document.getElementById('student-skills-list-container').style.display = 'none';
    document.getElementById('student-test-wizard-container').style.display = 'none';
    document.getElementById('student-skill-detail-container').style.display = 'block';

    // Dynamically update the back button text based on source tab
    const backBtn = document.getElementById('student-skill-detail-container').querySelector('.detail-back-btn');
    if (backBtn) {
      backBtn.innerText = this.currentStudentTab === 'scorecard' ? '← Back to Transcript' : '← Back to Search';
    }

    // Populating title
    document.getElementById('detail-skill-header-title').innerText = `${skillObj.name} Details`;

    // RENDER TEST 1 (Evidence Scan)
    const t1ValEl = document.getElementById('t1-score-val');
    const t1ChartEl = document.getElementById('t1-score-chart');
    const t1LinksEl = document.getElementById('t1-uploaded-links');
    const t1Workarea = document.getElementById('t1-scan-workarea');

    const isSkipped = skill.repoUrl === 'SKIPPED' || skill.evidenceStatus === 'SKIPPED';
    const t1Score = (skill.repoUrl && !isSkipped) ? skill.evidenceScore : 0;
    
    t1ValEl.innerText = isSkipped ? 'Skipped' : (skill.repoUrl ? `${t1Score.toFixed(1)}/10` : 'N/A');
    t1ChartEl.style.setProperty('--chart-deg', `${t1Score * 36}deg`);

    if (isSkipped) {
      t1LinksEl.innerHTML = `
        <div class="uploaded-link-item">
          <span style="color: #ef4444; font-size: 13px; font-weight: 700;">[Evidence Skipped]</span>
          <span class="badge badge-muted" style="background: rgba(239, 68, 68, 0.1); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.2);">Skipped</span>
        </div>
      `;

      t1Workarea.innerHTML = `
        <div class="scanner-container" style="height: 110px; border-left: 2px solid #ef4444; padding-left: 12px; display: flex; flex-direction: column; justify-content: center;">
          <p style="color: #ef4444; font-weight: 700; margin-bottom: 4px;">> Stage 1 Evidence verification skipped by student.</p>
          <p style="color: var(--text-secondary); margin-bottom: 4px;">> Test 1 Score set to 0.0/10.</p>
          <p style="color: var(--text-muted);">> Proceeding directly to proctored Stage 2 test.</p>
        </div>
      `;
    } else if (skill.repoUrl) {
      // Show the URL/file evidence link
      // Show URL link if it's a real URL (not just file names)
      const repoUrlDisplay = skill.repoUrl.includes('file(s)') ? skill.repoUrl : skill.repoUrl;
      let linksHtml = `
        <div class="uploaded-link-item">
          <a href="#" class="uploaded-link-text">${repoUrlDisplay}</a>
          <span class="badge badge-green">Scanned</span>
        </div>
      `;

      // Show uploaded file names with clickable preview links
      const storedUrls = this.filePreviewUrls[skillKey] || [];
      if (skill.uploadedFiles && skill.uploadedFiles.length > 0) {
        linksHtml += skill.uploadedFiles.map((fname, fIdx) => {
          const ext = fname.split('.').pop().toUpperCase();
          const previewEntry = storedUrls.find(u => u.name === fname);
          const previewUrl = previewEntry ? previewEntry.url : '#';
          const clickAction = previewEntry ? `onclick="window.open('${previewUrl}', '_blank')"` : '';
          return `
            <div class="uploaded-link-item" style="margin-top: 6px; cursor: ${previewEntry ? 'pointer' : 'default'};" ${clickAction}>
              <div style="display: flex; align-items: center; gap: 6px;">
                <span style="display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 22px; border-radius: 4px; background: var(--bg-tertiary); font-size: 9px; font-weight: 700; color: var(--accent-cyan); border: 1px solid var(--border-color);">${ext}</span>
                <span class="uploaded-link-text" style="font-size: 12px; color: var(--accent-cyan); text-decoration: underline;">${fname}</span>
              </div>
              <div style="display: flex; align-items: center; gap: 6px;">
                ${previewEntry ? '<span class="badge badge-blue" style="font-size: 9px; padding: 1px 6px;">Click to View</span>' : ''}
                <span class="badge badge-green" style="font-size: 10px;">Uploaded</span>
              </div>
            </div>
          `;
        }).join('');
      }

      t1LinksEl.innerHTML = linksHtml;

      // Show scan logs console
      t1Workarea.innerHTML = `
        <div class="scanner-container" style="height: 140px;">
          <div class="scanner-line" style="display:none;"></div>
          ${skill.scanLogs.map(log => `<p>> ${log}</p>`).join('')}
        </div>
      `;
    } else {
      const isCse = skillObj ? skillObj.domain === 'cse' : true;
      t1LinksEl.innerHTML = '<p style="color: var(--text-muted); font-size: 13px; font-style: italic;">No evidence links submitted yet.</p>';

      // Show upload form with drag-and-drop zone and skip options
      t1Workarea.innerHTML = `
        <div class="card" style="padding: 16px; background: rgba(255,255,255,0.02); border: 1px dashed var(--border-color);">
          <div class="form-group">
            <label class="form-label" style="font-size: 12px;" id="detail-evidence-label-text">
              ${isCse ? 'GitHub Project Repository URL' : 'CAD Drawing File Link (Google Drive / cloud)'}
            </label>
            <input type="text" class="form-control" id="detail-student-evidence-input" placeholder="${isCse ? 'e.g. github.com/username/project-link' : 'e.g. drive.google.com/username/drawing-file'}">
          </div>

          <div id="evidence-dropzone" style="border: 2px dashed rgba(255, 255, 255, 0.1); border-radius: 8px; padding: 20px; text-align: center; margin-top: 12px; margin-bottom: 12px; background: rgba(0, 0, 0, 0.2); cursor: pointer; transition: all 0.3s ease;">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-bottom: 8px;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            <div style="font-size: 12px; color: var(--text-secondary);">Drag and drop project PDF, CAD file, or repository zip here</div>
            <div style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">or <span id="browse-files-trigger" style="color: var(--accent-cyan); text-decoration: underline; cursor: pointer;">browse files</span></div>
            <input type="file" id="evidence-file-upload" multiple accept=".pdf,.zip,.dwg,.rvt,.py,.js,.c,.cpp,.java,.txt,.doc,.docx,.xlsx,.pptx,.jpg,.png,.jpeg" style="display: none;">
          </div>

          <div id="uploaded-files-list" style="display: none; margin-bottom: 12px;"></div>

          <div style="display: flex; gap: 10px; margin-top: 12px;">
            <button class="btn btn-primary" style="flex: 1; font-size: 13px; padding: 8px 16px;" onclick="app.startDetailEvidenceScan('${skillKey}')">Run AI Evidence Scan</button>
            <button class="btn btn-outline" style="flex: 1; font-size: 13px; padding: 8px 16px; border-color: var(--accent-rose); color: var(--accent-rose);" onclick="app.skipEvidenceVerification('${skillKey}')">Skip Stage 1 (Proceed to Test 2)</button>
          </div>
        </div>
      `;

      // Wire up drag-and-drop and browse files after DOM render
      this.bindEvidenceUploadEvents(skillKey);
    }

    // RENDER TEST 2 (Process Test)
    const t2ValEl = document.getElementById('t2-score-val');
    const t2ChartEl = document.getElementById('t2-score-chart');
    const t2DateEl = document.getElementById('t2-date-val');
    const t2ContentArea = document.getElementById('t2-content-area');

    const t2Score = skill.testLogs ? skill.testScore : 0;
    t2ValEl.innerText = skill.testLogs ? `${t2Score.toFixed(1)}/10` : 'N/A';
    t2ChartEl.style.setProperty('--chart-deg', `${t2Score * 36}deg`);
    t2DateEl.innerText = skill.testLogs ? 'July 2026' : 'Not Taken';

    if (skill.testLogs) {
      // Test 2 complete: display thinking trace
      t2ContentArea.innerHTML = `
        <div class="thinking-trace-card">
          <div class="thinking-trace-header" onclick="app.toggleThinkingTraceCollapse()">
            <span class="thinking-trace-title">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
              Thinking Trace & Reasoning Log
            </span>
            <span id="trace-toggle-arrow" style="font-size: 12px; color: var(--text-secondary);">Collapse ▲</span>
          </div>
          
          <div class="thinking-trace-content" id="thinking-trace-body">
            <div class="thinking-trace-block">
              <div class="thinking-trace-label">Stage 1: Architect Plan</div>
              <p>"${skill.testLogs.stage1Plan}"</p>
            </div>
            
            <div class="thinking-trace-block">
              <div class="thinking-trace-label">Stage 2: Implementation Checkpoint</div>
              <p>Selected: <strong>${skill.testLogs.stage2Selection}</strong></p>
            </div>
            
            <div class="thinking-trace-block" style="margin-bottom: 0;">
              <div class="thinking-trace-label">Stage 3: Reasoning Justification</div>
              <p>"${skill.testLogs.stage3Justification}"</p>
            </div>
          </div>
        </div>
      `;
    } else {
      // Test 2 not taken
      if (!skill.repoUrl) {
        // Must complete Test 1 first
        t2ContentArea.innerHTML = `
          <div class="card" style="padding: 16px; background: rgba(255,255,255,0.02); text-align: center; border: 1px dashed var(--border-color);">
            <p style="color: var(--text-secondary); font-size: 13px;">Please upload project evidence or skip Stage 1 to unlock Test 2.</p>
          </div>
        `;
      } else if (!skill.test2Paid) {
        // Render Payment Gate
        t2ContentArea.innerHTML = `
          <div class="card" style="padding: 20px; background: rgba(59, 130, 246, 0.03); border: 1px solid var(--accent-blue); text-align: left;">
            <h4 style="font-size: 15px; font-weight: 700; margin-bottom: 8px; color: var(--accent-cyan);">Calibrated Assessment Payment Gate</h4>
            <p style="color: var(--text-secondary); font-size: 12.5px; line-height: 1.4; margin-bottom: 16px;">
              Test 2 is a proctored calibrated assessment evaluated by our platform. A certification registry fee of <strong>₹499 ($6 USD)</strong> is required to apply.
            </p>
            <div class="card" style="padding: 16px; background: rgba(0,0,0,0.2); border: 1px solid var(--border-color); margin-bottom: 16px;">
              <div class="form-group" style="margin-bottom: 12px;">
                <label class="form-label" style="font-size: 11px;">Cardholder Name</label>
                <input type="text" class="form-control" id="pay-card-name" placeholder="e.g. Aman Sharma" value="${student.name}" style="height: 32px; font-size: 12px; background: var(--bg-secondary);">
              </div>
              <div class="form-group" style="margin-bottom: 0;">
                <label class="form-label" style="font-weight: 600; font-size: 11px;">Card Details</label>
                <div style="display: flex; gap: 8px;">
                  <input type="text" class="form-control" id="pay-card-num" placeholder="4111 2222 3333 4444" style="height: 32px; font-size: 12px; flex: 2; background: var(--bg-secondary);">
                  <input type="text" class="form-control" id="pay-card-expiry" placeholder="MM/YY" style="height: 32px; font-size: 12px; flex: 1; text-align: center; background: var(--bg-secondary);">
                  <input type="text" class="form-control" id="pay-card-cvv" placeholder="CVV" style="height: 32px; font-size: 12px; flex: 1; text-align: center; background: var(--bg-secondary);">
                </div>
              </div>
            </div>
            <button class="btn btn-primary" style="background: var(--blue-gradient); font-size: 13px; padding: 8px 16px; width: 100%;" onclick="app.payStage2Fee('${skillKey}')">Pay ₹499 & Unlock Test 2</button>
          </div>
        `;
      } else {
        // Can take Test 2
        t2ContentArea.innerHTML = `
          <div class="card" style="padding: 16px; background: rgba(16, 185, 129, 0.03); text-align: center; border: 1px dashed var(--accent-green);">
            <div class="badge badge-green" style="margin-bottom: 8px; font-size: 11px; padding: 4px 10px;">Payment Successful (Receipt TXN-${Math.floor(Math.random()*900000+100000)})</div>
            <p style="color: var(--text-secondary); font-size: 13px; margin-bottom: 12px;">Evidence scan verified. Take your process-based calibrated test to complete the verification pipeline.</p>
            <button class="btn btn-primary" style="background: var(--green-gradient); font-size: 13px; padding: 8px 16px;" onclick="app.startProcessTestFromDetail()">Take Test 2 (Process-Based Test)</button>
          </div>
        `;
      }
    }
  }

  backToSkillsList() {
    const input = document.getElementById('skill-search-input');
    if (input) input.value = '';

    document.getElementById('student-skill-detail-container').style.display = 'none';
    document.getElementById('student-test-wizard-container').style.display = 'none';

    // Restore the parent student tab view structure
    this.showStudentTab(this.currentStudentTab);
  }

  toggleThinkingTraceCollapse() {
    const el = document.getElementById('thinking-trace-body');
    const arrow = document.getElementById('trace-toggle-arrow');
    if (!el) return;

    if (el.style.display === 'none') {
      el.style.display = 'block';
      arrow.innerText = 'Collapse ▲';
    } else {
      el.style.display = 'none';
      arrow.innerText = 'Expand ▼';
    }
  }

  // Bind drag-and-drop and browse file events for evidence upload
  bindEvidenceUploadEvents(skillKey) {
    const dropzone = document.getElementById('evidence-dropzone');
    const fileInput = document.getElementById('evidence-file-upload');
    const browseBtn = document.getElementById('browse-files-trigger');
    if (!dropzone || !fileInput) return;

    // Reset pending files for this fresh upload session
    this.pendingEvidenceFiles = [];

    // Browse files click
    if (browseBtn) {
      browseBtn.onclick = (e) => {
        e.stopPropagation();
        fileInput.click();
      };
    }
    dropzone.onclick = () => fileInput.click();

    // File input change
    fileInput.onchange = (e) => {
      this.handleEvidenceFiles(e.target.files, skillKey);
    };

    // Drag events
    dropzone.ondragover = (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.style.borderColor = 'var(--accent-cyan)';
      dropzone.style.background = 'rgba(6, 182, 212, 0.08)';
      dropzone.style.transform = 'scale(1.01)';
    };

    dropzone.ondragleave = (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.style.borderColor = 'rgba(255, 255, 255, 0.1)';
      dropzone.style.background = 'rgba(0, 0, 0, 0.2)';
      dropzone.style.transform = 'scale(1)';
    };

    dropzone.ondrop = (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.style.borderColor = 'rgba(255, 255, 255, 0.1)';
      dropzone.style.background = 'rgba(0, 0, 0, 0.2)';
      dropzone.style.transform = 'scale(1)';
      if (e.dataTransfer.files.length > 0) {
        this.handleEvidenceFiles(e.dataTransfer.files, skillKey);
      }
    };
  }

  handleEvidenceFiles(fileList, skillKey) {
    if (!fileList || fileList.length === 0) return;

    // Accumulate files and create preview blob URLs
    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      const blobUrl = URL.createObjectURL(file);
      this.pendingEvidenceFiles.push({
        file: file,
        name: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream',
        previewUrl: blobUrl
      });
    }

    this.renderUploadedFilesList(skillKey);
  }

  renderUploadedFilesList(skillKey) {
    const listEl = document.getElementById('uploaded-files-list');
    const dropzone = document.getElementById('evidence-dropzone');
    if (!listEl) return;

    if (this.pendingEvidenceFiles.length === 0) {
      listEl.style.display = 'none';
      return;
    }

    listEl.style.display = 'block';
    listEl.innerHTML = `
      <div style="font-size: 11px; text-transform: uppercase; color: var(--accent-cyan); font-weight: 700; margin-bottom: 8px;">
        Uploaded Files (${this.pendingEvidenceFiles.length})
      </div>
    `;

    this.pendingEvidenceFiles.forEach((entry, idx) => {
      const sizeKB = (entry.size / 1024).toFixed(1);
      const sizeMB = (entry.size / (1024 * 1024)).toFixed(2);
      const sizeStr = entry.size > 1024 * 1024 ? `${sizeMB} MB` : `${sizeKB} KB`;
      const ext = entry.name.split('.').pop().toUpperCase();

      const row = document.createElement('div');
      row.style.cssText = 'display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; background: rgba(0,0,0,0.25); border: 1px solid var(--border-color); border-radius: 6px; margin-bottom: 6px; transition: background 0.2s;';

      row.innerHTML = `
        <div style="display: flex; align-items: center; gap: 8px; flex: 1; cursor: pointer;" onclick="app.previewEvidenceFile(${idx})">
          <div style="width: 32px; height: 32px; border-radius: 6px; background: var(--bg-tertiary); display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 700; color: var(--accent-cyan); border: 1px solid var(--border-color);">${ext}</div>
          <div>
            <div style="font-size: 12px; color: var(--accent-cyan); font-weight: 600; text-decoration: underline;">${entry.name}</div>
            <div style="font-size: 10px; color: var(--text-muted);">${sizeStr} • ${entry.type} — <span style="color: var(--accent-blue);">click to preview</span></div>
          </div>
        </div>
        <button onclick="event.stopPropagation(); app.removeEvidenceFile(${idx}, '${skillKey}')" style="background: none; border: none; color: var(--accent-rose); cursor: pointer; padding: 4px; display: flex; align-items: center;" title="Remove file">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18"/><path d="M6 6l12 12"/></svg>
        </button>
      `;

      row.onmouseenter = () => { row.style.background = 'rgba(6, 182, 212, 0.06)'; };
      row.onmouseleave = () => { row.style.background = 'rgba(0,0,0,0.25)'; };

      listEl.appendChild(row);
    });

    // Update the dropzone to show count but keep it functional
    if (dropzone) {
      dropzone.style.padding = '10px';
      const svgEl = dropzone.querySelector('svg');
      if (svgEl) svgEl.style.display = 'none';
      const firstDiv = dropzone.querySelector('div');
      if (firstDiv) firstDiv.innerHTML = `<span style="color: var(--accent-green); font-weight: 600;">${this.pendingEvidenceFiles.length} file(s) loaded.</span> Drop more or click to add.`;
    }
  }

  previewEvidenceFile(idx) {
    const entry = this.pendingEvidenceFiles[idx];
    if (!entry || !entry.previewUrl) return;
    window.open(entry.previewUrl, '_blank');
  }

  removeEvidenceFile(idx, skillKey) {
    const removed = this.pendingEvidenceFiles.splice(idx, 1);
    // Revoke the blob URL to free memory
    if (removed[0] && removed[0].previewUrl) {
      URL.revokeObjectURL(removed[0].previewUrl);
    }
    this.renderUploadedFilesList(skillKey);

    // Restore dropzone if no files left
    if (this.pendingEvidenceFiles.length === 0) {
      const dropzone = document.getElementById('evidence-dropzone');
      if (dropzone) {
        dropzone.style.padding = '20px';
        const svgEl = dropzone.querySelector('svg');
        if (svgEl) svgEl.style.display = '';
        const firstDiv = dropzone.querySelector('div');
        if (firstDiv) firstDiv.innerText = 'Drag and drop project PDF, CAD file, or repository zip here';
        const secondDiv = dropzone.querySelectorAll('div')[1];
        if (secondDiv) secondDiv.innerHTML = 'or <span id="browse-files-trigger" style="color: var(--accent-cyan); text-decoration: underline; cursor: pointer;">browse files</span>';
      }
    }
  }

  // Student Evidence Scan inside detail view
  startDetailEvidenceScan(skillKey) {
    const urlInput = document.getElementById('detail-student-evidence-input');
    const input = urlInput ? urlInput.value.trim() : '';
    const hasFiles = this.pendingEvidenceFiles && this.pendingEvidenceFiles.length > 0;
    const workarea = document.getElementById('t1-scan-workarea');

    if (!input && !hasFiles) {
      alert("Please provide a repository URL or upload evidence files first.");
      return;
    }

    // Build evidence descriptor string
    let evidenceLabel = '';
    const fileNames = hasFiles ? this.pendingEvidenceFiles.map(f => f.name) : [];
    if (input && hasFiles) {
      evidenceLabel = `${input} + ${fileNames.length} file(s)`;
    } else if (input) {
      evidenceLabel = input;
    } else {
      evidenceLabel = fileNames.join(', ');
    }

    // Replace workarea with scanner console
    workarea.innerHTML = `
      <div class="scanner-container" id="detail-scan-console" style="height: 180px; margin-top: 8px;">
        <div class="scanner-line"></div>
        <p>> Initiating parser linkage for skill [${skillKey.toUpperCase()}]...</p>
      </div>
    `;

    const scanConsole = document.getElementById('detail-scan-console');

    if (this.currentScanInterval) clearInterval(this.currentScanInterval);

    // Build dynamic scan logs based on what was submitted
    const logs = [];
    if (input) {
      logs.push(`> Connecting to: ${input}`);
    }
    if (hasFiles) {
      fileNames.forEach(fname => {
        const ext = fname.split('.').pop().toLowerCase();
        if (['pdf'].includes(ext)) {
          logs.push(`> Parsing PDF document: ${fname} — extracting text layers and metadata...`);
        } else if (['zip'].includes(ext)) {
          logs.push(`> Decompressing archive: ${fname} — scanning directory structure...`);
        } else if (['dwg', 'rvt'].includes(ext)) {
          logs.push(`> Loading CAD file: ${fname} — reading layer definitions and block references...`);
        } else if (['py', 'js', 'c', 'cpp', 'java'].includes(ext)) {
          logs.push(`> Parsing source code: ${fname} — building abstract syntax tree (AST)...`);
        } else if (['jpg', 'png', 'jpeg'].includes(ext)) {
          logs.push(`> Processing image evidence: ${fname} — running OCR text extraction...`);
        } else {
          logs.push(`> Reading document: ${fname} — extracting content for analysis...`);
        }
      });
      logs.push(`> ${fileNames.length} file(s) ingested successfully.`);
    }
    if (input) {
      logs.push(`> Parsing source trees and project configuration logs...`);
    }
    logs.push(`> Checking plagiarism database index keys...`);
    logs.push(`> 100% Unique code structure verified.`);
    logs.push(`> Complexity profiling: Calculating authenticity and depth metrics...`);

    // Generate a slightly varied score based on number of evidence items
    const baseScore = 7.5;
    const bonus = Math.min((hasFiles ? fileNames.length * 0.3 : 0) + (input ? 0.5 : 0), 2.0);
    const finalScore = parseFloat((baseScore + bonus).toFixed(1));

    logs.push(`> Complete. Raw Evidence Score generated: ${finalScore} / 10`);

    let logIdx = 0;
    this.currentScanInterval = setInterval(() => {
      if (logIdx < logs.length) {
        const p = document.createElement('p');
        p.innerText = logs[logIdx];
        if (logIdx === logs.length - 1) {
          p.style.color = 'var(--accent-green)';
          p.style.fontWeight = 'bold';

          // Complete scan in database
          const student = this.currentStudent || this.mockStudents[0];
          student.skills[skillKey].repoUrl = evidenceLabel;
          student.skills[skillKey].evidenceScore = finalScore;
          student.skills[skillKey].scanLogs = logs;
          student.skills[skillKey].verified = true;
          student.skills[skillKey].evidenceStatus = 'VERIFIED';
          student.skills[skillKey].test2Paid = false;
          student.skills[skillKey].combinedScore = parseFloat(((finalScore * (100 - this.evidenceWeight) + 0) / 100).toFixed(1));

          // Store file names for display
          if (hasFiles) {
            student.skills[skillKey].uploadedFiles = fileNames;
          }

          this.saveToLocalStorage();
          this.renderCandidateTable();
          this.renderMySkills();

          // Wait 800ms and refresh the detail page view to display scan success
          setTimeout(() => {
            this.pendingEvidenceFiles = [];
            this.openSkillDetailPage(skillKey);
          }, 800);
        }
        scanConsole.appendChild(p);
        scanConsole.scrollTop = scanConsole.scrollHeight;
        logIdx++;
      } else {
        clearInterval(this.currentScanInterval);
      }
    }, 400);
  }

  skipEvidenceVerification(skillKey) {
    const student = this.currentStudent || this.mockStudents[0];
    const skill = student.skills[skillKey];
    if (!skill) return;

    skill.repoUrl = 'SKIPPED';
    skill.evidenceScore = 0;
    skill.evidenceStatus = 'SKIPPED';
    skill.scanLogs = ['> Student opted to skip Stage 1 evidence verification.', '> Test 1 Score: 0.0 / 10', '> Proceeding to Stage 2 payment gate.'];
    skill.verified = false;
    skill.test2Paid = false;
    skill.combinedScore = 0;

    this.saveToLocalStorage();
    this.renderCandidateTable();
    this.renderMySkills();
    this.openSkillDetailPage(skillKey);
  }

  payStage2Fee(skillKey) {
    const student = this.currentStudent || this.mockStudents[0];
    const skill = student.skills[skillKey];
    if (!skill) return;

    skill.test2Paid = true;

    this.saveToLocalStorage();
    this.openSkillDetailPage(skillKey);
  }

  startProcessTestFromDetail() {
    const skill = this.activeDetailSkillKey;

    document.getElementById('student-skill-detail-container').style.display = 'none';
    document.getElementById('student-test-wizard-container').style.display = 'block';
    document.getElementById('test-skill-name').innerText = skill.toUpperCase();

    this.showTestStage(1);

    // Customize stage 1 instructions based on CSE / Civil
    const planPromptText = document.getElementById('test-stage-1-view').querySelector('p');
    const skillObj = this.allAvailableSkills.find(s => s.key === skill);
    const isCse = skillObj ? skillObj.domain === 'cse' : true;
    if (isCse) {
      planPromptText.innerText = "You are building a high-throughput data processing module. Before implementation, outline how you plan to manage memory buffer sizes if the source tables exceed standard server RAM capacities.";
    } else {
      planPromptText.innerText = "You are designing a structural steel truss frame. Outline your plan to distribute shear forces and verify load deflection compliance before creating vector elements.";
    }
  }

  showTestStage(stageNum) {
    // Toggle stages views
    document.getElementById('test-stage-1-view').style.display = stageNum === 1 ? 'block' : 'none';
    document.getElementById('test-stage-2-view').style.display = stageNum === 2 ? 'block' : 'none';
    document.getElementById('test-stage-3-view').style.display = stageNum === 3 ? 'block' : 'none';

    // Toggle active indicator dot classes
    document.querySelectorAll('.test-step').forEach((step, idx) => {
      step.classList.remove('active', 'completed');
      if (idx + 1 < stageNum) step.classList.add('completed');
      if (idx + 1 === stageNum) step.classList.add('active');
    });
  }

  submitTestStage1() {
    const input = document.getElementById('test-planning-input').value;
    if (!input || input.length < 15) {
      alert("Please provide a more detailed architectural plan (minimum 15 characters).");
      return;
    }
    this.tempPlan = input;
    this.showTestStage(2);
  }

  submitTestStage2() {
    const checkedOpt = document.querySelector('input[name="checkpoint-code"]:checked').value;
    this.tempSelectedOption = checkedOpt === 'opt1' ? "Option A (Optimized structure)" : "Option B (Suboptimal structure)";
    this.showTestStage(3);
  }

  submitTestStage3() {
    const justification = document.getElementById('test-justification-input').value;
    if (!justification || justification.length < 15) {
      alert("Please write a technical justification (minimum 15 characters).");
      return;
    }

    // Calculate simulated test score
    let testGrade = 8.5; // base score
    if (document.querySelector('input[name="checkpoint-code"]:checked').value === 'opt2') {
      testGrade -= 2.0; // penalty for picking suboptimal implementation code block
    }

    const skill = this.activeDetailSkillKey;
    const student = this.currentStudent || this.mockStudents[0];
    const skillData = student.skills[skill];
    const evidenceScore = skillData ? skillData.evidenceScore : 8.5;

    const combined = parseFloat(((evidenceScore * (100 - this.evidenceWeight) + testGrade * this.evidenceWeight) / 100).toFixed(1));

    // Update student local database object
    student.skills[skill] = {
      verified: true,
      evidenceScore: evidenceScore,
      testScore: testGrade,
      combinedScore: combined,
      repoUrl: skillData ? skillData.repoUrl : "github.com/vnit-student/custom-repo",
      unlocked: false,
      consent: document.getElementById('student-consent-toggle').checked,
      scanLogs: skillData ? skillData.scanLogs : ["Scanned successfully."],
      testLogs: {
        stage1Plan: this.tempPlan,
        stage2Selection: this.tempSelectedOption,
        stage3Justification: justification
      }
    };

    this.saveToLocalStorage();
    this.renderCandidateTable();

    alert("Calibrated Skill Authentication Complete!");

    // Clear inputs and return to detail page
    document.getElementById('student-test-wizard-container').style.display = 'none';
    document.getElementById('test-planning-input').value = '';
    document.getElementById('test-justification-input').value = '';

    this.openSkillDetailPage(skill);
  }



  // Adjust combined weights in Founder Dev sandbox control
  adjustWeights(val) {
    this.evidenceWeight = parseInt(val);
    document.getElementById('weight-slider-val').innerText = `${100 - this.evidenceWeight} / ${this.evidenceWeight}`;
    document.getElementById('recruiter-weight-display').innerText = `${100 - this.evidenceWeight}% Evidence / ${this.evidenceWeight}% Test`;

    // Recompute all student Combined Scores dynamically in state
    this.mockStudents.forEach(student => {
      Object.keys(student.skills).forEach(skillKey => {
        const skill = student.skills[skillKey];
        skill.combinedScore = parseFloat(((skill.evidenceScore * (100 - this.evidenceWeight) + skill.testScore * this.evidenceWeight) / 100).toFixed(1));
      });
    });

    // Refresh tables in both views
    this.renderCandidateTable();
    this.renderStudentScorecard();

    // If detail modal is open, update its combined score value live
    if (this.selectedCandidateForDetail) {
      const student = this.mockStudents.find(s => s.id === this.selectedCandidateForDetail.id);
      const skillName = this.selectedCandidateForDetail.skillKey;
      const skill = student.skills[skillName];
      document.getElementById('detail-modal-combined').innerText = `${skill.combinedScore} / 10`;
    }
  }

  // Reset database simulator shortcut
  resetDemoData() {
    if (confirm("Reset local database to original PRD seed data?")) {
      localStorage.removeItem('ab_students_db');
      this.loadOrCreateDatabase();
      this.renderCandidateTable();
      this.renderStudentScorecard();
      alert("Database reset completed.");
    }
  }

  // Simulate Poor Evidence Quality callback
  simulatePoorEvidence() {
    // Sets student's python evidence score to low to show recruiter dashboard warning levels
    this.mockStudents[0].skills.python.evidenceScore = 4.2;
    this.mockStudents[0].skills.python.testScore = 8.5;
    this.mockStudents[0].skills.python.combinedScore = parseFloat(((4.2 * (100 - this.evidenceWeight) + 8.5 * this.evidenceWeight) / 100).toFixed(1));
    this.mockStudents[0].skills.python.scanLogs.push("Warning: Repository commit history suggests plagiarized source nodes or copied stackoverflow blocks.");

    this.saveToLocalStorage();
    this.renderCandidateTable();
    this.renderStudentScorecard();
    alert("Simulated poor Python evidence score for Aman Sharma (Evidence: 4.2, Test: 8.5). Check Recruiter view.");
  }

  // Render Roster cards on Student Dashboard
  renderStudentScorecard() {
    const student = this.currentStudent || this.mockStudents[0];

    // Update transcript header with actual student profile values
    const nameEl = document.getElementById('scorecard-student-name');
    const detailsEl = document.getElementById('scorecard-student-details');
    if (nameEl) nameEl.innerText = student.name;
    if (detailsEl) detailsEl.innerText = `${student.branch} • ${student.college} (ID: ${student.id})`;
  }

  onSortChange() {
    const sortSelect = document.getElementById('sort-candidates-select');
    const splitToggle = document.getElementById('recruiter-split-skills-toggle');
    if (sortSelect && splitToggle) {
      if (sortSelect.value === 'COMBINED_DESC') {
        splitToggle.checked = true;
      }
    }
    this.renderCandidateTable();
  }

  onSplitToggleChange() {
    const sortSelect = document.getElementById('sort-candidates-select');
    const splitToggle = document.getElementById('recruiter-split-skills-toggle');
    if (sortSelect && splitToggle) {
      if (!splitToggle.checked && sortSelect.value === 'COMBINED_DESC') {
        sortSelect.value = 'CGPA_DESC';
      } else if (splitToggle.checked) {
        sortSelect.value = 'COMBINED_DESC';
      }
    }
    this.renderCandidateTable();
  }

  renderCandidateTable() {
    const tbody = document.getElementById('recruiter-candidates-tbody');
    const thead = document.querySelector('.data-table thead');
    if (!tbody || !thead) return;

    tbody.innerHTML = '';

    const splitToggle = document.getElementById('recruiter-split-skills-toggle');
    const isSplit = splitToggle ? splitToggle.checked : false;

    // 1. Update the table headers dynamically
    if (isSplit) {
      thead.innerHTML = `
        <tr>
          <th>Student Name</th>
          <th>Branch</th>
          <th>CGPA</th>
          <th>Skill Claim</th>
          <th>Combined Score</th>
          <th>Evidence Score</th>
          <th>Test Score</th>
          <th>Action</th>
        </tr>
      `;
    } else {
      thead.innerHTML = `
        <tr>
          <th>Student Name</th>
          <th>Branch</th>
          <th>CGPA</th>
          <th>Verified Skill Claims</th>
          <th>Action</th>
        </tr>
      `;
    }

    if (isSplit) {
      // Flat list of student skills
      const flatList = [];
      this.mockStudents.forEach(student => {
        Object.keys(student.skills).forEach(skillKey => {
          flatList.push({
            student: student,
            skillKey: skillKey,
            skill: student.skills[skillKey]
          });
        });
      });

      // Sort flat list by Combined Score descending by default,
      // but if a CGPA sort is selected, sort by that first, and sub-sort by Combined Score
      const sortSelect = document.getElementById('sort-candidates-select');
      const sortVal = sortSelect ? sortSelect.value : 'CGPA_DESC';

      if (sortVal === 'CGPA_DESC') {
        flatList.sort((a, b) => b.student.cgpa - a.student.cgpa || b.skill.combinedScore - a.skill.combinedScore);
      } else if (sortVal === 'CGPA_ASC') {
        flatList.sort((a, b) => a.student.cgpa - b.student.cgpa || b.skill.combinedScore - a.skill.combinedScore);
      } else {
        flatList.sort((a, b) => b.skill.combinedScore - a.skill.combinedScore);
      }

      // Render separate rows for each skill
      flatList.forEach(item => {
        const { student, skillKey, skill } = item;
        const tr = document.createElement('tr');
        tr.id = `candidate-row-${student.id}-${skillKey}`;

        tr.innerHTML = `
          <td><strong>${student.name}</strong></td>
          <td>${student.branch}</td>
          <td>${student.cgpa.toFixed(2)}</td>
          <td><span class="badge badge-blue">${skillKey.toUpperCase()}</span></td>
          <td><strong style="color: var(--accent-cyan); font-size: 15px;">${skill.combinedScore}</strong></td>
          <td>${skill.evidenceScore}</td>
          <td>${skill.testScore}</td>
          <td>
            <button class="btn btn-outline" style="padding: 6px 12px; font-size: 12px;" onclick="app.openScorecardDetailModal('${student.id}', '${skillKey}')">View Detail</button>
          </td>
        `;
        tbody.appendChild(tr);
      });
    } else {
      // Fused list of students
      const activeStudents = this.mockStudents.filter(student => Object.keys(student.skills).length > 0);

      // Read sorting choice
      const sortSelect = document.getElementById('sort-candidates-select');
      const sortVal = sortSelect ? sortSelect.value : 'CGPA_DESC';

      if (sortVal === 'CGPA_DESC') {
        activeStudents.sort((a, b) => b.cgpa - a.cgpa);
      } else if (sortVal === 'CGPA_ASC') {
        activeStudents.sort((a, b) => a.cgpa - b.cgpa);
      }

      // Render fused candidate rows
      activeStudents.forEach(student => {
        const skillKeys = Object.keys(student.skills);
        const tr = document.createElement('tr');
        tr.id = `candidate-row-${student.id}`;

        // Build clickable skill tags with combined scores
        const skillBadgesHtml = skillKeys.map(skillKey => {
          const skill = student.skills[skillKey];
          return `<span class="badge badge-blue" style="cursor: pointer; margin-right: 6px; margin-bottom: 4px; display: inline-block;" onclick="app.openScorecardDetailModal('${student.id}', '${skillKey}')">${skillKey.toUpperCase()} (${skill.combinedScore.toFixed(1)})</span>`;
        }).join('');

        tr.innerHTML = `
          <td><strong>${student.name}</strong></td>
          <td>${student.branch}</td>
          <td>${student.cgpa.toFixed(2)}</td>
          <td>${skillBadgesHtml}</td>
          <td>
            <button class="btn btn-outline" style="padding: 6px 12px; font-size: 12px;" onclick="app.openScorecardDetailModal('${student.id}', '${skillKeys[0]}')">View Detail</button>
          </td>
        `;
        tbody.appendChild(tr);
      });
    }

    // Run filter immediately in case a search query is active
    this.filterCandidates();
  }

  // Filter recruiter candidate lists based on branch or search text
  filterCandidates() {
    const query = document.getElementById('search-candidate-input').value.toLowerCase();
    const branchFilter = document.getElementById('filter-branch-select').value;

    const splitToggle = document.getElementById('recruiter-split-skills-toggle');
    const isSplit = splitToggle ? splitToggle.checked : false;

    this.mockStudents.forEach(student => {
      if (isSplit) {
        Object.keys(student.skills).forEach(skillKey => {
          const row = document.getElementById(`candidate-row-${student.id}-${skillKey}`);
          if (!row) return;

          const matchesQuery = student.name.toLowerCase().includes(query) || skillKey.toLowerCase().includes(query);
          const matchesBranch = branchFilter === 'ALL' || student.branch === branchFilter;

          if (matchesQuery && matchesBranch) {
            row.style.display = '';
          } else {
            row.style.display = 'none';
          }
        });
      } else {
        const row = document.getElementById(`candidate-row-${student.id}`);
        if (!row) return;

        const skillKeys = Object.keys(student.skills);
        const matchesQuery = student.name.toLowerCase().includes(query) || 
                             skillKeys.some(k => k.toLowerCase().includes(query));
        const matchesBranch = branchFilter === 'ALL' || student.branch === branchFilter;

        if (matchesQuery && matchesBranch) {
          row.style.display = '';
        } else {
          row.style.display = 'none';
        }
      }
    });
  }

  // Recruiter Candidate detail popups
  openScorecardDetailModal(studentId, skillKey) {
    const student = this.mockStudents.find(s => s.id === studentId);
    const skill = student.skills[skillKey];

    this.selectedCandidateForDetail = { id: studentId, skillKey: skillKey };

    document.getElementById('detail-modal-student-name').innerText = student.name;
    document.getElementById('detail-modal-skill').innerText = `${skillKey.toUpperCase()} (Verification Profiling)`;
    const isSkipped = skill.repoUrl === 'SKIPPED' || skill.evidenceStatus === 'SKIPPED';
    document.getElementById('detail-modal-combined').innerText = `${skill.combinedScore} / 10`;
    document.getElementById('detail-modal-evidence').innerText = isSkipped ? 'Skipped' : skill.evidenceScore.toFixed(1);
    document.getElementById('detail-modal-test').innerText = skill.testScore.toFixed(1);
    document.getElementById('detail-modal-repo-name').innerText = skill.repoUrl;

    // Populates skill tabs container
    const tabsContainer = document.getElementById('detail-modal-skills-tabs');
    if (tabsContainer) {
      tabsContainer.innerHTML = '';
      Object.keys(student.skills).forEach(sKey => {
        const isCurrent = sKey === skillKey;
        const btn = document.createElement('button');
        btn.className = isCurrent ? 'btn btn-primary' : 'btn btn-outline';
        btn.style.padding = '4px 10px';
        btn.style.fontSize = '12px';
        btn.innerText = `${sKey.toUpperCase()} (${student.skills[sKey].combinedScore.toFixed(1)})`;
        btn.onclick = () => this.openScorecardDetailModal(studentId, sKey);
        tabsContainer.appendChild(btn);
      });
    }

    // Set evidence description based on score quality
    const evidenceDesc = document.getElementById('detail-modal-evidence-desc');
    if (isSkipped) {
      evidenceDesc.innerHTML = `<span style="color: #ef4444; font-weight: bold;">[Evidence Skipped]</span> Student bypassed project code scanning to directly take proctored test.`;
    } else if (skill.evidenceScore >= 8) {
      evidenceDesc.innerText = "Excellent repository structure, continuous commits, high complexity patterns.";
    } else if (skill.evidenceScore >= 6) {
      evidenceDesc.innerText = "Satisfactory repository commits. Code shows standard structure.";
    } else {
      evidenceDesc.innerText = "Low authenticity score. Warning flags triggered for copied repositories / bulk commits.";
    }

    // Gating Detail traces depending on Consent policy in PRD
    const lockedView = document.getElementById('evidence-locked-view');
    const unlockedView = document.getElementById('evidence-unlocked-view');

    if (skill.unlocked) {
      lockedView.style.display = 'none';
      unlockedView.style.display = 'block';
    } else {
      lockedView.style.display = 'block';
      unlockedView.style.display = 'none';

      // Update warning if student has NOT consented to share details
      const btnUnlock = document.getElementById('btn-unlock-evidence');
      const warningText = lockedView.querySelector('p');
      if (skill.consent) {
        warningText.innerText = "Unlock verified code branches, commits velocity metadata, and test process details.";
        btnUnlock.style.display = 'inline-flex';
        btnUnlock.innerText = "Unlock Detailed Evidence Logs (Pay Creds)";
      } else {
        warningText.innerText = "Nondisclosure Gated: Student chose to withhold detailed code and testing profiles. Combined scores remain public, but details are private.";
        btnUnlock.style.display = 'none';
      }
    }

    document.getElementById('scorecard-detail-modal').classList.add('active');
  }

  closeScorecardDetailModal() {
    document.getElementById('scorecard-detail-modal').classList.remove('active');
    this.selectedCandidateForDetail = null;
  }

  unlockEvidenceDetail() {
    if (!this.selectedCandidateForDetail) return;

    const { id, skillKey } = this.selectedCandidateForDetail;
    const student = this.mockStudents.find(s => s.id === id);
    const skill = student.skills[skillKey];

    skill.unlocked = true;
    this.saveToLocalStorage();

    // Reload panel view
    this.openScorecardDetailModal(id, skillKey);
  }

  // Auth modal selectors
  openAuthModal(preSelectRole = '') {
    const modal = document.getElementById('auth-modal');
    modal.classList.add('active');
  }

  closeAuthModal() {
    document.getElementById('auth-modal').classList.remove('active');
  }

  selectAuthRole(role) {
    this.closeAuthModal();
    if (role === 'student') {
      this.showView('student');
    } else if (role === 'recruiter') {
      this.showView('recruiter');
    } else if (role === 'college') {
      this.showView('college');
    }
  }

  // Recruiter Authentication Portal Controls
  initRecruiterPortal() {
    const loginContainer = document.getElementById('recruiter-login-container');
    const dashboardContainer = document.getElementById('recruiter-dashboard-container');

    if (!this.currentRecruiter) {
      if (loginContainer) loginContainer.style.display = 'block';
      if (dashboardContainer) dashboardContainer.style.display = 'none';
      this.populateRecruiterLoginDropdown();
    } else {
      if (loginContainer) loginContainer.style.display = 'none';
      if (dashboardContainer) dashboardContainer.style.display = 'grid';
      
      // Update sidebar details
      const initialEl = document.getElementById('recruiter-avatar-initial');
      const companyEl = document.getElementById('sidebar-recruiter-company');
      const detailsEl = document.getElementById('sidebar-recruiter-details');
      if (initialEl) initialEl.innerText = this.currentRecruiter.name.charAt(0);
      if (companyEl) companyEl.innerText = this.currentRecruiter.name;
      if (detailsEl) detailsEl.innerText = `${this.currentRecruiter.focus} Recruiter`;

      // Set default branch filter
      const filterBranch = document.getElementById('filter-branch-select');
      if (filterBranch) {
        filterBranch.value = this.currentRecruiter.focus === 'All' ? 'ALL' : this.currentRecruiter.focus;
      }

      this.showRecruiterTab(this.currentRecruiterTab);
      this.renderCandidateTable();
    }
  }

  toggleRecruiterAuthForm(mode) {
    const loginSec = document.getElementById('recruiter-auth-login-section');
    const signupSec = document.getElementById('recruiter-auth-signup-section');
    const btnLogin = document.getElementById('btn-recruiter-login-tab');
    const btnSignup = document.getElementById('btn-recruiter-signup-tab');

    if (mode === 'login') {
      if (loginSec) loginSec.style.display = 'block';
      if (signupSec) signupSec.style.display = 'none';
      if (btnLogin) { btnLogin.className = 'btn btn-primary'; btnLogin.style.flex = '1'; }
      if (btnSignup) { btnSignup.className = 'btn btn-outline'; btnSignup.style.flex = '1'; }
      this.populateRecruiterLoginDropdown();
    } else {
      if (loginSec) loginSec.style.display = 'none';
      if (signupSec) signupSec.style.display = 'block';
      if (btnLogin) { btnLogin.className = 'btn btn-outline'; btnLogin.style.flex = '1'; }
      if (btnSignup) { btnSignup.className = 'btn btn-primary'; btnSignup.style.flex = '1'; }
    }
  }

  populateRecruiterLoginDropdown() {
    const select = document.getElementById('login-recruiter-select');
    if (!select) return;

    select.innerHTML = '';
    this.mockRecruiters.forEach(r => {
      const opt = document.createElement('option');
      opt.value = r.id;
      opt.innerText = `${r.name} (${r.focus})`;
      select.appendChild(opt);
    });

    this.onRecruiterLoginSelectChange();
  }

  onRecruiterLoginSelectChange() {
    const select = document.getElementById('login-recruiter-select');
    const details = document.getElementById('login-recruiter-selected-details');
    if (select && details) {
      details.innerText = select.value;
    }
  }

  loginRecruiter() {
    const select = document.getElementById('login-recruiter-select');
    if (!select) return;

    const recruiter = this.mockRecruiters.find(r => r.id === select.value);
    if (recruiter) {
      if (!this.devBypass) {
        this.currentStudent = null;
        this.currentCollege = null;
        localStorage.removeItem('currentStudentId');
        localStorage.removeItem('currentCollegeCode');
      }
      this.currentRecruiter = recruiter;
      localStorage.setItem('currentRecruiterId', recruiter.id);
      this.initRecruiterPortal();
    }
  }

  signupRecruiter() {
    const name = document.getElementById('signup-recruiter-name').value.trim();
    const id = document.getElementById('signup-recruiter-id').value.trim();
    const email = document.getElementById('signup-recruiter-email').value.trim();
    const focus = document.getElementById('signup-recruiter-focus').value;

    if (!name || !id || !email) {
      alert("Please fill in all fields (Company Name, ID, Email).");
      return;
    }

    if (this.mockRecruiters.some(r => r.id.toLowerCase() === id.toLowerCase())) {
      alert("A recruiter with this ID already exists.");
      return;
    }

    const newRecruiter = {
      name: name,
      id: id,
      focus: focus,
      email: email
    };

    if (!this.devBypass) {
      this.currentStudent = null;
      this.currentCollege = null;
      localStorage.removeItem('currentStudentId');
      localStorage.removeItem('currentCollegeCode');
    }

    this.mockRecruiters.push(newRecruiter);
    localStorage.setItem('mockRecruiters', JSON.stringify(this.mockRecruiters));

    this.currentRecruiter = newRecruiter;
    localStorage.setItem('currentRecruiterId', newRecruiter.id);

    // Reset inputs
    document.getElementById('signup-recruiter-name').value = '';
    document.getElementById('signup-recruiter-id').value = '';
    document.getElementById('signup-recruiter-email').value = '';

    this.initRecruiterPortal();
  }

  logoutRecruiter() {
    this.currentRecruiter = null;
    localStorage.removeItem('currentRecruiterId');
    this.initRecruiterPortal();
  }

  // College Authentication Portal Controls
  initCollegePortal() {
    const loginContainer = document.getElementById('college-login-container');
    const dashboardContainer = document.getElementById('college-dashboard-container');

    if (!this.currentCollege) {
      if (loginContainer) loginContainer.style.display = 'block';
      if (dashboardContainer) dashboardContainer.style.display = 'none';
      this.populateCollegeLoginDropdown();
    } else {
      if (loginContainer) loginContainer.style.display = 'none';
      if (dashboardContainer) dashboardContainer.style.display = 'grid';

      // Update sidebar details
      const initialEl = document.getElementById('college-avatar-initial');
      const collegeNameEl = document.getElementById('sidebar-college-name');
      const officerEl = document.getElementById('sidebar-college-officer');
      if (initialEl) initialEl.innerText = this.currentCollege.name.charAt(0);
      if (collegeNameEl) collegeNameEl.innerText = this.currentCollege.name;
      if (officerEl) officerEl.innerText = this.currentCollege.officer;

      // Update metrics
      const rateEl = document.getElementById('college-metric-rate');
      const scoreEl = document.getElementById('college-metric-avg-score');
      const changeEl = document.getElementById('college-metric-change');
      const headerTitle = document.getElementById('college-dashboard-header-title');

      if (headerTitle) headerTitle.innerText = `${this.currentCollege.name} Placement Cell Dashboard`;
      if (rateEl) rateEl.innerText = this.currentCollege.metrics.rate;
      if (scoreEl) scoreEl.innerText = this.currentCollege.metrics.avgScore;
      if (changeEl) changeEl.innerText = this.currentCollege.metrics.change;

      this.renderCollegeRoster();
    }
  }

  renderCollegeRoster() {
    const tbody = document.getElementById('college-roster-tbody');
    if (!tbody) return;

    tbody.innerHTML = '';
    this.mockStudents.forEach(student => {
      const skillKeys = Object.keys(student.skills || {});
      if (skillKeys.length === 0) return;

      const skillNames = skillKeys.map(k => {
        const skillObj = this.allAvailableSkills.find(s => s.key === k);
        const name = skillObj ? skillObj.name.split('(')[0].trim() : k.toUpperCase();
        const skill = student.skills[k];
        const isSkipped = skill.repoUrl === 'SKIPPED' || skill.evidenceStatus === 'SKIPPED';
        return isSkipped ? `<span style="color: #ef4444;">${name} <span class="badge" style="background: rgba(239,68,68,0.1); color: #ef4444; border: 1px solid rgba(239,68,68,0.2); font-size: 9px; padding: 1px 4px;">Ev. Skipped</span></span>` : name;
      }).join(', ');

      const hasSkipped = skillKeys.some(k => {
        const s = student.skills[k];
        return s.repoUrl === 'SKIPPED' || s.evidenceStatus === 'SKIPPED';
      });
      const allVerified = skillKeys.every(k => student.skills[k].verified && student.skills[k].testLogs);

      let statusBadge;
      if (allVerified) {
        statusBadge = '<span class="badge badge-green">Verified</span>';
      } else if (hasSkipped) {
        statusBadge = '<span class="badge" style="background: rgba(239,68,68,0.1); color: #ef4444; border: 1px solid rgba(239,68,68,0.2);">Ev. Skipped</span>';
      } else {
        statusBadge = '<span class="badge badge-blue">Registered</span>';
      }

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${student.name}</td>
        <td>${student.id}</td>
        <td>${skillNames}</td>
        <td>${statusBadge}</td>
        <td><button class="btn btn-outline" style="padding: 4px 8px; font-size: 12px;">Manage</button></td>
      `;
      tbody.appendChild(tr);
    });
  }

  toggleCollegeAuthForm(mode) {
    const loginSec = document.getElementById('college-auth-login-section');
    const signupSec = document.getElementById('college-auth-signup-section');
    const btnLogin = document.getElementById('btn-college-login-tab');
    const btnSignup = document.getElementById('btn-college-signup-tab');

    if (mode === 'login') {
      if (loginSec) loginSec.style.display = 'block';
      if (signupSec) signupSec.style.display = 'none';
      if (btnLogin) { btnLogin.className = 'btn btn-primary'; btnLogin.style.flex = '1'; }
      if (btnSignup) { btnSignup.className = 'btn btn-outline'; btnSignup.style.flex = '1'; }
      this.populateCollegeLoginDropdown();
    } else {
      if (loginSec) loginSec.style.display = 'none';
      if (signupSec) signupSec.style.display = 'block';
      if (btnLogin) { btnLogin.className = 'btn btn-outline'; btnLogin.style.flex = '1'; }
      if (btnSignup) { btnSignup.className = 'btn btn-primary'; btnSignup.style.flex = '1'; }
    }
  }

  populateCollegeLoginDropdown() {
    const select = document.getElementById('login-college-select');
    if (!select) return;

    select.innerHTML = '';
    this.mockColleges.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.code;
      opt.innerText = c.name;
      select.appendChild(opt);
    });

    this.onCollegeLoginSelectChange();
  }

  onCollegeLoginSelectChange() {
    const select = document.getElementById('login-college-select');
    const details = document.getElementById('login-college-selected-details');
    if (select && details) {
      details.innerText = select.value;
    }
  }

  loginCollege() {
    const select = document.getElementById('login-college-select');
    if (!select) return;

    const college = this.mockColleges.find(c => c.code === select.value);
    if (college) {
      if (!this.devBypass) {
        this.currentStudent = null;
        this.currentRecruiter = null;
        localStorage.removeItem('currentStudentId');
        localStorage.removeItem('currentRecruiterId');
      }
      this.currentCollege = college;
      localStorage.setItem('currentCollegeCode', college.code);
      this.initCollegePortal();
    }
  }

  signupCollege() {
    const name = document.getElementById('signup-college-name').value.trim();
    const code = document.getElementById('signup-college-code').value.trim();
    const officer = document.getElementById('signup-college-officer').value.trim();
    const email = document.getElementById('signup-college-email').value.trim();

    if (!name || !code || !officer || !email) {
      alert("Please fill in all fields (College Name, Code, Officer, Email).");
      return;
    }

    if (this.mockColleges.some(c => c.code.toLowerCase() === code.toLowerCase())) {
      alert("A college with this Code already exists.");
      return;
    }

    const newCollege = {
      code: code,
      name: name,
      officer: officer,
      email: email,
      metrics: {
        rate: '75.0%',
        avgScore: '7.0 / 10',
        change: '+0.0% this week'
      }
    };

    if (!this.devBypass) {
      this.currentStudent = null;
      this.currentRecruiter = null;
      localStorage.removeItem('currentStudentId');
      localStorage.removeItem('currentRecruiterId');
    }

    this.mockColleges.push(newCollege);
    localStorage.setItem('mockColleges', JSON.stringify(this.mockColleges));

    this.currentCollege = newCollege;
    localStorage.setItem('currentCollegeCode', newCollege.code);

    // Reset inputs
    document.getElementById('signup-college-name').value = '';
    document.getElementById('signup-college-code').value = '';
    document.getElementById('signup-college-officer').value = '';
    document.getElementById('signup-college-email').value = '';

    this.initCollegePortal();
  }

  logoutCollege() {
    this.currentCollege = null;
    localStorage.removeItem('currentCollegeCode');
    this.initCollegePortal();
  }



  // Student Authentication Portal Controls
  initStudentPortal() {
    const loginContainer = document.getElementById('student-login-container');
    const dashboardContainer = document.getElementById('student-dashboard-container');

    if (!this.currentStudent) {
      if (loginContainer) loginContainer.style.display = 'block';
      if (dashboardContainer) dashboardContainer.style.display = 'none';
      this.populateLoginDropdown();
    } else {
      if (loginContainer) loginContainer.style.display = 'none';
      if (dashboardContainer) dashboardContainer.style.display = 'grid';
      this.loadStudentProfile();
      this.showStudentTab('verify');
    }
  }

  toggleAuthForm(mode) {
    const loginSec = document.getElementById('auth-login-section');
    const signupSec = document.getElementById('auth-signup-section');
    const btnLogin = document.getElementById('btn-login-tab');
    const btnSignup = document.getElementById('btn-signup-tab');

    if (mode === 'login') {
      if (loginSec) loginSec.style.display = 'block';
      if (signupSec) signupSec.style.display = 'none';
      if (btnLogin) { btnLogin.className = 'btn btn-primary'; btnLogin.style.flex = '1'; }
      if (btnSignup) { btnSignup.className = 'btn btn-outline'; btnSignup.style.flex = '1'; }
      this.populateLoginDropdown();
    } else {
      if (loginSec) loginSec.style.display = 'none';
      if (signupSec) signupSec.style.display = 'block';
      if (btnLogin) { btnLogin.className = 'btn btn-outline'; btnLogin.style.flex = '1'; }
      if (btnSignup) { btnSignup.className = 'btn btn-primary'; btnSignup.style.flex = '1'; }
    }
  }

  populateLoginDropdown() {
    const select = document.getElementById('login-student-select');
    if (!select) return;

    select.innerHTML = '';
    this.mockStudents.forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.innerText = `${s.name} (${s.branch})`;
      select.appendChild(opt);
    });

    this.onLoginSelectChange();
  }

  onLoginSelectChange() {
    const select = document.getElementById('login-student-select');
    const details = document.getElementById('login-selected-details');
    if (select && details) {
      details.innerText = select.value;
    }
  }

  loginStudent() {
    const select = document.getElementById('login-student-select');
    if (!select) return;

    const student = this.mockStudents.find(s => s.id === select.value);
    if (student) {
      if (!this.devBypass) {
        this.currentRecruiter = null;
        this.currentCollege = null;
        localStorage.removeItem('currentRecruiterId');
        localStorage.removeItem('currentCollegeCode');
      }
      this.currentStudent = student;
      localStorage.setItem('currentStudentId', student.id);
      this.initStudentPortal();
    }
  }

  signupStudent() {
    const name = document.getElementById('signup-student-name').value.trim();
    const id = document.getElementById('signup-student-id').value.trim();
    const email = document.getElementById('signup-student-email').value.trim();
    const branch = document.getElementById('signup-student-branch').value;
    const cgpa = parseFloat(document.getElementById('signup-student-cgpa').value) || 8.0;
    const college = document.getElementById('signup-student-college').value;

    if (!name || !id || !email) {
      alert("Please fill in all fields (Name, ID, Email).");
      return;
    }

    // Verify if ID already exists
    if (this.mockStudents.some(s => s.id.toLowerCase() === id.toLowerCase())) {
      alert("A student with this ID already exists.");
      return;
    }

    const newStudent = {
      name: name,
      id: id,
      college: college,
      branch: branch,
      cgpa: cgpa,
      email: email,
      skills: {}
    };

    if (!this.devBypass) {
      this.currentRecruiter = null;
      this.currentCollege = null;
      localStorage.removeItem('currentRecruiterId');
      localStorage.removeItem('currentCollegeCode');
    }

    this.mockStudents.push(newStudent);
    this.saveToLocalStorage();

    this.currentStudent = newStudent;
    localStorage.setItem('currentStudentId', newStudent.id);

    // Reset inputs
    document.getElementById('signup-student-name').value = '';
    document.getElementById('signup-student-id').value = '';
    document.getElementById('signup-student-email').value = '';

    this.initStudentPortal();
  }

  logoutStudent() {
    this.currentStudent = null;
    localStorage.removeItem('currentStudentId');
    this.initStudentPortal();
  }

  // Inner Layer Profile routing
  openProfileEditInnerLayer() {
    document.getElementById('student-profile-main-container').style.display = 'none';
    document.getElementById('student-profile-edit-container').style.display = 'block';
    document.getElementById('student-profile-roster-container').style.display = 'none';
  }

  openProfileRosterInnerLayer() {
    document.getElementById('student-profile-main-container').style.display = 'none';
    document.getElementById('student-profile-edit-container').style.display = 'none';
    document.getElementById('student-profile-roster-container').style.display = 'block';
  }

  backToProfileMain() {
    document.getElementById('student-profile-main-container').style.display = 'block';
    document.getElementById('student-profile-edit-container').style.display = 'none';
    document.getElementById('student-profile-roster-container').style.display = 'none';
  }

  // Autocomplete Skill propose flow
  proposeRegisterSkill(skillKey) {
    const skillObj = this.allAvailableSkills.find(s => s.key === skillKey);
    if (!skillObj) return;

    const confirmBox = document.getElementById('search-confirm-box');
    const nameEl = document.getElementById('confirm-skill-name');
    const btnRegister = document.getElementById('btn-confirm-register');

    if (confirmBox && nameEl && btnRegister) {
      nameEl.innerText = skillObj.name;
      confirmBox.style.display = 'block';

      // Bind register trigger
      btnRegister.onclick = () => {
        this.addSkillToStudent(skillKey);
        confirmBox.style.display = 'none';
      };

      // Scroll to show confirmation box smoothly
      confirmBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  cancelRegisterSkill() {
    const confirmBox = document.getElementById('search-confirm-box');
    if (confirmBox) {
      confirmBox.style.display = 'none';
    }
  }

  // Remove registered skill
  removeSkillFromStudent(skillKey) {
    const student = this.currentStudent || this.mockStudents[0];
    const skillObj = this.allAvailableSkills.find(s => s.key === skillKey) || { name: skillKey.toUpperCase() };

    if (confirm(`Are you sure you want to remove "${skillObj.name}" from your registered skills? All scanned evidence and test logs will be deleted.`)) {
      if (student.skills && student.skills[skillKey]) {
        delete student.skills[skillKey];
        this.saveToLocalStorage();

        // Refresh views
        this.renderAvailableSkills();
        this.renderMySkills();
        this.renderStudentScorecard();
        this.renderCandidateTable();

        // Go back if detailed view is of deleted skill
        if (this.activeDetailSkillKey === skillKey) {
          this.backToSkillsList();
        }
      }
    }
  }

  removeSkillFromDetailPage() {
    if (this.activeDetailSkillKey) {
      this.removeSkillFromStudent(this.activeDetailSkillKey);
    }
  }
}

// Global initialization
window.app = new AmbitionBridgeApp();
