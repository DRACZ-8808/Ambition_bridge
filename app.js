// Verdict Application State and Engine
class VerdictApp {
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
    try {
      // Create diagnostic log container conditionally
      const urlParams = new URLSearchParams(window.location.search);
      const isDebug = urlParams.get('debug') === 'true' || urlParams.get('test_recruiter_pay') === 'true' || urlParams.get('test_student_plans') === 'true' || urlParams.get('test_college_pay') === 'true' || urlParams.get('test_college_view_fixed') === 'true' || urlParams.get('test_recruiter_view_fixed') === 'true' || urlParams.get('test_recruiter_relogin') === 'true' || urlParams.get('test_college_view_upgrade') === 'true';

      let diag = null;
      if (isDebug) {
        diag = document.createElement('div');
        diag.id = 'app-diagnostics';
        diag.style.position = 'fixed';
        diag.style.top = '10px';
        diag.style.left = '10px';
        diag.style.background = 'rgba(0,0,0,0.9)';
        diag.style.color = '#0f0';
        diag.style.fontFamily = 'monospace';
        diag.style.fontSize = '11px';
        diag.style.padding = '8px';
        diag.style.border = '1px solid #0f0';
        diag.style.zIndex = '99999';
        diag.style.maxWidth = '380px';
        diag.style.maxHeight = '250px';
        diag.style.overflowY = 'auto';
        document.body.appendChild(diag);
      }

      window.diagLog = function (msg) {
        if (diag) {
          const p = document.createElement('div');
          p.innerText = `${new Date().toLocaleTimeString()}: ${msg}`;
          diag.appendChild(p);
        }
        console.log('DIAG:', msg);
      };

      window.diagLog("Init starting...");

      // 1. Check or seed mock database in LocalStorage
      this.loadOrCreateDatabase();

      // Restore sessions if present
      const savedId = localStorage.getItem('currentStudentId');
      if (savedId) {
        this.currentStudent = this.mockStudents.find(s => s.id === savedId) || null;
      }
      const savedRecruiterId = localStorage.getItem('currentRecruiterId');
      if (savedRecruiterId) {
        const baseRecruiter = this.mockRecruiters.find(r => r.id === savedRecruiterId);
        if (baseRecruiter) {
          this.currentRecruiter = Object.assign({}, baseRecruiter);
          this.currentRecruiter.selectedOffice = localStorage.getItem('currentRecruiterOffice') || 'Corporate Office';

          const unlockedKey = 'recruiter_unlocked_colleges_' + savedRecruiterId;
          const savedUnlocked = localStorage.getItem(unlockedKey);
          if (savedUnlocked) {
            this.currentRecruiter.unlockedColleges = JSON.parse(savedUnlocked);
          } else {
            this.currentRecruiter.unlockedColleges = this.currentRecruiter.unlockedColleges || {};
          }
          this.currentRecruiter.seasonPassActive = localStorage.getItem('recruiter_season_pass_' + savedRecruiterId) === 'true' || !!baseRecruiter.seasonPassActive;
          this.currentRecruiter.premiumActive = localStorage.getItem('recruiter_premium_' + savedRecruiterId) === 'true' || !!baseRecruiter.premiumActive;
        }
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

      // Populate all authentication portal dropdown lists on initial load
      this.populateLoginDropdown();
      this.populateRecruiterLoginDropdown();
      this.populateCollegeLoginDropdown();

      console.log("Verdict App Initialized!");

      // 1-second delay trigger for onboarding modal
      setTimeout(() => {
        const onboardingOverlay = document.getElementById('onboarding-overlay');
        if (onboardingOverlay) {
          onboardingOverlay.classList.add('active');
        }
      }, 1000);

      // Test automation hook
      const urlParamsTest = new URLSearchParams(window.location.search);
      if (urlParamsTest.get('test_recruiter_pay') === 'true') {
        setTimeout(() => {
          // 1. Log in recruiter
          this.showView('recruiter');
          this.currentRecruiter = this.mockRecruiters[0];
          localStorage.setItem('currentRecruiterId', this.currentRecruiter.id);
          this.selectedRecruiterCollegeName = null;
          this.initRecruiterPortal();

          // 2. Select VNIT Nagpur
          setTimeout(() => {
            this.selectRecruiterCollege('VNIT Nagpur');

            // 3. Fill checkout and confirm
            setTimeout(() => {
              const cardNum = document.getElementById('checkout-card-num');
              const expiry = document.getElementById('checkout-card-expiry');
              const cvv = document.getElementById('checkout-card-cvv');
              if (cardNum) cardNum.value = '4111222233334444';
              if (expiry) expiry.value = '12/28';
              if (cvv) cvv.value = '123';

              // Override window.alert
              window.alert = function (msg) { console.log('ALERT BYPASSED:', msg); };

              this.confirmMockPayment();
            }, 500);
          }, 500);
        }, 500);
      }

      if (urlParamsTest.get('test_student_plans') === 'true') {
        window.diagLog("Student plans test hook started");
        setTimeout(() => {
          // 1. Log in student
          const fallbackStudent = {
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
                combinedScore: 8.4
              }
            }
          };
          this.currentStudent = (this.mockStudents && this.mockStudents.length > 0) ? this.mockStudents[0] : fallbackStudent;
          window.diagLog(`Logging in student: ${this.currentStudent ? this.currentStudent.name : 'NONE'}`);
          localStorage.setItem('currentStudentId', this.currentStudent.id);
          window.diagLog("Calling showView('student')");
          this.showView('student');

          setTimeout(() => {
            window.diagLog("Calling showStudentTab('plans')");
            this.showStudentTab('plans');
          }, 100);
        }, 500);
      }

      if (urlParamsTest.get('test_college_pay') === 'true') {
        window.diagLog("College pay test hook started");
        setTimeout(() => {
          // 1. Log in college
          this.showView('college');
          this.currentCollege = this.mockColleges[0];
          localStorage.setItem('currentCollegeCode', this.currentCollege.code);
          window.diagLog(`Logging in college: ${this.currentCollege ? this.currentCollege.name : 'NONE'}`);
          this.initCollegePortal();

          // 2. Select Growth Tier
          setTimeout(() => {
            window.diagLog("Selecting Growth Tier");
            this.purchaseCollegeSponsoredTier('Growth Tier', '₹XX,XXX/season (TBD)');

            // 3. Confirm checkout
            setTimeout(() => {
              const cardNum = document.getElementById('checkout-card-num');
              const expiry = document.getElementById('checkout-card-expiry');
              const cvv = document.getElementById('checkout-card-cvv');
              if (cardNum) cardNum.value = '4111222233334444';
              if (expiry) expiry.value = '12/28';
              if (cvv) cvv.value = '123';

              // Override window.alert
              window.alert = function (msg) { console.log('ALERT BYPASSED:', msg); };

              this.confirmMockPayment();
            }, 500);
          }, 500);
        }, 500);
      }

      if (urlParamsTest.get('test_college_view_upgrade') === 'true') {
        window.diagLog("College view upgrade test hook started");
        this.currentCollege = this.mockColleges.find(c => c.code === 'VNIT-NGP') || this.mockColleges[0];
        this.currentCollege.sponsoredTestingActive = true;
        this.currentCollege.sponsoredTier = 'Starter Tier';
        localStorage.setItem('currentCollegeCode', this.currentCollege.code);
        window.diagLog(`Logging in college: ${this.currentCollege ? this.currentCollege.name : 'NONE'}`);
        this.showView('college');
      }

      if (urlParamsTest.get('test_college_view_fixed') === 'true') {
        window.diagLog("College view test hook started");
        this.currentCollege = this.mockColleges.find(c => c.code === 'VNIT-NGP') || this.mockColleges[0];
        this.currentCollege.sponsoredTestingActive = true;
        this.currentCollege.sponsoredTier = 'Growth Tier';
        localStorage.setItem('currentCollegeCode', this.currentCollege.code);
        window.diagLog(`Logging in college: ${this.currentCollege ? this.currentCollege.name : 'NONE'}`);
        this.showView('college');
      }

      if (urlParamsTest.get('test_recruiter_view_fixed') === 'true') {
        window.diagLog("Recruiter view test hook started");
        this.currentRecruiter = this.mockRecruiters[0];
        if (!this.currentRecruiter.unlockedColleges) {
          this.currentRecruiter.unlockedColleges = {};
        }
        this.currentRecruiter.unlockedColleges['VNIT Nagpur'] = true;
        localStorage.setItem('currentRecruiterId', this.currentRecruiter.id);
        this.selectedRecruiterCollegeName = null;
        window.diagLog(`Logging in recruiter with VNIT Nagpur unlocked: ${this.currentRecruiter ? this.currentRecruiter.name : 'NONE'}`);
        this.showView('recruiter');
      }

      if (urlParamsTest.get('test_recruiter_relogin') === 'true') {
        window.diagLog("Recruiter relogin test hook started");

        // 1. Log in recruiter
        this.showView('recruiter');
        this.currentRecruiter = this.mockRecruiters[0];
        localStorage.setItem('currentRecruiterId', this.currentRecruiter.id);
        this.selectedRecruiterCollegeName = null;
        this.initRecruiterPortal();

        // 2. Perform checkout callback logic directly
        if (!this.currentRecruiter.unlockedColleges) {
          this.currentRecruiter.unlockedColleges = {};
        }
        this.currentRecruiter.unlockedColleges['VNIT Nagpur'] = true;

        // Persist to database array & localStorage
        const idx = this.mockRecruiters.findIndex(r => r.id === this.currentRecruiter.id);
        if (idx >= 0) {
          this.mockRecruiters[idx].unlockedColleges = this.currentRecruiter.unlockedColleges;
          localStorage.setItem('mockRecruiters', JSON.stringify(this.mockRecruiters));
          window.diagLog(`Saved updated mockRecruiters database`);
        }

        // 3. Log out recruiter
        this.logoutRecruiter();

        // 4. Log back in recruiter via loginRecruiter()
        const select = document.getElementById('login-recruiter-select');
        if (select) {
          select.value = 'REC-GGL';
          this.loginRecruiter();
        }
      }
    } catch (err) {
      console.error("CRITICAL APPINIT ERROR:", err);
      const errorDiv = document.createElement('div');
      errorDiv.style.position = 'fixed';
      errorDiv.style.top = '0';
      errorDiv.style.left = '0';
      errorDiv.style.width = '100vw';
      errorDiv.style.height = '100vh';
      errorDiv.style.background = 'red';
      errorDiv.style.color = 'white';
      errorDiv.style.zIndex = '999999';
      errorDiv.style.padding = '50px';
      errorDiv.style.fontSize = '24px';
      errorDiv.style.fontFamily = 'monospace';
      errorDiv.innerText = "CRITICAL INIT ERROR: " + err.message + "\nStack: " + err.stack;
      document.body.appendChild(errorDiv);
    }
  }

  // Seed initial data based on PRD requirements
  loadOrCreateDatabase() {
    const stored = localStorage.getItem('ab_students_db');
    let needsSeeding = false;
    if (stored) {
      try {
        this.mockStudents = JSON.parse(stored);
      } catch (e) {
        this.mockStudents = [];
      }
      if (!Array.isArray(this.mockStudents) || this.mockStudents.length === 0) {
        needsSeeding = true;
      } else {
        // Migrate existing records to include verified resume and transcript files
        this.mockStudents.forEach(student => {
          if (student) {
            if (!student.skills) {
              student.skills = {};
            }
            if (student.resumeFileName === undefined && student.name) {
              student.resumeFileName = `${student.name.replace(/\s+/g, '_')}_Resume.pdf`;
              student.cgpaFileName = `${student.name.replace(/\s+/g, '_')}_Transcript.pdf`;
              student.cgpaVerified = true;
              student.resumeVerified = true;
            }
          }
        });
        this.saveToLocalStorage();
      }
    } else {
      needsSeeding = true;
    }

    if (needsSeeding) {
      this.mockStudents = [
        {
          id: "2023CSE052",
          name: "Aman Sharma",
          branch: "CSE",
          college: "VNIT Nagpur",
          email: "aman.sharma@vnit.edu",
          cgpa: 8.45,
          resumeFileName: "Aman_Sharma_Resume.pdf",
          cgpaFileName: "Aman_Sharma_Transcript.pdf",
          cgpaVerified: true,
          resumeVerified: true,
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
          resumeFileName: "Rohan_Deshmukh_Resume.pdf",
          cgpaFileName: "Rohan_Deshmukh_Transcript.pdf",
          cgpaVerified: true,
          resumeVerified: true,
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
          resumeFileName: "Priya_Patel_Resume.pdf",
          cgpaFileName: "Priya_Patel_Transcript.pdf",
          cgpaVerified: true,
          resumeVerified: true,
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
          resumeFileName: "Vikram_Rao_Resume.pdf",
          cgpaFileName: "Vikram_Rao_Transcript.pdf",
          cgpaVerified: true,
          resumeVerified: true,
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
    if (savedRecruiters && JSON.parse(savedRecruiters).length > 0) {
      this.mockRecruiters = JSON.parse(savedRecruiters);
    } else {
      this.mockRecruiters = [
        { id: 'REC-GGL', name: 'Google India', focus: 'CSE', email: 'campus@google.com', unlockedColleges: {}, seasonPassActive: false },
        { id: 'REC-LNT', name: 'L&T Construction', focus: 'Civil', email: 'hiring@lntech.com', unlockedColleges: {}, seasonPassActive: false },
        { id: 'REC-MSF', name: 'Microsoft Campus Hiring', focus: 'CSE', email: 'careers@microsoft.com', unlockedColleges: {}, seasonPassActive: false },
        { id: 'REC-TCE', name: 'Tata Consulting Engineers', focus: 'Civil', email: 'talents@tce.co.in', unlockedColleges: {}, seasonPassActive: false }
      ];
      localStorage.setItem('mockRecruiters', JSON.stringify(this.mockRecruiters));
    }

    // Seed colleges
    const savedColleges = localStorage.getItem('mockColleges');
    if (savedColleges && JSON.parse(savedColleges).length > 0) {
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

    // Show/hide header signup/login button depending on landing view
    const headerAuthBtn = document.getElementById('header-auth-btn');
    if (headerAuthBtn) {
      headerAuthBtn.style.display = (viewName === 'landing') ? 'block' : 'none';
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
    if (tabName === 'plans') {
      const plansItem = document.getElementById('student-menu-plans');
      if (plansItem) plansItem.classList.add('active');
      this.renderStudentPlans();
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

    const verifiedCount = Object.keys(student.skills || {}).filter(k => student.skills[k] && student.skills[k].verified && student.skills[k].testLogs).length;
    const verifiedCountEl = document.getElementById('profile-card-verified-count');
    if (verifiedCountEl) verifiedCountEl.innerText = verifiedCount;

    // Sync sharing consent toggle on load
    const toggle = document.getElementById('student-consent-toggle');
    const label = document.getElementById('consent-status-label');
    if (toggle && label) {
      const consent = (student.skills && student.skills.python) ? student.skills.python.consent : true;
      toggle.checked = consent;
      label.innerText = consent ? "ON" : "OFF";
      label.className = consent ? "badge badge-green" : "badge badge-muted";
    }

    // Sync profile document upload statuses
    const resumeStatus = document.getElementById('profile-resume-status');
    const resumeBadge = document.getElementById('profile-resume-badge');
    if (resumeStatus) {
      if (student.resumeFileName) {
        resumeStatus.innerHTML = `
          <a href="#" class="uploaded-link-text evidence-clickable-link" style="font-size: 12px;" onclick="event.preventDefault(); app.previewDocument('${student.resumeFileName.replace(/'/g, "\\'")}', '${student.id}_resume')">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 4px; display: inline-block; vertical-align: middle;"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            ${student.resumeFileName}
          </a>
        `;
        if (resumeBadge) {
          resumeBadge.innerText = "Verified";
          resumeBadge.className = "badge badge-green";
        }
      } else {
        resumeStatus.innerHTML = `<span>No file uploaded</span>`;
        if (resumeBadge) {
          resumeBadge.innerText = "Not Uploaded";
          resumeBadge.className = "badge badge-muted";
        }
      }
    }

    const cgpaStatus = document.getElementById('profile-cgpa-status');
    const cgpaBadge = document.getElementById('profile-cgpa-badge');
    if (cgpaStatus) {
      if (student.cgpaFileName) {
        cgpaStatus.innerHTML = `
          <a href="#" class="uploaded-link-text evidence-clickable-link" style="font-size: 12px;" onclick="event.preventDefault(); app.previewDocument('${student.cgpaFileName.replace(/'/g, "\\'")}', '${student.id}_cgpa')">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 4px; display: inline-block; vertical-align: middle;"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            ${student.cgpaFileName}
          </a>
        `;
        if (cgpaBadge) {
          cgpaBadge.innerText = "Verified";
          cgpaBadge.className = "badge badge-green";
        }
      } else {
        cgpaStatus.innerHTML = `<span>No file uploaded</span>`;
        if (cgpaBadge) {
          cgpaBadge.innerText = "Not Uploaded";
          cgpaBadge.className = "badge badge-muted";
        }
      }
    }

    // Reset file inputs and hide ocr console
    const resumeFileInput = document.getElementById('profile-resume-file');
    const cgpaFileInput = document.getElementById('profile-cgpa-file');
    if (resumeFileInput) resumeFileInput.value = '';
    if (cgpaFileInput) cgpaFileInput.value = '';

    const ocrConsole = document.getElementById('profile-ocr-console');
    if (ocrConsole) ocrConsole.style.display = 'none';

    this.onStudentBranchChange();
    this.renderStudentPlans();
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
      Object.keys(student.skills || {}).forEach(key => {
        if (student.skills[key]) {
          student.skills[key].consent = consent;
        }
      });
      this.saveToLocalStorage();
    }
  }

  handleProfileFileChange(type) {
    const fileInput = document.getElementById(`profile-${type}-file`);
    const statusDiv = document.getElementById(`profile-${type}-status`);
    const badge = document.getElementById(`profile-${type}-badge`);

    if (!fileInput || !fileInput.files || fileInput.files.length === 0) return;

    const file = fileInput.files[0];

    if (!this.pendingProfileFiles) {
      this.pendingProfileFiles = {};
    }

    if (this.pendingProfileFiles[type] && this.pendingProfileFiles[type].previewUrl) {
      URL.revokeObjectURL(this.pendingProfileFiles[type].previewUrl);
    }

    const previewUrl = URL.createObjectURL(file);
    this.pendingProfileFiles[type] = {
      name: file.name,
      file: file,
      previewUrl: previewUrl
    };

    if (statusDiv) {
      statusDiv.innerHTML = `
        <span style="color: var(--accent-cyan); font-weight: 500;">📄 ${file.name} (${(file.size / 1024).toFixed(1)} KB)</span>
        <span style="color: var(--text-muted); font-size: 10px;">Pending save & OCR scan</span>
      `;
    }
    if (badge) {
      badge.innerText = "Loaded";
      badge.className = "badge badge-amber";
    }
  }

  saveStudentProfile() {
    const nameInput = document.getElementById('profile-name');
    const idInput = document.getElementById('profile-id');
    const branchInput = document.getElementById('profile-branch');
    const cgpaInput = document.getElementById('profile-cgpa');
    const emailInput = document.getElementById('profile-email');
    const saveBtn = document.querySelector('button[onclick="app.saveStudentProfile()"]');

    if (!nameInput || !idInput || !branchInput || !cgpaInput || !emailInput) return;

    const name = nameInput.value.trim();
    const id = idInput.value.trim();
    const branch = branchInput.value;
    const cgpa = parseFloat(cgpaInput.value);
    const email = emailInput.value.trim();

    if (!name || !id || !email || isNaN(cgpa)) {
      alert("Please fill in all profile fields.");
      return;
    }

    const student = this.currentStudent || this.mockStudents[0];
    const hasNewResume = this.pendingProfileFiles && this.pendingProfileFiles.resume;
    const hasNewCgpa = this.pendingProfileFiles && this.pendingProfileFiles.cgpa;

    if (!hasNewResume && !hasNewCgpa) {
      this.completeProfileSave(name, id, branch, cgpa, email);
      return;
    }

    const consoleEl = document.getElementById('profile-ocr-console');
    if (consoleEl) {
      consoleEl.style.display = 'block';
      consoleEl.innerHTML = `
        <div class="scanner-line"></div>
        <p>> Initiating OCR Document Parsing Engine for student validation...</p>
      `;
    }

    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.innerText = "Verifying Docs via OCR...";
    }

    const logs = [];
    let resumeName = hasNewResume ? this.pendingProfileFiles.resume.name : student.resumeFileName;
    let cgpaName = hasNewCgpa ? this.pendingProfileFiles.cgpa.name : student.cgpaFileName;

    logs.push(`> Ingesting uploaded documents...`);
    if (hasNewResume) logs.push(`> Ingested Resume: "${resumeName}"`);
    if (hasNewCgpa) logs.push(`> Ingested CGPA Transcript: "${cgpaName}"`);

    logs.push(`> Running layout parsing & text layer extraction...`);

    let validationFailed = false;
    let failReason = "";

    // Validate Resume PDF
    if (hasNewResume) {
      const fileLower = resumeName.toLowerCase();
      const otherStudents = this.mockStudents.filter(s => s.id !== student.id);
      const foundMismatch = otherStudents.find(s => {
        const parts = s.name.split(' ');
        return parts.some(part => part && fileLower.includes(part.toLowerCase()));
      });
      const hasMismatchTerm = fileLower.includes('mismatch') || fileLower.includes('fake') || fileLower.includes('other');

      if (foundMismatch || hasMismatchTerm) {
        const extractedName = foundMismatch ? foundMismatch.name : "Unknown Candidate";
        logs.push(`> Extracted candidate name from Resume: "${extractedName}"`);
        logs.push(`> [ERROR] Name Mismatch on Resume! Document belongs to "${extractedName}", but profile name is "${name}".`);
        validationFailed = true;
        failReason = `Resume owner name ("${extractedName}") does not match profile name ("${name}").`;
      } else {
        logs.push(`> Extracted candidate name from Resume: "${name}"`);
        logs.push(`> [SUCCESS] Resume owner matches profile.`);
      }
    }

    // Validate CGPA Transcript PDF
    if (hasNewCgpa && !validationFailed) {
      const fileLower = cgpaName.toLowerCase();
      const otherStudents = this.mockStudents.filter(s => s.id !== student.id);
      const foundMismatch = otherStudents.find(s => {
        const parts = s.name.split(' ');
        return parts.some(part => part && fileLower.includes(part.toLowerCase()));
      });
      const hasMismatchTerm = fileLower.includes('mismatch') || fileLower.includes('fake') || fileLower.includes('other');

      if (foundMismatch || hasMismatchTerm) {
        const extractedName = foundMismatch ? foundMismatch.name : "Unknown Candidate";
        logs.push(`> Extracted student name from Transcript: "${extractedName}"`);
        logs.push(`> [ERROR] Name Mismatch on Transcript! Document belongs to "${extractedName}", but profile name is "${name}".`);
        validationFailed = true;
        failReason = `Transcript document owner ("${extractedName}") does not match profile name ("${name}").`;
      } else {
        logs.push(`> Extracted student name from Transcript: "${name}"`);
        logs.push(`> [SUCCESS] Transcript owner matches profile.`);

        logs.push(`> Locating Cumulative Grade Point Average (CGPA) field...`);

        // Extract numbers from filename (e.g. 8.45 or 7.9)
        const numRegex = /(\d+\.\d+)/;
        const match = cgpaName.match(numRegex);
        let docCgpa = cgpa;

        if (match) {
          docCgpa = parseFloat(match[1]);
        } else if (fileLower.includes('mismatch') || fileLower.includes('wrong')) {
          docCgpa = cgpa - 1.0;
        }

        logs.push(`> Extracted CGPA from transcript PDF: "${docCgpa.toFixed(2)}"`);
        logs.push(`> Comparing document CGPA with entered profile value "${cgpa.toFixed(2)}"...`);

        if (Math.abs(docCgpa - cgpa) > 0.01) {
          logs.push(`> [ERROR] CGPA Mismatch! Transcript value is "${docCgpa.toFixed(2)}", but profile value entered is "${cgpa.toFixed(2)}".`);
          validationFailed = true;
          failReason = `Entered CGPA (${cgpa.toFixed(2)}) does not match transcript CGPA (${docCgpa.toFixed(2)}).`;
        } else {
          logs.push(`> [SUCCESS] Transcript CGPA matches profile input.`);
        }
      }
    }

    if (!validationFailed) {
      logs.push(`> Verifying university stamp and digital integrity signature...`);
      logs.push(`> VNIT Registrar encryption certificate verified. Integrity: compliant.`);
      logs.push(`> OCR validation checks passed! Saving profile updates.`);
    }

    let logIdx = 0;
    const interval = setInterval(() => {
      if (logIdx < logs.length) {
        const p = document.createElement('p');
        p.innerText = logs[logIdx];
        if (logs[logIdx].includes('[ERROR]')) {
          p.style.color = '#ef4444';
          p.style.fontWeight = 'bold';
        } else if (logs[logIdx].includes('[SUCCESS]')) {
          p.style.color = '#10b981';
          p.style.fontWeight = 'bold';
        }
        consoleEl.appendChild(p);
        consoleEl.scrollTop = consoleEl.scrollHeight;
        logIdx++;
      } else {
        clearInterval(interval);

        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.innerText = "Save Profile Updates & Verify";
        }

        if (validationFailed) {
          alert(`OCR Profile Validation Failed:\n\n${failReason}\n\nPlease ensure your uploaded PDF transcript belongs to you and matches your entered CGPA value.`);
          const errP = document.createElement('p');
          errP.innerText = `> [STATUS] Verification failed. Changes not saved.`;
          errP.style.color = '#ef4444';
          consoleEl.appendChild(errP);
        } else {
          const successP = document.createElement('p');
          successP.innerText = `> [STATUS] Profile updates verified and database synchronized!`;
          successP.style.color = '#10b981';
          successP.style.fontWeight = 'bold';
          consoleEl.appendChild(successP);

          if (hasNewResume) {
            student.resumeFileName = resumeName;
            student.resumeVerified = true;
            this.filePreviewUrls[student.id + "_resume"] = this.pendingProfileFiles.resume.previewUrl;
          }
          if (hasNewCgpa) {
            student.cgpaFileName = cgpaName;
            student.cgpaVerified = true;
            this.filePreviewUrls[student.id + "_cgpa"] = this.pendingProfileFiles.cgpa.previewUrl;
          }

          this.completeProfileSave(name, id, branch, cgpa, email);
          this.pendingProfileFiles = null;

          // Wait 1.2s and refresh tab
          setTimeout(() => {
            this.loadStudentProfile();
          }, 1200);
        }
      }
    }, 150);
  }

  completeProfileSave(name, id, branch, cgpa, email) {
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
    const verifiedCount = Object.keys(student.skills || {}).filter(k => student.skills[k] && student.skills[k].verified && student.skills[k].testLogs).length;
    const verifiedCountEl = document.getElementById('profile-card-verified-count');
    if (verifiedCountEl) verifiedCountEl.innerText = verifiedCount;

    // Render tables and scorecard list to reflect updates
    this.renderStudentScorecard();
    this.renderCandidateTable();

    alert("Profile saved successfully!");
    this.backToProfileMain();
  }

  // Interactive Live Demo Scanner (Landing Page)
  switchDemoDomain(domain) {
    const tabCse = document.getElementById('demo-tab-cse');
    const tabCivil = document.getElementById('demo-tab-civil');
    const label = document.getElementById('demo-input-label');
    const input = document.getElementById('demo-repo-input');
    const btn = document.getElementById('demo-scan-btn');
    const readyMsg = document.getElementById('demo-scanner-ready-msg');

    if (!tabCse || !tabCivil || !label || !input || !btn || !readyMsg) return;

    if (domain === 'cse') {
      tabCse.className = 'btn btn-primary';
      tabCivil.className = 'btn btn-outline';
      tabCivil.style.borderColor = 'transparent';

      label.innerText = 'Mock GitHub Repository URL';
      input.value = 'github.com/vnit-student/python-churn-model';
      btn.innerText = 'Scan Repository';
      readyMsg.innerText = '> Ready. Enter repository URL and click Scan...';
    } else {
      tabCse.className = 'btn btn-outline';
      tabCse.style.borderColor = 'transparent';
      tabCivil.className = 'btn btn-primary';

      label.innerText = 'Mock AutoCAD / Structural File Link';
      input.value = 'autocad-server/priyap/bridge-detailing.dwg';
      btn.innerText = 'Scan AutoCAD Design';
      readyMsg.innerText = '> Ready. Enter AutoCAD / structural file path and click Scan...';
    }

    // Clear console output
    const consoleEl = document.getElementById('demo-scanner-output');
    if (consoleEl) {
      const lineEl = document.getElementById('demo-scanner-line');
      consoleEl.innerHTML = '';
      if (lineEl) {
        lineEl.style.display = 'none';
        consoleEl.appendChild(lineEl);
      }
      consoleEl.appendChild(readyMsg);
    }
  }

  runDemoScanner() {
    const input = document.getElementById('demo-repo-input').value;
    const consoleEl = document.getElementById('demo-scanner-output');
    const lineEl = document.getElementById('demo-scanner-line');

    const isCse = document.getElementById('demo-tab-cse').classList.contains('btn-primary');

    if (!input) {
      alert("Please enter a mock path or link first.");
      return;
    }

    lineEl.style.display = 'block';
    consoleEl.innerHTML = '';
    consoleEl.appendChild(lineEl);

    let logs = [];
    if (isCse) {
      logs = [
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
    } else {
      logs = [
        `> Connecting to drawing host: ${input}...`,
        "> Connection success. Retrieving drawing database vectors...",
        "> Analysis: 24 active AutoCAD block layers parsed.",
        "> Design verification: Structural detailing matches reinforcement loads.",
        "> Compliance evaluation: Deflection tolerances conform to IS-456 guidelines.",
        "> Layer nomenclature check: Beam-Details, Reinforcement-Layer validated.",
        "> Plotted elements complexity check complete.",
        "> Scan complete! Verified Design Evidence Score: 8.4 / 10"
      ];
    }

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
      if (skill.domain === 'civil') {
        btn.className = 'skill-pill-btn';
        btn.style.opacity = '0.6';
        btn.style.cursor = 'not-allowed';
        btn.innerHTML = `${skill.name} <span class="badge badge-muted" style="font-size: 8px; padding: 1px 4px; margin-left: 6px; pointer-events: none;">Coming Soon</span>`;
      } else {
        btn.className = 'skill-pill-btn';
        btn.innerText = `+ ${skill.name}`;
        btn.onclick = () => this.proposeRegisterSkill(skill.key);
      }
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

    const isCse = skillObj.domain === 'cse';
    const t1DescText = document.getElementById('t1-description-text');
    if (t1DescText) {
      if (isCse) {
        t1DescText.innerText = "Complexity, git commit history, and AST structural integrity analysis of uploaded project repositories.";
      } else {
        t1DescText.innerText = "Layer structures, load distributions, coordinate constraints, and vector design complexity analysis of uploaded CAD drawings & structural models.";
      }
    }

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
          <div style="display: flex; align-items: center; gap: 8px;">
            <span class="badge badge-muted" style="background: rgba(239, 68, 68, 0.1); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.2);">Skipped</span>
            <button class="btn-evidence-remove" onclick="app.removeEvidenceFromSkill('${skillKey}')" title="Remove & Re-upload Evidence">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
              <span>Remove</span>
            </button>
          </div>
        </div>
      `;

      t1Workarea.innerHTML = `
        <div class="scanner-container" style="height: 110px; border-left: 2px solid #ef4444; padding-left: 12px; display: flex; flex-direction: column; justify-content: center;">
          <p style="color: #ef4444; font-weight: 700; margin-bottom: 4px;"> Stage 1 Evidence verification skipped by student.</p>
          <p style="color: var(--text-secondary); margin-bottom: 4px;"> Test 1 Score set to 0.0/10.</p>
          <p style="color: var(--text-muted);"> Proceeding directly to proctored Stage 2 test.</p>
        </div>
      `;
    } else if (skill.repoUrl) {
      // Show the URL/file evidence link — clickable
      const repoUrlDisplay = skill.repoUrl.includes('file(s)') ? skill.repoUrl : skill.repoUrl;
      const isRealUrl = repoUrlDisplay.includes('github.com') || repoUrlDisplay.includes('drive.google.com') || repoUrlDisplay.includes('http');
      let linksHtml = `
        <div class="uploaded-link-item">
          <a href="${isRealUrl ? (repoUrlDisplay.startsWith('http') ? repoUrlDisplay : 'https://' + repoUrlDisplay) : '#'}" 
             target="_blank" 
             class="uploaded-link-text evidence-clickable-link" 
             ${isRealUrl ? '' : 'onclick="event.preventDefault()"'}
             title="${isRealUrl ? 'Click to open in new tab' : repoUrlDisplay}">
             <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink: 0;"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
             ${repoUrlDisplay}
          </a>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span class="badge badge-green">Scanned</span>
            <button class="btn-evidence-remove" onclick="app.removeEvidenceFromSkill('${skillKey}')" title="Remove Evidence & Reset Scores">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
              <span>Remove</span>
            </button>
          </div>
        </div>
      `;

      // Show uploaded file names with clickable preview links
      if (skill.uploadedFiles && skill.uploadedFiles.length > 0) {
        linksHtml += skill.uploadedFiles.map(fname => {
          const ext = fname.split('.').pop().toUpperCase();
          return `
            <div class="uploaded-link-item evidence-file-row" style="margin-top: 6px; cursor: pointer;" onclick="app.previewDocument('${fname.replace(/'/g, "\\'")}', '${skillKey}')">
              <div style="display: flex; align-items: center; gap: 6px;">
                <span class="evidence-file-ext-badge">${ext}</span>
                <span class="uploaded-link-text evidence-clickable-link" style="font-size: 12px;">${fname}</span>
              </div>
              <div style="display: flex; align-items: center; gap: 6px;">
                <span class="badge badge-blue" style="font-size: 9px; padding: 1px 6px;">Click to View</span>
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
      } else if (!student.pricingPlan) {
        // Render Select Plan Gate
        t2ContentArea.innerHTML = `
          <div class="card" style="padding: 20px; background: rgba(239, 68, 68, 0.03); border: 1px solid rgba(239, 68, 68, 0.3); text-align: center;">
            <p style="color: var(--text-secondary); font-size: 13px; margin-bottom: 12px;">Please select a pricing plan to enable calibrated skill testing (Test 2).</p>
            <button class="btn btn-primary" style="font-size: 12px; padding: 8px 16px;" onclick="app.showStudentTab('plans')">Select Pricing Plan</button>
          </div>
        `;
      } else if (student.pricingPlan === 'paypertest' && !skill.test2Paid) {
        // Render Pay-Per-Test Gate
        t2ContentArea.innerHTML = `
          <div class="card" style="padding: 20px; background: rgba(59, 130, 246, 0.03); border: 1px solid var(--accent-blue); text-align: left;">
            <h4 style="font-size: 15px; font-weight: 700; margin-bottom: 8px; color: var(--accent-cyan); display: flex; align-items: center; gap: 6px;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              Calibrated Assessment Payment Gate
            </h4>
            <p style="color: var(--text-secondary); font-size: 12.5px; line-height: 1.4; margin-bottom: 12px;">
              Your pricing model is set to <strong>Pay-Per-Test</strong>. Unlock this calibrated skill verification test for <strong>₹XX per attempt (TBD)</strong>.
            </p>
            <button class="btn btn-primary" style="background: var(--blue-gradient); font-size: 13px; padding: 8px 16px; width: 100%;" onclick="app.checkoutPayPerTest('${skillKey}')">Unlock Test 2 (₹XX TBD)</button>
          </div>
        `;
      } else {
        // Can take Test 2
        t2ContentArea.innerHTML = `
          <div class="card" style="padding: 16px; background: rgba(16, 185, 129, 0.03); text-align: center; border: 1px dashed var(--accent-green);">
            <div class="badge badge-green" style="margin-bottom: 8px; font-size: 11px; padding: 4px 10px;">Payment Active (Access Granted)</div>
            <p style="color: var(--text-secondary); font-size: 13px; margin-bottom: 12px;">Evidence scan verified. Take your proctored calibrated test to complete the verification pipeline.</p>
            <button class="btn btn-primary" style="background: var(--green-gradient); font-size: 13px; padding: 8px 16px;" onclick="app.startProcessTestFromDetail()">Take Test 2 (Proctored 1-3 Hr Test)</button>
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
    const skillObj = this.allAvailableSkills.find(s => s.key === skillKey) || { name: skillKey.toUpperCase(), domain: 'cse' };
    const isCse = skillObj.domain === 'cse';

    if (input) {
      logs.push(isCse ? `> Parsing source trees and project configuration logs...` : `> Retrieving drawing layers and vector reference paths...`);
    }
    logs.push(`> Checking plagiarism database index keys...`);
    if (isCse) {
      logs.push(`> 100% Unique AST code structure verified.`);
      logs.push(`> Complexity profiling: Calculating code depth and control flow scope...`);
    } else {
      logs.push(`> 100% Original design layers verified.`);
      logs.push(`> Complexity profiling: Calculating deflection tolerances and structural joint coordinates...`);
    }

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

          // Store file names and preview URLs for display
          if (hasFiles) {
            student.skills[skillKey].uploadedFiles = fileNames;
            // Persist blob preview URLs so files remain clickable
            this.filePreviewUrls[skillKey] = this.pendingEvidenceFiles.map(f => ({
              name: f.name,
              url: f.previewUrl,
              size: f.size,
              type: f.type
            }));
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

  // Remove evidence from a skill — resets T1 score, T2 data, and combined score
  removeEvidenceFromSkill(skillKey) {
    const student = this.currentStudent || this.mockStudents[0];
    const skill = student.skills[skillKey];
    if (!skill) return;

    const skillObj = this.allAvailableSkills.find(s => s.key === skillKey) || { name: skillKey.toUpperCase() };

    if (!confirm(`Remove evidence for "${skillObj.name}"?\n\nThis will reset your Test 1 score to 0 and clear any Test 2 results. You can re-upload new evidence afterwards.`)) {
      return;
    }

    // Reset evidence data
    skill.repoUrl = '';
    skill.evidenceScore = 0;
    skill.evidenceStatus = 'PENDING';
    skill.scanLogs = [];
    skill.uploadedFiles = null;

    // Reset Test 2 data since evidence changed
    skill.testScore = 0;
    skill.testLogs = null;
    skill.test2Paid = false;
    skill.verified = false;
    skill.combinedScore = 0;
    skill.unlocked = false;

    // Clear any stored file preview URLs
    if (this.filePreviewUrls[skillKey]) {
      this.filePreviewUrls[skillKey].forEach(entry => {
        if (entry.url) URL.revokeObjectURL(entry.url);
      });
      delete this.filePreviewUrls[skillKey];
    }

    this.saveToLocalStorage();
    this.renderCandidateTable();
    this.renderMySkills();
    this.renderStudentScorecard();

    // Refresh the detail page
    this.openSkillDetailPage(skillKey);
  }

  // Interactive Document Preview controls — directly opens in new window/tab
  previewDocument(fileName, skillKey) {
    const ext = fileName.split('.').pop().toLowerCase();

    // Try to find the active blob URL from the current session
    const storedUrls = this.filePreviewUrls[skillKey] || [];
    const previewEntry = storedUrls.find(u => u.name === fileName);
    let activeUrl = previewEntry ? previewEntry.url : null;

    // If no active blob URL exists (session expired/mock data/refresh), generate a simulated document page
    if (!activeUrl) {
      const skillObj = this.allAvailableSkills.find(s => s.key === skillKey) || { name: skillKey.toUpperCase(), domain: 'cse' };
      const isCse = skillObj.domain === 'cse';
      let documentTitle = fileName;
      let bodyHtml = '';

      if (skillKey.endsWith('_resume') || skillKey.endsWith('_cgpa')) {
        const studentId = skillKey.split('_')[0];
        const student = this.mockStudents.find(s => s.id === studentId) || this.currentStudent || this.mockStudents[0];
        const isResume = skillKey.endsWith('_resume');

        if (isResume) {
          bodyHtml = `
            <div class="pdf-container" style="line-height: 1.5; color: #e2e8f0;">
              <div class="pdf-header" style="border-bottom: 2px solid #3b82f6; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center;">
                <span style="font-size: 24px; font-weight: 800; color: #fff;">${student.name}</span>
                <span style="color: #64748b; font-size: 11px;">VNIT Campus Placement Pool</span>
              </div>
              <div class="stamp-badge" style="background: rgba(16, 185, 129, 0.15); border: 1px solid rgba(16, 185, 129, 0.3); color: #10b981; font-weight: bold; margin-bottom: 16px;">✔️ VERIFIED STUDENT RESUME</div>
              
              <div style="margin-bottom: 16px; font-size: 13px; color: #94a3b8; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 12px;">
                <strong>Email:</strong> ${student.email} | <strong>Branch:</strong> ${student.branch} Engineering | <strong>CGPA:</strong> ${student.cgpa.toFixed(2)}
              </div>
              
              <h2 style="font-size: 14px; text-transform: uppercase; color: #3b82f6; margin-top: 20px; border-left: 3px solid #3b82f6; padding-left: 8px; margin-bottom: 8px;">Education</h2>
              <p style="margin-top: 0; margin-bottom: 16px; font-size: 13px; color: #cbd5e1;"><strong>Visvesvaraya National Institute of Technology (VNIT), Nagpur</strong><br>
              Bachelor of Technology (B.Tech), CGPA: ${student.cgpa.toFixed(2)}</p>
              
              <h2 style="font-size: 14px; text-transform: uppercase; color: #3b82f6; margin-top: 20px; border-left: 3px solid #3b82f6; padding-left: 8px; margin-bottom: 8px;">Technical Projects</h2>
              <p style="margin-top: 0; margin-bottom: 16px; font-size: 13px; color: #cbd5e1;"><strong>Authenticated Skill Projects</strong><br>
              Completed verified skill-trace tests on Verdict for matching codebases. Validated O(log N) runtime execution benchmarks and design compliance metrics.</p>
              
              <h2 style="font-size: 14px; text-transform: uppercase; color: #3b82f6; margin-top: 20px; border-left: 3px solid #3b82f6; padding-left: 8px; margin-bottom: 8px;">Skills Roster</h2>
              <p style="margin-top: 0; margin-bottom: 16px; font-size: 13px; color: #cbd5e1;">${Object.keys(student.skills || {}).map(k => k.toUpperCase()).join(', ')}</p>
              
              <div class="footer-msg" style="margin-top: 40px; border-top: 1px dashed rgba(255,255,255,0.08); padding-top: 16px;">[Verified original document secure signature: SHA256-${student.id.toLowerCase()}-resume-ok]</div>
            </div>
          `;
        } else {
          bodyHtml = `
            <div class="pdf-container" style="line-height: 1.6; color: #cbd5e1; border-top: 6px solid #eab308;">
              <div style="text-align: center; margin-bottom: 24px; padding-bottom: 12px; border-bottom: 2px dashed rgba(255,255,255,0.1);">
                <div style="font-size: 18px; font-weight: 800; color: #fff; letter-spacing: 1px;">VISVESVARAYA NATIONAL INSTITUTE OF TECHNOLOGY, NAGPUR</div>
                <div style="font-size: 11px; color: #64748b; margin-top: 4px;">OFFICIAL ACADEMIC TRANSCRIPT RECORD</div>
              </div>
              <div class="stamp-badge" style="background: rgba(234, 179, 8, 0.15); border: 1px solid rgba(234, 179, 8, 0.3); color: #eab308; font-weight: bold; margin: 0 auto 20px auto; display: table;">✔️ OFFICIAL TRANSCRIPT VERIFIED</div>
              
              <table style="width: 100%; font-size: 12px; margin-bottom: 20px; color: #94a3b8; border-collapse: collapse;">
                <tr>
                  <td style="padding: 4px 0;"><strong>Candidate Name:</strong></td>
                  <td style="padding: 4px 0; color: #fff;">${student.name}</td>
                  <td style="padding: 4px 0;"><strong>Enrollment ID:</strong></td>
                  <td style="padding: 4px 0; color: #fff;">${student.id}</td>
                </tr>
                <tr>
                  <td style="padding: 4px 0;"><strong>Academic Branch:</strong></td>
                  <td style="padding: 4px 0; color: #fff;">${student.branch} Engineering</td>
                  <td style="padding: 4px 0;"><strong>University/College:</strong></td>
                  <td style="padding: 4px 0; color: #fff;">VNIT Nagpur</td>
                </tr>
              </table>
              
              <h2 style="font-size: 13px; text-transform: uppercase; color: #eab308; margin-top: 16px; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 4px; margin-bottom: 8px;">Academic Record Summary</h2>
              <table style="width: 100%; font-size: 12px; border-collapse: collapse; margin-top: 10px; margin-bottom: 20px; border: 1px solid rgba(255,255,255,0.08);">
                <thead>
                  <tr style="background: rgba(255,255,255,0.03); border-bottom: 1px solid rgba(255,255,255,0.08);">
                    <th style="padding: 8px; text-align: left;">Academic Term</th>
                    <th style="padding: 8px; text-align: left;">Verification Type</th>
                    <th style="padding: 8px; text-align: right;">Cumulative GPA</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style="border-bottom: 1px solid rgba(255,255,255,0.04);">
                    <td style="padding: 8px;">Semester I - VI (Completed)</td>
                    <td style="padding: 8px; color: #10b981;">OCR Verified Match</td>
                    <td style="padding: 8px; text-align: right; color: #fff; font-weight: bold;">${student.cgpa.toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
              
              <div style="margin-top: 24px; padding: 12px; border: 1px solid rgba(16, 185, 129, 0.2); background: rgba(16, 185, 129, 0.03); border-radius: 6px; font-size: 11px; color: #10b981;">
                <strong>OCR Compliance Check:</strong> Student's entered CGPA value of <strong>${student.cgpa.toFixed(2)}</strong> matches exactly with Visvesvaraya National Institute of Technology Registrar Database registers.
              </div>
              
              <div class="footer-msg" style="margin-top: 40px; display: flex; justify-content: space-between; align-items: center; border-top: 1px dashed rgba(255,255,255,0.08); padding-top: 16px;">
                <span>[Controller of Examinations Signature]</span>
                <span>SHA256-${student.id.toLowerCase()}-transcript-verified</span>
              </div>
            </div>
          `;
        }
      } else if (ext === 'pdf') {
        bodyHtml = `
          <div class="pdf-container">
            <div class="pdf-header">
              <span>TECHNICAL VERIFICATION REPORT: ${skillKey.toUpperCase()}</span>
              <span>CONFIDENTIAL</span>
            </div>
            <div class="stamp-badge">🛡️ AMBITIONBRIDGE SECURE SCAN PASSED</div>
            <h1>Verified Project Execution Trace</h1>
            <p class="meta">File Size: 1.2 MB | Scanned: July 2026 | Integrity Index: 100% Unique</p>
            
            <h2>1. PROJECT SCOPE & ARCHITECTURE</h2>
            <p>This report documents the structural integrity and design choices for the ${skillKey.toUpperCase()} project. 
            Static AST code profiling and complexity grading confirm that the implementation uses optimized, production-grade logic. 
            Boilerplate code checks verify zero matches with template libraries.</p>
            
            <h2>2. ALGORITHMIC EFFICIENCY</h2>
            <p>Execution trace evaluation maps out active coordinate layouts and complex loops. Algorithmic velocity aligns with professional standard O(log N) efficiency thresholds.</p>
            
            <div class="footer-msg">[Simulated Document Page 1 of 2. Verified original file available on college Superset registry.]</div>
          </div>
        `;
      } else if (['jpg', 'jpeg', 'png'].includes(ext)) {
        bodyHtml = `
          <div class="design-container">
            <div class="design-header">IMAGE FILE EVIDENCE: ${fileName}</div>
            <div class="stamp-badge">📐 ${isCse ? 'COMPLEX DESIGN PATTERN VERIFIED' : 'AUTOCAD DESIGN VERIFIED'}</div>
            <div class="blueprint-canvas">
              <div class="grid-overlay"></div>
              <div style="font-size: 72px;">📐</div>
              <div style="font-weight: bold; margin-top: 12px; color: #06b6d4;">${isCse ? 'System Architecture & Dataflow Diagram' : 'IS-456 Detailing Blueprint Layout'}</div>
              <div style="font-size: 11px; color: #64748b; margin-top: 4px;">${isCse ? 'Verified module structural blocks, data interfaces, and complexity profiles' : 'Verified block elements, coordinate layers, and reinforcement detailing'}</div>
            </div>
            <p class="footer-msg">[End of Image Preview. Plotted layers verified: deflection check mid-span compliances.]</p>
          </div>
        `;
      } else if (['py', 'js', 'c', 'cpp', 'java', 'sql', 'dwg', 'rvt', 'staad', 'etabs'].includes(ext)) {
        let codeContent = '';
        if (ext === 'py') {
          codeContent = `import sys\nimport pandas as pd\nimport numpy as np\n\ndef process_pipeline_data(source_path, chunk_size=2048):\n    """\n    Processes heavy input data in stream-based chunks.\n    Prevents memory leaks in high-throughput pipelines.\n    """\n    print(f"Connecting to data source: {source_path}")\n    try:\n        # Yielding chunk generators\n        for chunk in pd.read_csv(source_path, chunksize=chunk_size):\n            processed_chunk = clean_and_normalize(chunk)\n            yield processed_chunk\n    except Exception as e:\n        print(f"AST Pipeline parsing error: {e}", file=sys.stderr)\n\n# Verified SHA256 Signature Match: 96% Authenticity.`;
        } else if (ext === 'sql') {
          codeContent = `-- Verdict Verified SQL Index Optimization\nCREATE INDEX idx_student_skill_combined ON student_skills(student_id, skill_key, combined_score DESC);\n\nSELECT s.name, sk.skill_key, sk.combined_score\nFROM students s\nJOIN student_skills sk ON s.id = sk.student_id\nWHERE sk.skill_key = 'sql' AND sk.consent = 1\nORDER BY sk.combined_score DESC\nLIMIT 10;\n\n-- Database schema verified with IS compliance rules.`;
        } else if (['dwg', 'rvt', 'staad', 'etabs'].includes(ext)) {
          codeContent = `[STRUCTURE ANALYSIS LOG FILE: ${fileName}]\nBUILDING BASE VECTOR GRID: X=36, Y=12, Z=14\nNODE COMPLIANCE RATING: PASS (IS 456-2000 specifications)\n\nLOAD CASE 1: Dead load coefficient calculations complete.\nLOAD CASE 2: Wind load deflection factors verified (IS-875 Part 3).\n\nLOAD DETAILS:\n- Maximum Shear Force: 42.4 kN/m\n- Bending Moment limit: compliant at mid-span coordinate points.\n- Reinforcement layout verification check: compliant.`;
        } else {
          codeContent = `// Verified Source Code: ${fileName}\n\nfunction verifyIntegrity(candidateId, key) {\n  console.log("Analyzing file integrity index...");\n  // Code signature matching verified\n  return {\n    authenticityScore: 0.96,\n    plagiarismFound: false\n  };\n}`;
        }

        bodyHtml = `
          <div class="code-container">
            <div class="code-header">
              <span>SOURCE FILE PREVIEW: ${fileName}</span>
              <span>VERIFIED ORIGINAL</span>
            </div>
            <div class="stamp-badge" style="background: rgba(59,130,246,0.15); border: 1px solid rgba(59,130,246,0.3); color: #3b82f6;">💻 COMPLEXITY GRADE: 9.2/10</div>
            <pre class="code-viewport">${codeContent.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</pre>
            <p class="footer-msg">[Syntax checks complete. Structural definitions verified successfully.]</p>
          </div>
        `;
      } else {
        bodyHtml = `
          <div class="pdf-container">
            <div class="pdf-header">VERIFIED SKILL EVIDENCE DOCUMENT</div>
            <div class="stamp-badge">📄 SCAN SUCCESSFUL</div>
            <h1>${fileName}</h1>
            <p class="meta">Format: .${ext.toUpperCase()} | Verification Type: College Placements Audit</p>
            <p>This evidence sheet certifies authentic submission details verified by the placement coordination cell. 
            Our platform scanned this document alongside candidate profiles to generate calibrated technical scoring records.</p>
            <div class="footer-msg">[Simulated document viewer. Original hash verified on blockchain ledger.]</div>
          </div>
        `;
      }

      const mockHtmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Verdict Verified File: ${fileName}</title>
          <style>
            body {
              background-color: #080c14;
              color: #cbd5e1;
              font-family: 'Plus Jakarta Sans', -apple-system, sans-serif;
              padding: 40px 20px;
              margin: 0;
              display: flex;
              justify-content: center;
            }
            .pdf-container, .design-container, .code-container {
              background: #0f1626;
              border: 1px solid rgba(255,255,255,0.08);
              border-radius: 12px;
              padding: 40px;
              max-width: 700px;
              width: 100%;
              box-shadow: 0 20px 40px rgba(0,0,0,0.5);
              position: relative;
            }
            .download-btn {
              position: absolute;
              top: 24px;
              right: 24px;
              background: #3b82f6;
              color: #fff;
              border: none;
              padding: 6px 14px;
              border-radius: 6px;
              font-size: 11px;
              font-weight: 700;
              cursor: pointer;
              font-family: inherit;
              transition: background 0.2s;
            }
            .download-btn:hover {
              background: #2563eb;
            }
            .pdf-header, .code-header {
              display: flex;
              justify-content: space-between;
              font-size: 11px;
              color: #64748b;
              font-weight: 700;
              border-bottom: 1px solid rgba(255,255,255,0.08);
              padding-bottom: 12px;
              margin-bottom: 24px;
              padding-right: 120px; /* space for button */
            }
            .design-header {
              font-size: 11px;
              color: #64748b;
              font-weight: 700;
              border-bottom: 1px solid rgba(255,255,255,0.08);
              padding-bottom: 12px;
              margin-bottom: 24px;
              padding-right: 120px; /* space for button */
            }
            .stamp-badge {
              display: inline-block;
              background: rgba(6, 182, 212, 0.15);
              color: #06b6d4;
              border: 1px solid rgba(6, 182, 212, 0.3);
              padding: 4px 10px;
              border-radius: 4px;
              font-size: 10px;
              font-weight: 700;
              text-transform: uppercase;
              margin-bottom: 20px;
            }
            h1 {
              font-size: 22px;
              color: #f8fafc;
              margin-top: 0;
              margin-bottom: 8px;
            }
            .meta {
              font-size: 12px;
              color: #64748b;
              margin-bottom: 24px;
            }
            h2 {
              font-size: 14px;
              color: #f8fafc;
              margin-top: 24px;
              margin-bottom: 8px;
              border-left: 3px solid #06b6d4;
              padding-left: 8px;
            }
            p {
              font-size: 13px;
              line-height: 1.6;
              color: #94a3b8;
              margin-bottom: 16px;
            }
            .footer-msg {
              font-size: 11px;
              color: #64748b;
              text-align: center;
              margin-top: 40px;
              padding-top: 16px;
              border-top: 1px dashed rgba(255,255,255,0.08);
            }
            .blueprint-canvas {
              position: relative;
              background: #020617;
              border: 1px solid rgba(255,255,255,0.08);
              border-radius: 8px;
              height: 240px;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              margin-bottom: 20px;
            }
            .grid-overlay {
              position: absolute;
              inset: 0;
              background-image: linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px);
              background-size: 20px 20px;
            }
            .code-viewport {
              background: #020617;
              border: 1px solid rgba(255,255,255,0.08);
              border-radius: 6px;
              padding: 16px;
              font-size: 12px;
              color: #38bdf8;
              overflow-x: auto;
              text-shadow: 0 0 4px rgba(56, 189, 248, 0.1);
              white-space: pre-wrap;
              max-height: 380px;
            }
          </style>
        </head>
        <body>
          <div class="pdf-container">
            <button class="download-btn" onclick="alert('Original session file has expired. Simulated file download complete.')">Download Original</button>
            ${bodyHtml}
          </div>
        </body>
        </html>
      `;
      const blob = new Blob([mockHtmlContent], { type: 'text/html' });
      activeUrl = URL.createObjectURL(blob);
    }

    // Open in a new tab!
    window.open(activeUrl, '_blank');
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
    const student = this.currentStudent || this.mockStudents[0];

    document.getElementById('student-skill-detail-container').style.display = 'none';
    document.getElementById('student-test-wizard-container').style.display = 'block';
    document.getElementById('test-skill-name').innerText = skill.toUpperCase();

    // Show proctor redirect gate first, hide single test stage view
    document.getElementById('test-redirect-gate-view').style.display = 'block';
    document.getElementById('test-single-stage-view').style.display = 'none';

    const proctorNameEl = document.getElementById('proctor-name');
    if (proctorNameEl) proctorNameEl.innerText = student.name;
  }

  enterSecureEnvironment() {
    const gate = document.getElementById('test-redirect-gate-view');
    if (gate) gate.style.display = 'none';

    const singleStageView = document.getElementById('test-single-stage-view');
    if (singleStageView) singleStageView.style.display = 'block';

    const skill = this.activeDetailSkillKey;
    const skillObj = this.allAvailableSkills.find(s => s.key === skill);
    const isCse = skillObj ? skillObj.domain === 'cse' : true;

    const questionPrompt = document.getElementById('test-single-question-prompt');
    const answerInput = document.getElementById('test-single-answer-input');

    if (questionPrompt && answerInput) {
      if (isCse) {
        questionPrompt.innerText = "You are building a high-throughput data processing module. Explain how you plan to manage memory buffer sizes if the source tables exceed standard server RAM capacities. Focus on chunked streaming, iterator/generator patterns, and peak resource handling.";
        answerInput.placeholder = "Type your architectural solution... (e.g., Use generator yield loops, chunked pd.read_csv stream streams, dynamic garbage collection checks...)";
      } else {
        questionPrompt.innerText = "You are designing a structural steel truss frame. Outline your plan to distribute shear forces and verify load deflection compliance under variable wind load cases (IS-875 standard).";
        answerInput.placeholder = "Type your structural analysis approach... (e.g., Define dynamic joint coordinate arrays, compute bending moments at mid-spans, model load cases...)";
      }
    }
  }

  submitSingleStepTest() {
    const answerInput = document.getElementById('test-single-answer-input');
    const answer = answerInput ? answerInput.value.trim() : '';
    if (!answer || answer.length < 15) {
      alert("Please provide a detailed technical answer (minimum 15 characters).");
      return;
    }

    // Generate randomized/calibrated test score between 7.0 and 9.8
    const testGrade = parseFloat((7.0 + Math.random() * 2.8).toFixed(1));

    const skill = this.activeDetailSkillKey;
    const student = this.currentStudent || this.mockStudents[0];
    const skillData = student.skills[skill];
    const evidenceScore = (skillData && skillData.evidenceScore !== undefined) ? skillData.evidenceScore : 0.0;

    const combined = parseFloat(((evidenceScore * (100 - this.evidenceWeight) + testGrade * this.evidenceWeight) / 100).toFixed(1));

    // Update student skill record
    student.skills[skill] = {
      verified: true,
      evidenceScore: evidenceScore,
      testScore: testGrade,
      combinedScore: combined,
      repoUrl: (skillData && skillData.repoUrl) ? skillData.repoUrl : "github.com/vnit-student/custom-repo",
      unlocked: false,
      consent: document.getElementById('student-consent-toggle') ? document.getElementById('student-consent-toggle').checked : true,
      scanLogs: (skillData && skillData.scanLogs) ? skillData.scanLogs : ["Scanned successfully."],
      testLogs: {
        stage1Plan: answer,
        stage2Selection: "Single-Step Verification Completed",
        stage3Justification: "Authenticated in Verdict Secure Proctoring Sandbox"
      }
    };

    this.saveToLocalStorage();
    this.renderCandidateTable();
    this.renderStudentScorecard();

    alert(`Calibrated Skill Assessment Complete! Test 2 Score generated: ${testGrade}/10`);

    // Reset inputs and return to detail page
    document.getElementById('student-test-wizard-container').style.display = 'none';
    if (answerInput) answerInput.value = '';

    this.openSkillDetailPage(skill);
  }

  // Adjust combined weights in Founder Dev sandbox control
  adjustWeights(val) {
    this.evidenceWeight = parseInt(val);
    document.getElementById('weight-slider-val').innerText = `${100 - this.evidenceWeight} / ${this.evidenceWeight}`;
    document.getElementById('recruiter-weight-display').innerText = `${100 - this.evidenceWeight}% Evidence / ${this.evidenceWeight}% Test`;

    // Recompute all student Combined Scores dynamically in state
    this.mockStudents.forEach(student => {
      Object.keys(student.skills || {}).forEach(skillKey => {
        const skill = student.skills[skillKey];
        if (skill) {
          skill.combinedScore = parseFloat(((skill.evidenceScore * (100 - this.evidenceWeight) + skill.testScore * this.evidenceWeight) / 100).toFixed(1));
        }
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
      localStorage.removeItem('mockRecruiters');
      localStorage.removeItem('mockColleges');

      this.loadOrCreateDatabase();

      // Repopulate all auth portal dropdown lists
      this.populateLoginDropdown();
      this.populateRecruiterLoginDropdown();
      this.populateCollegeLoginDropdown();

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
    const thead = document.getElementById('recruiter-table-thead') || document.querySelector('#recruiter-dashboard-container table thead');
    if (!tbody || !thead) return;

    const splitToggle = document.getElementById('recruiter-split-skills-toggle');
    const isSplit = splitToggle ? splitToggle.checked : false;

    // Show initial loading skeleton/spinner to prevent premature empty table
    if (!this.mockStudents || this.mockStudents.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="${isSplit ? 8 : 5}" style="text-align: center; padding: 40px;">
            <div style="display: inline-block; width: 28px; height: 28px; border: 3px solid rgba(255,255,255,0.1); border-radius: 50%; border-top-color: var(--accent-cyan); animation: spin 1s linear infinite;"></div>
            <div style="margin-top: 12px; font-size: 13px; color: var(--text-secondary); font-weight: 500;">Loading student profiles...</div>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = '';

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
        Object.keys(student.skills || {}).forEach(skillKey => {
          const skillObj = this.allAvailableSkills.find(s => s.key === skillKey);
          if (skillObj && skillObj.domain === 'cse') {
            flatList.push({
              student: student,
              skillKey: skillKey,
              skill: student.skills[skillKey]
            });
          }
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

        const title = skill.unlocked ? 'Unlocked' : (skill.consent ? 'Locked (Click to unlock)' : 'Private (No consent)');

        tr.innerHTML = `
          <td><strong>${student.name}</strong></td>
          <td>${student.branch}</td>
          <td>${student.cgpa.toFixed(2)}</td>
          <td><span class="badge badge-blue" style="cursor: pointer;" onclick="app.openScorecardDetailModal('${student.id}', '${skillKey}')" title="${title}">${skillKey.toUpperCase()}</span></td>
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
      // Fused list of students (aggregation logic)
      try {
        const activeStudents = [...this.mockStudents];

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
          const skillKeys = Object.keys(student.skills || {}).filter(skillKey => {
            const skillObj = this.allAvailableSkills.find(s => s.key === skillKey);
            return skillObj && skillObj.domain === 'cse';
          });
          const tr = document.createElement('tr');
          tr.id = `candidate-row-${student.id}`;

          // Build clickable skill tags with combined scores
          let skillBadgesHtml = '';
          let actionBtn = '';
          if (skillKeys.length > 0) {
            skillBadgesHtml = skillKeys.map(skillKey => {
              const skill = student.skills[skillKey];
              const title = skill.unlocked ? 'Unlocked' : (skill.consent ? 'Locked (Click to unlock)' : 'Private (No consent)');
              return `<span class="badge badge-blue" style="cursor: pointer; margin-right: 6px; margin-bottom: 4px; display: inline-block;" onclick="app.openScorecardDetailModal('${student.id}', '${skillKey}')" title="${title}">${skillKey.toUpperCase()} (${skill.combinedScore.toFixed(1)})</span>`;
            }).join('');

            actionBtn = `<button class="btn btn-outline" style="padding: 6px 12px; font-size: 12px;" onclick="app.openScorecardDetailModal('${student.id}', '${skillKeys[0]}')">View Detail</button>`;
          } else {
            skillBadgesHtml = `<span class="badge badge-muted">Not Verified</span>`;
            actionBtn = `<button class="btn btn-outline" style="padding: 6px 12px; font-size: 12px; opacity: 0.5; cursor: not-allowed;" disabled>No Details</button>`;
          }

          tr.innerHTML = `
            <td><strong>${student.name}</strong></td>
            <td>${student.branch}</td>
            <td>${student.cgpa.toFixed(2)}</td>
            <td>${skillBadgesHtml}</td>
            <td>
              ${actionBtn}
            </td>
          `;
          tbody.appendChild(tr);
        });
      } catch (err) {
        console.error("Aggregation/fused rendering failed in Recruiter Dashboard, falling back to split view:", err);
        const sortSelect = document.getElementById('sort-candidates-select');
        const sortVal = sortSelect ? sortSelect.value : 'CGPA_DESC';
        this.renderCandidateTableFallbackSplit(this.mockStudents, tbody, thead, sortVal);
      }
    }

    // Run filter immediately in case a search query is active
    this.filterCandidates();
  }

  // Filter recruiter candidate lists based on branch or search text
  filterCandidates() {
    const searchInput = document.getElementById('search-candidate-input');
    const query = searchInput ? searchInput.value.toLowerCase().trim() : '';

    const branchSelect = document.getElementById('filter-branch-select');
    const branchFilter = branchSelect ? branchSelect.value : 'ALL';

    const splitToggle = document.getElementById('recruiter-split-skills-toggle');
    const isSplit = splitToggle ? splitToggle.checked : false;

    this.mockStudents.forEach(student => {
      if (isSplit) {
        Object.keys(student.skills || {}).forEach(skillKey => {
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

        const skillKeys = Object.keys(student.skills || {});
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

  renderCandidateTableFallbackSplit(activeStudents, tbody, thead, sortVal) {
    // 1. Force thead columns to match split view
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

    // 2. Build flat list of student skills
    const flatList = [];
    activeStudents.forEach(student => {
      Object.keys(student.skills || {}).forEach(skillKey => {
        const skillObj = this.allAvailableSkills.find(s => s.key === skillKey);
        if (skillObj && skillObj.domain === 'cse') {
          flatList.push({
            student: student,
            skillKey: skillKey,
            skill: student.skills[skillKey]
          });
        }
      });
    });

    // Sort split list
    if (sortVal === 'CGPA_DESC') {
      flatList.sort((a, b) => b.student.cgpa - a.student.cgpa || b.skill.combinedScore - a.skill.combinedScore);
    } else if (sortVal === 'CGPA_ASC') {
      flatList.sort((a, b) => a.student.cgpa - b.student.cgpa || b.skill.combinedScore - a.skill.combinedScore);
    } else {
      flatList.sort((a, b) => b.skill.combinedScore - a.skill.combinedScore);
    }

    // Render split rows
    flatList.forEach(item => {
      const { student, skillKey, skill } = item;
      const tr = document.createElement('tr');
      tr.id = `candidate-row-${student.id}-${skillKey}`;

      const title = skill.unlocked ? 'Unlocked' : (skill.consent ? 'Locked (Click to unlock)' : 'Private (No consent)');

      tr.innerHTML = `
        <td><strong>${student.name}</strong></td>
        <td>${student.branch}</td>
        <td>${student.cgpa.toFixed(2)}</td>
        <td><span class="badge badge-blue" style="cursor: pointer;" onclick="app.openScorecardDetailModal('${student.id}', '${skillKey}')" title="${title}">${skillKey.toUpperCase()}</span></td>
        <td><strong style="color: var(--accent-cyan); font-size: 15px;">${skill.combinedScore}</strong></td>
        <td>${skill.evidenceScore}</td>
        <td>${skill.testScore}</td>
        <td>
          <button class="btn btn-outline" style="padding: 6px 12px; font-size: 12px;" onclick="app.openScorecardDetailModal('${student.id}', '${skillKey}')">View Detail</button>
        </td>
      `;
      tbody.appendChild(tr);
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

    const repoNameEl = document.getElementById('detail-modal-repo-name');
    if (repoNameEl) repoNameEl.innerText = skill.repoUrl;

    // Populates skill tabs container
    const tabsContainer = document.getElementById('detail-modal-skills-tabs');
    if (tabsContainer) {
      tabsContainer.innerHTML = '';
      Object.keys(student.skills || {}).forEach(sKey => {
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

    // Gating Detail traces depending on Student's consent toggle
    const lockedView = document.getElementById('evidence-locked-view');
    const unlockedView = document.getElementById('evidence-unlocked-view');

    if (skill.unlocked) {
      lockedView.style.display = 'none';
      unlockedView.style.display = 'block';

      // Render dynamic unlocked details
      const t1Container = document.getElementById('unlocked-t1-container');
      const t2Container = document.getElementById('unlocked-t2-container');

      if (t1Container && t2Container) {
        // Clear containers
        t1Container.innerHTML = '';
        t2Container.innerHTML = '';

        // Populate Test 1 (Evidence Documents)
        if (isSkipped) {
          t1Container.innerHTML = `
            <div style="color: var(--accent-rose); font-weight: 700;">> [Stage 1 Evidence Skipped by Candidate]</div>
            <div style="margin-top: 4px; color: var(--text-muted);">- Test 1 Score set to 0.0/10.</div>
          `;
        } else if (skill.repoUrl) {
          let t1Html = `
            <div style="color: var(--accent-cyan); margin-bottom: 8px;">> Checked: repo links matching git-commit metadata.</div>
          `;

          // If repository URL exists
          const repoUrlDisplay = skill.repoUrl;
          const isRealUrl = repoUrlDisplay.includes('github.com') || repoUrlDisplay.includes('drive.google.com') || repoUrlDisplay.includes('http');

          t1Html += `
            <div style="display: flex; align-items: center; justify-content: space-between; padding: 8px; background: rgba(0,0,0,0.2); border-radius: 6px; border: 1px solid var(--border-color); margin-bottom: 8px;">
              <a href="${isRealUrl ? (repoUrlDisplay.startsWith('http') ? repoUrlDisplay : 'https://' + repoUrlDisplay) : '#'}" 
                 target="_blank" 
                 class="evidence-clickable-link" 
                 style="font-size: 12px;"
                 ${isRealUrl ? '' : 'onclick="event.preventDefault(); app.previewDocument(\'' + repoUrlDisplay.replace(/'/g, "\\'") + '\', \'' + skillKey + '\')"'}>
                 <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 4px;"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                 ${repoUrlDisplay}
              </a>
              <span class="badge badge-green" style="font-size: 8px; padding: 1px 4px;">Scanned</span>
            </div>
          `;

          // If there are uploaded files
          if (skill.uploadedFiles && skill.uploadedFiles.length > 0) {
            t1Html += `<div style="color: var(--text-muted); font-size: 10px; margin-top: 8px; margin-bottom: 4px; text-transform: uppercase;">Uploaded Files:</div>`;
            t1Html += skill.uploadedFiles.map(fname => {
              const ext = fname.split('.').pop().toUpperCase();
              return `
                <div class="evidence-file-row" style="display: flex; align-items: center; justify-content: space-between; padding: 6px 8px; background: rgba(0,0,0,0.25); border: 1px solid var(--border-color); border-radius: 6px; margin-bottom: 4px; cursor: pointer;" onclick="app.previewDocument('${fname.replace(/'/g, "\\'")}', '${skillKey}')">
                  <div style="display: flex; align-items: center; gap: 6px;">
                    <span class="evidence-file-ext-badge" style="width: 24px; height: 18px; font-size: 8px;">${ext}</span>
                    <span class="uploaded-link-text evidence-clickable-link" style="font-size: 11px;">${fname}</span>
                  </div>
                  <span class="badge badge-blue" style="font-size: 8px; padding: 1px 4px;">Click to View</span>
                </div>
              `;
            }).join('');
          } else {
            // Preseeded mock profiles like Priya or Vikram might have mock files/paths
            if (!isRealUrl && repoUrlDisplay && (repoUrlDisplay.endsWith('.dwg') || repoUrlDisplay.endsWith('.dwf') || repoUrlDisplay.includes('/'))) {
              const mockFileName = repoUrlDisplay.split('/').pop();
              t1Html += `
                <div style="color: var(--text-muted); font-size: 10px; margin-top: 8px; margin-bottom: 4px; text-transform: uppercase;">Preloaded Project Drawing:</div>
                <div class="evidence-file-row" style="display: flex; align-items: center; justify-content: space-between; padding: 6px 8px; background: rgba(0,0,0,0.25); border: 1px solid var(--border-color); border-radius: 6px; margin-bottom: 4px; cursor: pointer;" onclick="app.previewDocument('${mockFileName.replace(/'/g, "\\'")}', '${skillKey}')">
                  <div style="display: flex; align-items: center; gap: 6px;">
                    <span class="evidence-file-ext-badge" style="width: 24px; height: 18px; font-size: 8px;">${mockFileName.split('.').pop().toUpperCase()}</span>
                    <span class="uploaded-link-text evidence-clickable-link" style="font-size: 11px;">${mockFileName}</span>
                  </div>
                  <span class="badge badge-blue" style="font-size: 8px; padding: 1px 4px;">Click to View</span>
                </div>
              `;
            }
          }

          // Add verification details
          t1Html += `
            <div style="margin-top: 8px; padding-top: 8px; border-top: 1px dashed var(--border-color); font-size: 10px; color: var(--text-muted);">
              <div>- Commit verification: 96% confidence score (matching daily work times, authentic spacing).</div>
              <div>- Complexity check: meaningful operations and structural designs verified.</div>
            </div>
          `;
          t1Container.innerHTML = t1Html;
        } else {
          t1Container.innerHTML = `<div style="color: var(--text-muted);">No evidence files submitted.</div>`;
        }

        // Populate Test 2 (Process Test Analysis & Reasoning Trace)
        if (skill.testLogs) {
          const skillObj = this.allAvailableSkills.find(s => s.key === skillKey);
          const isCse = skillObj ? skillObj.domain === 'cse' : true;

          let questionText = "";
          let aiAnalysisText = "";

          if (isCse) {
            questionText = "You are building a high-throughput data processing module. Explain how you plan to manage memory buffer sizes if the source tables exceed standard server RAM capacities. Focus on chunked streaming, iterator/generator patterns, and peak resource handling.";
            aiAnalysisText = "Answer demonstrates correct handling of memory constraints via generator-based streaming; approach is efficient, low latency, and technically sound.";
          } else {
            questionText = "You are designing a structural steel truss frame. Outline your plan to distribute shear forces and verify load deflection compliance under variable wind load cases (IS-875 standard).";
            aiAnalysisText = "Design calculations demonstrate correct mapping of joint load cases and mid-span deflections. Structural response falls within safe IS-875 standard parameters.";
          }

          const studentAnswer = skill.testLogs.stage1Plan || "No answer text recorded.";

          t2Container.innerHTML = `
            <div style="color: var(--accent-green); margin-bottom: 8px;">> Reasoning Trace & Process Analysis:</div>
            
            <div style="margin-bottom: 10px;">
              <div style="font-weight: 700; color: var(--text-primary); font-size: 11px; margin-bottom: 4px;">Assigned Question:</div>
              <div style="color: var(--text-secondary); font-style: italic; background: rgba(255, 255, 255, 0.02); padding: 8px; border-radius: 4px; border: 1px solid rgba(255,255,255,0.05);">${questionText}</div>
            </div>
            
            <div style="margin-bottom: 10px;">
              <div style="font-weight: 700; color: var(--text-primary); font-size: 11px; margin-bottom: 4px;">Student Answer:</div>
              <div style="color: var(--text-secondary); font-style: italic; background: rgba(0,0,0,0.15); padding: 8px; border-radius: 4px; border: 1px solid var(--border-color); white-space: pre-wrap;">"${studentAnswer}"</div>
            </div>
            
            <div>
              <div style="font-weight: 700; color: var(--text-primary); font-size: 11px; margin-bottom: 4px;">AI Assessment & Verdict:</div>
              <div style="color: var(--accent-cyan); background: rgba(6, 182, 212, 0.05); padding: 8px; border-radius: 4px; border: 1px solid rgba(6, 182, 212, 0.15); line-height: 1.4;">
                <span style="font-weight: 700;">[PASS]</span> ${aiAnalysisText}
              </div>
            </div>
          `;
        } else {
          t2Container.innerHTML = `<div style="color: var(--text-muted); font-style: italic;">> Test 2: Process Test not taken yet.</div>`;
        }

        // Populate Verified Student Profile Documents (Resume and CGPA Transcript PDF links)
        const profileDocsContainer = document.getElementById('unlocked-profile-docs-container');
        if (profileDocsContainer) {
          profileDocsContainer.innerHTML = '';
          let docsHtml = '';
          if (student.resumeFileName) {
            docsHtml += `
              <div class="evidence-file-row" style="display: flex; align-items: center; justify-content: space-between; padding: 6px 8px; background: rgba(0,0,0,0.25); border: 1px solid var(--border-color); border-radius: 6px; margin-bottom: 6px; cursor: pointer;" onclick="app.previewDocument('${student.resumeFileName.replace(/'/g, "\\'")}', '${student.id}_resume')">
                <div style="display: flex; align-items: center; gap: 6px;">
                  <span class="evidence-file-ext-badge" style="width: 24px; height: 18px; font-size: 8px; background: var(--accent-amber); color: #020617;">PDF</span>
                  <span class="uploaded-link-text evidence-clickable-link" style="font-size: 11px;">${student.resumeFileName}</span>
                </div>
                <span class="badge badge-green" style="font-size: 8px; padding: 1px 4px;">VERIFIED RESUME</span>
              </div>
            `;
          }
          if (student.cgpaFileName) {
            docsHtml += `
              <div class="evidence-file-row" style="display: flex; align-items: center; justify-content: space-between; padding: 6px 8px; background: rgba(0,0,0,0.25); border: 1px solid var(--border-color); border-radius: 6px; cursor: pointer;" onclick="app.previewDocument('${student.cgpaFileName.replace(/'/g, "\\'")}', '${student.id}_cgpa')">
                <div style="display: flex; align-items: center; gap: 6px;">
                  <span class="evidence-file-ext-badge" style="width: 24px; height: 18px; font-size: 8px; background: var(--accent-amber); color: #020617;">PDF</span>
                  <span class="uploaded-link-text evidence-clickable-link" style="font-size: 11px;">${student.cgpaFileName}</span>
                </div>
                <span class="badge badge-green" style="font-size: 8px; padding: 1px 4px;">VERIFIED TRANSCRIPT (${student.cgpa.toFixed(2)} CGPA)</span>
              </div>
            `;
          }
          if (!docsHtml) {
            docsHtml = `<div style="color: var(--text-muted); font-size: 11px;">No verified profile documents uploaded by student.</div>`;
          }
          profileDocsContainer.innerHTML = docsHtml;
        }
      }
    } else {
      lockedView.style.display = 'block';
      unlockedView.style.display = 'none';

      // Update warning if student has NOT consented to share details
      const btnUnlock = document.getElementById('btn-unlock-evidence');
      const warningText = lockedView.querySelector('p');
      if (skill.consent) {
        warningText.innerHTML = "Pay to unlock this student's <strong>Test 1 evidence documents</strong> (uploaded repos, PDFs, project files) and <strong>Test 2 thinking analysis</strong> (reasoning trace & process logs).";
        btnUnlock.style.display = 'inline-flex';
        btnUnlock.innerText = "Unlock Test Docs & Analysis (Paid Premium)";
      } else {
        warningText.innerHTML = "<strong>Consent Not Granted:</strong> This student has disabled sharing of Test 1 evidence documents and Test 2 analysis. Combined scores remain visible, but detailed test documents are private.";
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

  closeOnboardingModal() {
    const onboardingOverlay = document.getElementById('onboarding-overlay');
    if (onboardingOverlay) {
      onboardingOverlay.classList.remove('active');
    }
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
    const selectionContainer = document.getElementById('recruiter-college-selection-container');

    if (!this.currentRecruiter) {
      if (loginContainer) loginContainer.style.display = 'block';
      if (dashboardContainer) dashboardContainer.style.display = 'none';
      if (selectionContainer) selectionContainer.style.display = 'none';
      this.selectedRecruiterCollegeName = null;
      this.populateRecruiterLoginDropdown();
    } else if (!this.selectedRecruiterCollegeName) {
      if (loginContainer) loginContainer.style.display = 'none';
      if (dashboardContainer) dashboardContainer.style.display = 'none';
      if (selectionContainer) {
        selectionContainer.style.display = 'block';
        this.renderRecruiterColleges();
      }
    } else {
      if (loginContainer) loginContainer.style.display = 'none';
      if (selectionContainer) selectionContainer.style.display = 'none';
      if (dashboardContainer) dashboardContainer.style.display = 'grid';

      // Update sidebar details
      const initialEl = document.getElementById('recruiter-avatar-initial');
      const companyEl = document.getElementById('sidebar-recruiter-company');
      const detailsEl = document.getElementById('sidebar-recruiter-details');
      if (initialEl) initialEl.innerText = this.currentRecruiter.name.charAt(0);
      if (companyEl) companyEl.innerText = this.currentRecruiter.name;
      if (detailsEl) detailsEl.innerText = `${this.currentRecruiter.focus} Recruiter • ${this.currentRecruiter.selectedOffice || 'Corporate Office'}`;

      // Set default branch filter
      const filterBranch = document.getElementById('filter-branch-select');
      if (filterBranch) {
        filterBranch.value = this.currentRecruiter.focus === 'All' ? 'ALL' : this.currentRecruiter.focus;
      }

      this.showRecruiterTab(this.currentRecruiterTab);
      this.renderCandidateTable();
    }
  }

  selectRecruiterCollege(collegeName) {
    window.diagLog(`selectRecruiterCollege called for ${collegeName}`);
    if (collegeName === 'VNIT Nagpur') {
      const isAlreadyUnlocked = !!(this.currentRecruiter && this.currentRecruiter.unlockedColleges && this.currentRecruiter.unlockedColleges[collegeName]);
      const hasSeasonPass = !!(this.currentRecruiter && this.currentRecruiter.seasonPassActive);
      window.diagLog(`Already unlocked: ${isAlreadyUnlocked}, Season Pass: ${hasSeasonPass}`);

      if (isAlreadyUnlocked || hasSeasonPass) {
        // Pass is active — go straight to dashboard, no payment
        this.selectedRecruiterCollegeName = collegeName;
        window.diagLog(`Setting selectedRecruiterCollegeName to ${collegeName}`);
        this.initRecruiterPortal();
      } else {
        // No pass active — show payment checkout
        window.diagLog(`Opening checkout for ${collegeName}`);
        this.openCheckout({
          planName: `Base Drive Access — ${collegeName}`,
          price: "₹X,XXX (TBD)",
          callback: () => {
            window.diagLog(`Checkout callback triggered for ${collegeName}`);
            if (!this.currentRecruiter.unlockedColleges) {
              this.currentRecruiter.unlockedColleges = {};
            }
            this.currentRecruiter.unlockedColleges[collegeName] = true;

            // Persist changes
            const idx = this.mockRecruiters.findIndex(r => r.id === this.currentRecruiter.id);
            window.diagLog(`Recruiter database index: ${idx}`);
            if (idx >= 0) {
              this.mockRecruiters[idx].unlockedColleges = this.currentRecruiter.unlockedColleges;
              localStorage.setItem('mockRecruiters', JSON.stringify(this.mockRecruiters));
              window.diagLog(`Saved updated mockRecruiters database`);
            }

            // Also persist via dedicated key
            localStorage.setItem('recruiter_unlocked_colleges_' + this.currentRecruiter.id, JSON.stringify(this.currentRecruiter.unlockedColleges));

            this.selectedRecruiterCollegeName = collegeName;
            window.diagLog(`Callback: set selectedRecruiterCollegeName to ${collegeName}`);
            this.initRecruiterPortal();
          }
        });
      }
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
    const officeSelect = document.getElementById('login-recruiter-office');

    if (select && details) {
      details.innerText = select.value;
    }

    if (select && officeSelect) {
      officeSelect.innerHTML = '';
      const recruiterId = select.value;

      const officesMap = {
        'REC-GGL': [
          { value: 'blr', text: 'Bengaluru Campus (HQ)' },
          { value: 'hyd', text: 'Hyderabad R&D Center' },
          { value: 'ggn', text: 'Gurugram Tech Park' }
        ],
        'REC-LNT': [
          { value: 'powai', text: 'Mumbai Powai Campus (HQ)' },
          { value: 'chennai', text: 'Chennai Engineering Centre' },
          { value: 'delhi', text: 'Delhi Infrastructure Division' }
        ],
        'REC-MSF': [
          { value: 'hyd', text: 'Hyderabad Campus (HQ)' },
          { value: 'blr', text: 'Bengaluru Embassy Golf Links' },
          { value: 'noida', text: 'Noida Signature Tower' }
        ],
        'REC-TCE': [
          { value: 'pune', text: 'Pune Corporate Park (HQ)' },
          { value: 'mumbai', text: 'Mumbai Hiranandani Office' },
          { value: 'kolkata', text: 'Kolkata Engineering Hub' }
        ]
      };

      const offices = officesMap[recruiterId] || [
        { value: 'hq', text: 'Corporate Head Office' },
        { value: 'regional', text: 'Regional Hiring Branch' }
      ];

      offices.forEach(o => {
        const opt = document.createElement('option');
        opt.value = o.value;
        opt.innerText = o.text;
        officeSelect.appendChild(opt);
      });
    }
  }

  loginRecruiter() {
    const select = document.getElementById('login-recruiter-select');
    const officeSelect = document.getElementById('login-recruiter-office');
    if (!select) return;

    const recruiter = this.mockRecruiters.find(r => r.id === select.value);
    if (recruiter) {
      if (!this.devBypass) {
        this.currentStudent = null;
        this.currentCollege = null;
        localStorage.removeItem('currentStudentId');
        localStorage.removeItem('currentCollegeCode');
      }
      this.currentRecruiter = Object.assign({}, recruiter);
      if (officeSelect && officeSelect.options.length > 0 && officeSelect.selectedIndex >= 0) {
        this.currentRecruiter.selectedOffice = officeSelect.options[officeSelect.selectedIndex].text;
      } else {
        this.currentRecruiter.selectedOffice = recruiter.selectedOffice || 'Corporate Office';
      }

      const unlockedKey = 'recruiter_unlocked_colleges_' + recruiter.id;
      const savedUnlocked = localStorage.getItem(unlockedKey);
      if (savedUnlocked) {
        this.currentRecruiter.unlockedColleges = JSON.parse(savedUnlocked);
      } else {
        this.currentRecruiter.unlockedColleges = this.currentRecruiter.unlockedColleges || {};
      }
      this.currentRecruiter.seasonPassActive = localStorage.getItem('recruiter_season_pass_' + recruiter.id) === 'true' || !!recruiter.seasonPassActive;

      localStorage.setItem('currentRecruiterId', recruiter.id);
      localStorage.setItem('currentRecruiterOffice', this.currentRecruiter.selectedOffice);
      this.initRecruiterPortal();
    }
  }

  signupRecruiter() {
    const name = document.getElementById('signup-recruiter-name').value.trim();
    const id = document.getElementById('signup-recruiter-id').value.trim();
    const officeInput = document.getElementById('signup-recruiter-office');
    const email = document.getElementById('signup-recruiter-email').value.trim();
    const focus = document.getElementById('signup-recruiter-focus').value;

    const office = officeInput ? officeInput.value.trim() : 'Corporate Office';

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
      email: email,
      selectedOffice: office || 'Corporate Office',
      unlockedColleges: {},
      seasonPassActive: false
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
    localStorage.setItem('currentRecruiterOffice', newRecruiter.selectedOffice);

    // Reset inputs
    document.getElementById('signup-recruiter-name').value = '';
    document.getElementById('signup-recruiter-id').value = '';
    if (officeInput) officeInput.value = '';
    document.getElementById('signup-recruiter-email').value = '';

    this.initRecruiterPortal();
  }

  logoutRecruiter() {
    this.currentRecruiter = null;
    this.selectedRecruiterCollegeName = null;
    localStorage.removeItem('currentRecruiterId');
    localStorage.removeItem('currentRecruiterOffice');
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
      this.renderCollegeSubscriptionState();
    }
  }

  filterCollegeRoster() {
    this.renderCollegeRoster();
  }

  renderCollegeRoster() {
    const tbody = document.getElementById('college-roster-tbody');
    const thead = document.querySelector('#college-view .data-table thead');
    if (!tbody || !thead) return;

    const splitToggle = document.getElementById('college-split-skills-toggle');
    const isSplit = splitToggle ? splitToggle.checked : false;

    // Show initial loading skeleton/spinner to prevent premature empty table
    if (!this.mockStudents || this.mockStudents.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="${isSplit ? 9 : 6}" style="text-align: center; padding: 40px;">
            <div style="display: inline-block; width: 28px; height: 28px; border: 3px solid rgba(255,255,255,0.1); border-radius: 50%; border-top-color: var(--accent-cyan); animation: spin 1s linear infinite;"></div>
            <div style="margin-top: 12px; font-size: 13px; color: var(--text-secondary); font-weight: 500;">Loading student profiles...</div>
          </td>
        </tr>
      `;
      return;
    }

    // 1. Retrieve current filter inputs
    const searchInput = document.getElementById('college-search-input');
    const query = searchInput ? searchInput.value.toLowerCase().trim() : '';

    const branchSelect = document.getElementById('college-filter-branch');
    const branchFilter = branchSelect ? branchSelect.value : 'ALL';

    const sortSelect = document.getElementById('college-sort-select');
    const sortVal = sortSelect ? sortSelect.value : 'CGPA_DESC';

    // 2. Clear tables
    tbody.innerHTML = '';

    // 3. Update table headers dynamically based on split status
    if (isSplit) {
      thead.innerHTML = `
        <tr>
          <th>Student Name</th>
          <th>Enrollment ID (Branch)</th>
          <th>CGPA</th>
          <th>Skill Claim</th>
          <th>Combined Score</th>
          <th>Evidence Score</th>
          <th>Test Score</th>
          <th>Status</th>
          <th>Actions</th>
        </tr>
      `;
    } else {
      thead.innerHTML = `
        <tr>
          <th>Student Name</th>
          <th>Enrollment ID (Branch)</th>
          <th>CGPA</th>
          <th>Registered Skills</th>
          <th>Status</th>
          <th>Actions</th>
        </tr>
      `;
    }

    // 4. Get active dataset of students (filter by branch & search text first)
    let filteredStudents = [...this.mockStudents];

    // Filter by branch
    if (branchFilter !== 'ALL') {
      filteredStudents = filteredStudents.filter(s => s.branch === branchFilter);
    }

    // Filter by query (name, ID, or any skill keys)
    if (query) {
      filteredStudents = filteredStudents.filter(s => {
        const matchesName = s.name.toLowerCase().includes(query);
        const matchesId = s.id.toLowerCase().includes(query);
        const matchesSkills = Object.keys(s.skills || {}).some(k => k.toLowerCase().includes(query));
        return matchesName || matchesId || matchesSkills;
      });
    }

    // 5. Build and Sort the layout rows
    if (isSplit) {
      let rowsData = [];
      filteredStudents.forEach(student => {
        const skillKeys = Object.keys(student.skills || {});
        if (skillKeys.length === 0) {
          rowsData.push({
            student: student,
            skillKey: null,
            skill: null
          });
        } else {
          skillKeys.forEach(k => {
            rowsData.push({
              student: student,
              skillKey: k,
              skill: student.skills[k]
            });
          });
        }
      });

      // Sort rowsData
      if (sortVal === 'CGPA_DESC') {
        rowsData.sort((a, b) => b.student.cgpa - a.student.cgpa);
      } else if (sortVal === 'CGPA_ASC') {
        rowsData.sort((a, b) => a.student.cgpa - b.student.cgpa);
      } else if (sortVal === 'COMBINED_DESC') {
        rowsData.sort((a, b) => {
          const scoreB = b.skill ? (b.skill.combinedScore || 0) : 0;
          const scoreA = a.skill ? (a.skill.combinedScore || 0) : 0;
          return scoreB - scoreA;
        });
      }

      // Render split rows
      rowsData.forEach(row => {
        const tr = document.createElement('tr');

        let statusBadge = '';
        if (!row.skill) {
          statusBadge = '<span class="badge badge-muted">Not Verified</span>';
        } else if (row.skill.flagged) {
          statusBadge = '<span class="badge" style="background: rgba(239,68,68,0.15); color: #ef4444; border: 1px solid rgba(239,68,68,0.3); font-weight: bold;">Flagged</span>';
        } else {
          const isSkipped = row.skill.repoUrl === 'SKIPPED' || row.skill.evidenceStatus === 'SKIPPED';
          const isVerified = row.skill.verified && row.skill.testLogs;

          if (isVerified) {
            statusBadge = '<span class="badge badge-green">Verified</span>';
          } else if (isSkipped) {
            statusBadge = '<span class="badge" style="background: rgba(239,68,68,0.1); color: #ef4444; border: 1px solid rgba(239,68,68,0.2);">Ev. Skipped</span>';
          } else {
            statusBadge = '<span class="badge badge-blue">Registered</span>';
          }
        }

        const skillObj = row.skillKey ? this.allAvailableSkills.find(s => s.key === row.skillKey) : null;
        const skillName = skillObj ? skillObj.name.split('(')[0].trim() : (row.skillKey ? row.skillKey.toUpperCase() : 'None');

        const combinedVal = row.skill ? (row.skill.combinedScore || 0).toFixed(1) : '-';
        const evidenceVal = row.skill ? (row.skill.evidenceScore || 0).toFixed(1) : '-';
        const testVal = row.skill ? (row.skill.testScore || 0).toFixed(1) : '-';

        tr.innerHTML = `
          <td><strong>${row.student.name}</strong></td>
          <td>${row.student.id} (${row.student.branch})</td>
          <td>${row.student.cgpa.toFixed(2)}</td>
          <td><span class="badge ${row.skillKey ? 'badge-blue' : 'badge-muted'}">${skillName}</span></td>
          <td><strong style="color: ${row.skill ? 'var(--accent-cyan)' : 'var(--text-muted)'}; font-size: 14px;">${combinedVal}</strong></td>
          <td>${evidenceVal}</td>
          <td>${testVal}</td>
          <td>${statusBadge}</td>
          <td><button class="btn btn-outline" style="padding: 4px 8px; font-size: 12px;" onclick="app.openStudentManageModal('${row.student.id}')">Manage</button></td>
        `;
        tbody.appendChild(tr);
      });

    } else {
      // Fused mode: One row per student.
      try {
        if (sortVal === 'CGPA_DESC') {
          filteredStudents.sort((a, b) => b.cgpa - a.cgpa);
        } else if (sortVal === 'CGPA_ASC') {
          filteredStudents.sort((a, b) => a.cgpa - b.cgpa);
        } else if (sortVal === 'COMBINED_DESC') {
          const getHighestScore = (s) => {
            const keys = Object.keys(s.skills || {});
            return keys.length > 0 ? Math.max(...keys.map(k => s.skills[k].combinedScore || 0)) : 0;
          };
          filteredStudents.sort((a, b) => getHighestScore(b) - getHighestScore(a));
        }

        // Render fused rows
        filteredStudents.forEach(student => {
          const skillKeys = Object.keys(student.skills || {});

          // Build small tags for verified skills
          const skillBadgesHtml = skillKeys.length > 0 ? skillKeys.map(k => {
            const skill = student.skills[k];
            const isVerified = skill.verified && skill.testLogs;
            if (isVerified) {
              return `<span class="badge badge-green" style="margin-right: 6px; margin-bottom: 4px; display: inline-block;">${k.toUpperCase()} (${skill.combinedScore.toFixed(1)})</span>`;
            } else {
              // registered but not verified
              return `<span class="badge badge-blue" style="margin-right: 6px; margin-bottom: 4px; display: inline-block;">${k.toUpperCase()} (Pending)</span>`;
            }
          }).join('') : `<span class="badge badge-muted">None</span>`;

          let statusBadge = "";
          const flaggedCount = skillKeys.filter(k => student.skills[k] && student.skills[k].flagged).length;
          if (flaggedCount > 0) {
            statusBadge = `<span class="badge" style="background: rgba(239,68,68,0.15); color: #ef4444; border: 1px solid rgba(239,68,68,0.3); font-weight: bold;">Flagged (${flaggedCount})</span>`;
          } else if (skillKeys.length === 0) {
            statusBadge = '<span class="badge badge-muted">Not Verified</span>';
          } else {
            const hasSkipped = skillKeys.some(k => {
              const s = student.skills[k];
              return s && (s.repoUrl === 'SKIPPED' || s.evidenceStatus === 'SKIPPED');
            });
            const allVerified = skillKeys.every(k => {
              const s = student.skills[k];
              return s && s.verified && s.testLogs;
            });

            if (allVerified) {
              statusBadge = '<span class="badge badge-green">Verified</span>';
            } else if (hasSkipped) {
              statusBadge = '<span class="badge" style="background: rgba(239,68,68,0.1); color: #ef4444; border: 1px solid rgba(239,68,68,0.2);">Ev. Skipped</span>';
            } else {
              statusBadge = '<span class="badge badge-blue">Registered</span>';
            }
          }

          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td><strong>${student.name}</strong></td>
            <td>${student.id} (${student.branch})</td>
            <td>${student.cgpa.toFixed(2)}</td>
            <td>${skillBadgesHtml}</td>
            <td>${statusBadge}</td>
            <td><button class="btn btn-outline" style="padding: 4px 8px; font-size: 12px;" onclick="app.openStudentManageModal('${student.id}')">Manage</button></td>
          `;
          tbody.appendChild(tr);
        });
      } catch (err) {
        console.error("Aggregation/fused rendering failed in College Dashboard, falling back to split view:", err);
        // Fallback: render raw per-skill rows instead of empty table
        this.renderCollegeRosterFallbackSplit(filteredStudents, tbody, thead, sortVal);
      }
    }
  }

  renderCollegeRosterFallbackSplit(filteredStudents, tbody, thead, sortVal) {
    // 1. Force thead columns to match split view
    thead.innerHTML = `
      <tr>
        <th>Student Name</th>
        <th>Enrollment ID (Branch)</th>
        <th>CGPA</th>
        <th>Skill Claim</th>
        <th>Combined Score</th>
        <th>Evidence Score</th>
        <th>Test Score</th>
        <th>Status</th>
        <th>Actions</th>
      </tr>
    `;

    // 2. Build rowsData (Split view)
    let rowsData = [];
    filteredStudents.forEach(student => {
      const skillKeys = Object.keys(student.skills || {});
      if (skillKeys.length === 0) {
        rowsData.push({
          student: student,
          skillKey: null,
          skill: null
        });
      } else {
        skillKeys.forEach(k => {
          rowsData.push({
            student: student,
            skillKey: k,
            skill: student.skills[k]
          });
        });
      }
    });

    // Sort split rows
    if (sortVal === 'CGPA_DESC') {
      rowsData.sort((a, b) => b.student.cgpa - a.student.cgpa);
    } else if (sortVal === 'CGPA_ASC') {
      rowsData.sort((a, b) => a.student.cgpa - b.student.cgpa);
    } else if (sortVal === 'COMBINED_DESC') {
      rowsData.sort((a, b) => {
        const scoreB = b.skill ? (b.skill.combinedScore || 0) : 0;
        const scoreA = a.skill ? (a.skill.combinedScore || 0) : 0;
        return scoreB - scoreA;
      });
    }

    // Render split rows
    rowsData.forEach(row => {
      const tr = document.createElement('tr');

      let statusBadge = '';
      if (!row.skill) {
        statusBadge = '<span class="badge badge-muted">Not Verified</span>';
      } else if (row.skill.flagged) {
        statusBadge = '<span class="badge" style="background: rgba(239,68,68,0.15); color: #ef4444; border: 1px solid rgba(239,68,68,0.3); font-weight: bold;">Flagged</span>';
      } else {
        const isSkipped = row.skill.repoUrl === 'SKIPPED' || row.skill.evidenceStatus === 'SKIPPED';
        const isVerified = row.skill.verified && row.skill.testLogs;

        if (isVerified) {
          statusBadge = '<span class="badge badge-green">Verified</span>';
        } else if (isSkipped) {
          statusBadge = '<span class="badge" style="background: rgba(239,68,68,0.1); color: #ef4444; border: 1px solid rgba(239,68,68,0.2);">Ev. Skipped</span>';
        } else {
          statusBadge = '<span class="badge badge-blue">Registered</span>';
        }
      }

      const skillObj = row.skillKey ? this.allAvailableSkills.find(s => s.key === row.skillKey) : null;
      const skillName = skillObj ? skillObj.name.split('(')[0].trim() : (row.skillKey ? row.skillKey.toUpperCase() : 'None');

      const combinedVal = row.skill ? (row.skill.combinedScore || 0).toFixed(1) : '-';
      const evidenceVal = row.skill ? (row.skill.evidenceScore || 0).toFixed(1) : '-';
      const testVal = row.skill ? (row.skill.testScore || 0).toFixed(1) : '-';

      tr.innerHTML = `
        <td><strong>${row.student.name}</strong></td>
        <td>${row.student.id} (${row.student.branch})</td>
        <td>${row.student.cgpa.toFixed(2)}</td>
        <td><span class="badge ${row.skillKey ? 'badge-blue' : 'badge-muted'}">${skillName}</span></td>
        <td><strong style="color: ${row.skill ? 'var(--accent-cyan)' : 'var(--text-muted)'}; font-size: 14px;">${combinedVal}</strong></td>
        <td>${evidenceVal}</td>
        <td>${testVal}</td>
        <td>${statusBadge}</td>
        <td><button class="btn btn-outline" style="padding: 4px 8px; font-size: 12px;" onclick="app.openStudentManageModal('${row.student.id}')">Manage</button></td>
      `;
      tbody.appendChild(tr);
    });
  }

  openStudentManageModal(studentId) {
    const student = this.mockStudents.find(s => s.id === studentId);
    if (!student) return;

    this.selectedStudentForManageId = studentId;

    document.getElementById('manage-modal-title').innerText = student.name;
    document.getElementById('manage-student-name').value = student.name;
    document.getElementById('manage-student-id').value = student.id;
    document.getElementById('manage-student-branch').value = student.branch;
    document.getElementById('manage-student-cgpa').value = student.cgpa.toFixed(2);
    document.getElementById('manage-student-nudge-message').value = '';

    const skillsListContainer = document.getElementById('manage-student-skills-list');
    if (skillsListContainer) {
      skillsListContainer.innerHTML = '';
      const skillKeys = Object.keys(student.skills || {});
      if (skillKeys.length === 0) {
        skillsListContainer.innerHTML = `<div style="color: var(--text-muted); font-style: italic; font-size: 12px;">No registered skill claims.</div>`;
      } else {
        skillKeys.forEach(k => {
          const sk = student.skills[k];
          const isVerified = sk.verified && sk.testLogs;
          const isSkipped = sk.repoUrl === 'SKIPPED' || sk.evidenceStatus === 'SKIPPED';

          let statusText = "Pending";
          let statusClass = "badge-blue";
          if (isVerified) {
            statusText = "Verified";
            statusClass = "badge-green";
          } else if (isSkipped) {
            statusText = "Evidence Skipped";
            statusClass = "badge-muted";
          }

          if (sk.flagged) {
            statusText += " (Flagged)";
            statusClass = "badge-red";
          }

          const isFlagged = sk.flagged || false;

          const rowEl = document.createElement('div');
          rowEl.style.display = 'flex';
          rowEl.style.alignItems = 'center';
          rowEl.style.justifyContent = 'space-between';
          rowEl.style.padding = '8px 12px';
          rowEl.style.background = 'rgba(255,255,255,0.02)';
          rowEl.style.borderRadius = '6px';
          rowEl.style.border = '1px solid var(--border-color)';

          rowEl.innerHTML = `
            <div style="display: flex; align-items: center; gap: 8px;">
              <strong style="font-size: 13px;">${k.toUpperCase()}</strong>
              <span class="badge ${statusClass}" style="font-size: 10px; padding: 2px 6px;">${statusText}</span>
            </div>
            <div style="display: flex; align-items: center; gap: 6px;">
              <label style="display: flex; align-items: center; gap: 6px; cursor: pointer; font-size: 12px; color: var(--text-secondary); margin-bottom: 0;">
                <input type="checkbox" class="flag-skill-checkbox" data-skill-key="${k}" ${isFlagged ? 'checked' : ''} style="cursor: pointer;">
                <span style="${isFlagged ? 'color: var(--accent-rose); font-weight: 700;' : ''}">Flag for Review</span>
              </label>
            </div>
          `;
          skillsListContainer.appendChild(rowEl);
        });
      }
    }

    document.getElementById('college-student-manage-modal').classList.add('active');
  }

  closeStudentManageModal() {
    document.getElementById('college-student-manage-modal').classList.remove('active');
    this.selectedStudentForManageId = null;
  }

  applyNudgeTemplate(templateType) {
    const textarea = document.getElementById('manage-student-nudge-message');
    if (!textarea) return;

    if (templateType === 'verification') {
      textarea.value = "Reminder: Please complete your skill verification tests before the VNIT Nagpur campus placement drive closes.";
    } else if (templateType === 'evidence') {
      textarea.value = "Reminder: Please upload your project repositories/files evidence on Verdict to authenticate your registered skill claims.";
    }
  }

  sendStudentReminder() {
    const textarea = document.getElementById('manage-student-nudge-message');
    const msg = textarea ? textarea.value.trim() : '';
    if (!msg) {
      alert("Please enter a reminder message or click a template chip above.");
      return;
    }

    const student = this.mockStudents.find(s => s.id === this.selectedStudentForManageId);
    const name = student ? student.name : 'Student';

    alert(`📢 PROTOTYPE NOTIFICATION:\n\nReminder nudge sent successfully to ${name}!\nMessage: "${msg}"`);
    if (textarea) textarea.value = '';
  }

  saveStudentManage() {
    const student = this.mockStudents.find(s => s.id === this.selectedStudentForManageId);
    if (!student) return;

    const name = document.getElementById('manage-student-name').value.trim();
    const id = document.getElementById('manage-student-id').value.trim();
    const branch = document.getElementById('manage-student-branch').value;
    const cgpa = parseFloat(document.getElementById('manage-student-cgpa').value) || 0.0;

    if (!name || !id) {
      alert("Please fill in Name and Enrollment ID.");
      return;
    }

    // Save basic details
    student.name = name;
    student.id = id;
    student.branch = branch;
    student.cgpa = cgpa;

    // Save flagged statuses per skill
    const checkboxes = document.querySelectorAll('.flag-skill-checkbox');
    checkboxes.forEach(chk => {
      const skillKey = chk.getAttribute('data-skill-key');
      if (student.skills[skillKey]) {
        student.skills[skillKey].flagged = chk.checked;
      }
    });

    this.saveToLocalStorage();
    this.renderCollegeRoster();
    this.renderCandidateTable();

    alert("Student record saved successfully!");
    this.closeStudentManageModal();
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
    const nameInput = document.getElementById('signup-student-name');
    const idInput = document.getElementById('signup-student-id');
    const emailInput = document.getElementById('signup-student-email');
    const branchSelect = document.getElementById('signup-student-branch');
    const cgpaInput = document.getElementById('signup-student-cgpa');
    const collegeInput = document.getElementById('signup-student-college');

    if (!nameInput || !idInput || !emailInput) {
      alert("Registration fields could not be found.");
      return;
    }

    const name = nameInput.value.trim();
    const id = idInput.value.trim();
    const email = emailInput.value.trim();
    const branch = branchSelect ? branchSelect.value : 'CSE';
    const cgpaVal = cgpaInput ? parseFloat(cgpaInput.value) : 8.00;
    const college = collegeInput ? collegeInput.value : 'VNIT Nagpur';

    // Validation
    if (!name) {
      alert("Please enter your Full Name.");
      return;
    }
    if (!id) {
      alert("Please enter your Student ID.");
      return;
    }
    if (!email) {
      alert("Please enter your Email Address.");
      return;
    }
    if (!email.includes('@')) {
      alert("Please enter a valid Email Address.");
      return;
    }
    if (isNaN(cgpaVal) || cgpaVal < 0 || cgpaVal > 10) {
      alert("Please enter a valid CGPA between 0.0 and 10.0.");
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
      cgpa: cgpaVal,
      email: email,
      skills: {},
      resumeFileName: `${name.replace(/\s+/g, '_')}_Resume.pdf`,
      cgpaFileName: `${name.replace(/\s+/g, '_')}_Transcript.pdf`,
      cgpaVerified: true,
      resumeVerified: true
    };

    if (!this.devBypass) {
      this.currentRecruiter = null;
      this.currentCollege = null;
      localStorage.removeItem('currentRecruiterId');
      localStorage.removeItem('currentCollegeCode');
    }

    // Add to student database
    this.mockStudents.push(newStudent);
    this.saveToLocalStorage();

    // Log in
    this.currentStudent = newStudent;
    localStorage.setItem('currentStudentId', newStudent.id);

    // Refresh dropdowns so the new student is listed
    this.populateLoginDropdown();

    // Reset inputs
    nameInput.value = '';
    idInput.value = '';
    emailInput.value = '';

    // Switch view to student and load dashboard
    this.showView('student');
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

  // ================= GLOBAL CHECKOUT & PRICING HELPERS =================
  openCheckout({ planName, price, callback }) {
    window.diagLog(`openCheckout: opening modal for product: ${planName}`);
    const modal = document.getElementById('checkout-payment-modal');
    if (!modal) {
      window.diagLog("openCheckout ERROR: modal element not found!");
      return;
    }

    document.getElementById('checkout-plan-name').innerText = planName;
    document.getElementById('checkout-plan-price').innerText = price;

    // Clear mock inputs
    document.getElementById('checkout-card-num').value = '';
    document.getElementById('checkout-card-expiry').value = '';
    document.getElementById('checkout-card-cvv').value = '';

    modal.classList.add('active');
    this.checkoutCallback = callback;
    window.diagLog("openCheckout success: modal made active");
  }

  closeCheckoutModal() {
    window.diagLog("closeCheckoutModal called");
    const modal = document.getElementById('checkout-payment-modal');
    if (modal) modal.classList.remove('active');
    this.checkoutCallback = null;
  }

  confirmMockPayment() {
    window.diagLog("confirmMockPayment starting...");
    const cardNum = document.getElementById('checkout-card-num').value.trim();
    const expiry = document.getElementById('checkout-card-expiry').value.trim();
    const cvv = document.getElementById('checkout-card-cvv').value.trim();

    window.diagLog(`confirmMockPayment: inputs: Card: ${cardNum ? 'provided' : 'empty'}, Expiry: ${expiry}, CVV: ${cvv}`);
    if (!cardNum || !expiry || !cvv) {
      alert("Please fill in mock card number, expiry, and CVV fields.");
      window.diagLog("confirmMockPayment: alert triggered, missing inputs");
      return;
    }

    alert("Payment Successful — Access Granted!");
    window.diagLog("confirmMockPayment successful, closing modal");

    // Preserve the callback reference before closeCheckoutModal resets it
    const cb = this.checkoutCallback;
    this.closeCheckoutModal();

    if (typeof cb === 'function') {
      window.diagLog("confirmMockPayment: triggering callback");
      cb();
    } else {
      window.diagLog("confirmMockPayment: WARNING - checkoutCallback is not a function!");
    }
  }

  selectStudentPricingPlan(planType) {
    const student = this.currentStudent || this.mockStudents[0];
    if (!student) return;

    const planNameDisplay = planType === 'monthly' ? "Monthly Plan Subscription" : "Pay-Per-Test (One Test attempt)";
    const planPriceDisplay = planType === 'monthly' ? "₹XXX/month (TBD)" : "₹XX/attempt (TBD)";

    this.openCheckout({
      planName: planNameDisplay,
      price: planPriceDisplay,
      callback: () => {
        student.pricingPlan = planType;
        // Mark all student skills' test2Paid as true if Monthly Plan
        if (planType === 'monthly') {
          if (student.skills) {
            Object.keys(student.skills).forEach(k => {
              student.skills[k].test2Paid = true;
            });
          }
        }
        this.saveToLocalStorage();
        this.renderStudentPlans();

        // Refresh skill details if open
        if (this.activeDetailSkillKey) {
          this.openSkillDetail(this.activeDetailSkillKey);
        }
      }
    });
  }

  renderStudentPlans() {
    const student = this.currentStudent || this.mockStudents[0];
    if (!student) return;

    const monthlyCard = document.getElementById('student-plan-monthly');
    const paypertestCard = document.getElementById('student-plan-paypertest');
    const monthlyDot = document.getElementById('monthly-dot-inner');
    const paypertestDot = document.getElementById('paypertest-dot-inner');
    const statusMsg = document.getElementById('student-plan-status-message');

    if (!monthlyCard || !paypertestCard) return;

    // Reset styles
    monthlyCard.style.borderColor = 'var(--border-color)';
    paypertestCard.style.borderColor = 'var(--border-color)';
    if (monthlyDot) monthlyDot.style.background = 'transparent';
    if (paypertestDot) paypertestDot.style.background = 'transparent';

    if (student.pricingPlan === 'monthly') {
      monthlyCard.style.borderColor = 'var(--accent-cyan)';
      if (monthlyDot) monthlyDot.style.background = 'var(--accent-cyan)';
      if (statusMsg) statusMsg.innerHTML = '<span style="color: var(--accent-green); font-weight: 700;">✓ Monthly Subscription Active.</span> All skill tests unlocked.';
    } else if (student.pricingPlan === 'paypertest') {
      paypertestCard.style.borderColor = 'var(--accent-cyan)';
      if (paypertestDot) paypertestDot.style.background = 'var(--accent-cyan)';
      if (statusMsg) statusMsg.innerHTML = '<span style="color: var(--accent-green); font-weight: 700;">✓ Pay-Per-Test Selected.</span> Pay ₹XX (TBD) per proctored attempt.';
    } else {
      if (statusMsg) statusMsg.innerHTML = 'No active plan. Please select a plan above to enable proctored Test 2 verification.';
    }
  }

  checkoutPayPerTest(skillKey) {
    const student = this.currentStudent || this.mockStudents[0];
    if (!student || !student.skills || !student.skills[skillKey]) return;

    this.openCheckout({
      planName: `Calibrated Skill Test attempt — ${skillKey.toUpperCase()}`,
      price: "₹XX (TBD)",
      callback: () => {
        student.skills[skillKey].test2Paid = true;
        this.saveToLocalStorage();
        this.openSkillDetail(skillKey);
      }
    });
  }

  renderCollegeSubscriptionState() {
    const container = document.getElementById('college-sponsored-subscription-container');
    const badgeContainer = document.getElementById('college-active-plan-badge-container');
    if (!container) return;

    const isActive = !!this.currentCollege.sponsoredTestingActive;
    const activeTier = this.currentCollege.sponsoredTier;

    // Update the dynamic dashboard badge
    if (badgeContainer) {
      if (isActive) {
        badgeContainer.innerHTML = `<span class="badge badge-green" style="font-size: 13px; padding: 6px 14px; font-weight: 700; border: 1px solid rgba(16, 185, 129, 0.3);">Active Plan: ${activeTier}</span>`;
      } else {
        badgeContainer.innerHTML = `<span class="badge badge-muted" style="font-size: 13px; padding: 6px 14px; font-weight: 700; border: 1px solid var(--border-color);">No Active Plan</span>`;
      }
    }

    const tiers = [
      { index: 0, key: 'Starter Tier', price: '₹XX,XXX/season (TBD)', desc: 'Up to 100 students verification' },
      { index: 1, key: 'Growth Tier', price: '₹XX,XXX/season (TBD)', desc: 'Up to 500 students verification' },
      { index: 2, key: 'Full Campus Tier', price: '₹XX,XXX/season (TBD)', desc: 'Unlimited student verification', highlight: true }
    ];

    const activeTierObj = tiers.find(t => t.key === activeTier);
    const activeIndex = activeTierObj ? activeTierObj.index : -1;

    let tiersHtml = '';
    tiers.forEach(tier => {
      const isThisActive = isActive && (activeTier === tier.key);
      const isHigher = isActive && (tier.index > activeIndex);
      const isLowerOrSameOther = isActive && (tier.index < activeIndex) && (activeTier !== tier.key);

      let cardStyle = 'padding: 16px; border: 1px solid var(--border-color); background: var(--bg-primary); display: flex; flex-direction: column; justify-content: space-between; gap: 16px; position: relative; transition: all 0.2s ease;';
      if (tier.highlight && !isLowerOrSameOther) {
        cardStyle = 'padding: 16px; border: 2px solid var(--accent-cyan); background: var(--bg-primary); display: flex; flex-direction: column; justify-content: space-between; gap: 16px; position: relative; transition: all 0.2s ease;';
      }
      if (isLowerOrSameOther) {
        cardStyle += ' opacity: 0.4; filter: grayscale(0.8); pointer-events: none; cursor: not-allowed;';
      } else if (isThisActive) {
        cardStyle += ' border: 2px solid var(--accent-green);';
      }

      let buttonHtml = '';
      if (isThisActive) {
        buttonHtml = `
          <div style="display: flex; flex-direction: column; gap: 8px;">
            <div style="background: rgba(16, 185, 129, 0.1); color: var(--accent-green); border: 1px solid rgba(16, 185, 129, 0.3); text-align: center; padding: 8px 12px; border-radius: 8px; font-size: 11px; font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 4px;">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              Active Plan
            </div>
            <button class="btn btn-outline" style="font-size: 11px; padding: 6px 12px; width: 100%; border-color: rgba(239, 68, 68, 0.4); color: #ef4444;" onclick="app.cancelCollegeSponsoredPlan()">Cancel Plan</button>
          </div>
        `;
      } else if (isLowerOrSameOther) {
        buttonHtml = `
          <button class="btn btn-outline" style="font-size: 11px; padding: 6px 12px; width: 100%; opacity: 0.5; cursor: not-allowed;" disabled>Unavailable</button>
        `;
      } else if (isHigher) {
        buttonHtml = `
          <button class="btn btn-primary" style="font-size: 11px; padding: 6px 12px; width: 100%;" onclick="app.purchaseCollegeSponsoredTier('${tier.key}', '${tier.price}')">Upgrade Tier</button>
        `;
      } else {
        const btnClass = tier.highlight ? 'btn-primary' : 'btn-outline';
        buttonHtml = `
          <button class="btn ${btnClass}" style="font-size: 11px; padding: 6px 12px; width: 100%;" onclick="app.purchaseCollegeSponsoredTier('${tier.key}', '${tier.price}')">Activate ${tier.key.split(' ')[0]}</button>
        `;
      }

      let badgeHtml = '';
      if (tier.highlight && !isLowerOrSameOther && !isThisActive) {
        badgeHtml = `<span class="badge badge-green" style="position: absolute; top: -10px; right: 10px; font-size: 8px; padding: 2px 6px;">Best Value</span>`;
      } else if (isThisActive) {
        badgeHtml = `<span class="badge badge-green" style="position: absolute; top: -10px; right: 10px; font-size: 8px; padding: 2px 6px;">Active</span>`;
      }

      tiersHtml += `
        <div class="card" style="${cardStyle}">
          ${badgeHtml}
          <div>
            <strong style="color: ${isThisActive ? 'var(--accent-green)' : 'var(--accent-cyan)'}; font-size: 14px; display: block; margin-bottom: 4px;">${tier.key}</strong>
            <p style="font-size: 12px; color: var(--text-secondary); margin-bottom: 8px;">${tier.desc}</p>
            <div style="font-size: 18px; font-weight: 800; color: #fff;">${tier.price.split(' ')[0]} <span style="font-size: 11px; font-weight: normal; color: var(--text-muted);">(TBD)</span></div>
          </div>
          ${buttonHtml}
        </div>
      `;
    });

    // Add cancel plan helper method to class context if not present
    this.cancelCollegeSponsoredPlan = () => {
      if (confirm("Are you sure you want to cancel your sponsored testing subscription?")) {
        this.currentCollege.sponsoredTestingActive = false;
        this.currentCollege.sponsoredTier = null;

        // Persist
        const idx = this.mockColleges.findIndex(c => c.code === this.currentCollege.code);
        if (idx >= 0) {
          this.mockColleges[idx].sponsoredTestingActive = false;
          this.mockColleges[idx].sponsoredTier = null;
          localStorage.setItem('mockColleges', JSON.stringify(this.mockColleges));
        }

        this.renderCollegeSubscriptionState();
      }
    };

    container.innerHTML = `
      <div class="card" style="padding: 24px; border: 1px solid var(--border-color); background: rgba(255,255,255,0.01);">
        <div style="margin-bottom: 20px;">
          <h3 style="font-size: 18px; font-weight: 800; margin-bottom: 4px; color: #fff;">Sponsored Testing Subscription</h3>
          <p style="color: var(--text-secondary); font-size: 13px; margin-bottom: 0;">Sponsor technical verification testing fees for your batch to eliminate the financial barrier for students.</p>
        </div>
        
        <div class="plans-grid" style="gap: 16px;">
          ${tiersHtml}
        </div>
      </div>
    `;
  }

  purchaseCollegeSponsoredTier(tierName, price) {
    this.openCheckout({
      planName: `Sponsored Testing — ${tierName}`,
      price: price,
      callback: () => {
        this.currentCollege.sponsoredTestingActive = true;
        this.currentCollege.sponsoredTier = tierName;

        // Persist
        const idx = this.mockColleges.findIndex(c => c.code === this.currentCollege.code);
        if (idx >= 0) {
          this.mockColleges[idx].sponsoredTestingActive = true;
          this.mockColleges[idx].sponsoredTier = tierName;
          localStorage.setItem('mockColleges', JSON.stringify(this.mockColleges));
        }

        this.renderCollegeSubscriptionState();
      }
    });
  }

  renderRecruiterPlans() {
    const container = document.getElementById('recruiter-plans-container');
    if (!container) return;

    const hasSeasonPass = !!(this.currentRecruiter && this.currentRecruiter.seasonPassActive);
    const hasPremium = !!(this.currentRecruiter && this.currentRecruiter.premiumActive);
    const hasAnySingleCollege = !!(this.currentRecruiter && this.currentRecruiter.unlockedColleges && Object.keys(this.currentRecruiter.unlockedColleges).length > 0);

    // Determine current active tier level: 0=none, 1=single-college, 2=season pass, 3=premium
    let activeTier = 0;
    if (hasPremium) activeTier = 3;
    else if (hasSeasonPass) activeTier = 2;
    else if (hasAnySingleCollege) activeTier = 1;

    // --- Single-College Drive card ---
    let singleStyle, singleBadge, singleButton;
    if (activeTier >= 2) {
      // Higher tier active — gray out
      singleStyle = 'padding: 24px; border: 1px solid var(--border-color); opacity: 0.4; filter: grayscale(0.8); cursor: not-allowed;';
      singleBadge = '<span class="badge badge-muted" style="font-size: 10px; padding: 4px 8px;">₹X,XXX (TBD)</span>';
      singleButton = '<button class="btn btn-outline" disabled style="width: 100%; opacity: 0.5; cursor: not-allowed;">Unavailable</button>';
    } else if (activeTier === 1) {
      // This tier is active
      singleStyle = 'padding: 24px; border: 2px solid var(--accent-green); background: rgba(16, 185, 129, 0.02);';
      singleBadge = '<span class="badge badge-green" style="font-size: 10px; padding: 4px 10px; font-weight: 700; border: 1px solid rgba(16, 185, 129, 0.3);">Active</span>';
      singleButton = '<button class="btn btn-outline" disabled style="width: 100%; border-color: rgba(16, 185, 129, 0.3); color: var(--accent-green); cursor: not-allowed;"><span style="margin-right: 4px;">✓</span> Current Plan</button>';
    } else {
      // No plan active
      singleStyle = 'padding: 24px; border: 1px solid var(--border-color);';
      singleBadge = '<span class="badge badge-muted" style="font-size: 10px; padding: 4px 8px;">₹X,XXX (TBD)</span>';
      singleButton = '<button class="btn btn-outline" disabled style="width: 100%; cursor: default; opacity: 0.7;">Select Drive Below</button>';
    }

    // --- Season Pass card ---
    let seasonStyle, seasonBadge, seasonButton;
    if (activeTier === 3) {
      // Premium active — gray out season pass
      seasonStyle = 'padding: 24px; border: 1px solid var(--border-color); opacity: 0.4; filter: grayscale(0.8); cursor: not-allowed;';
      seasonBadge = '<span class="badge badge-muted" style="font-size: 10px; padding: 4px 8px;">₹XX,XXX/season (TBD)</span>';
      seasonButton = '<button class="btn btn-outline" disabled style="width: 100%; opacity: 0.5; cursor: not-allowed;">Unavailable</button>';
    } else if (activeTier === 2) {
      // Season Pass is active
      seasonStyle = 'padding: 24px; border: 2px solid var(--accent-green); background: rgba(16, 185, 129, 0.02);';
      seasonBadge = '<span class="badge badge-green" style="font-size: 10px; padding: 4px 10px; font-weight: 700; border: 1px solid rgba(16, 185, 129, 0.3);">Active Plan</span>';
      seasonButton = '<button class="btn btn-outline" disabled style="width: 100%; border-color: rgba(16, 185, 129, 0.3); color: var(--accent-green); cursor: not-allowed;"><span style="margin-right: 4px;">✓</span> Active Plan</button>';
    } else if (activeTier === 1) {
      // Lower tier active — show upgrade button
      seasonStyle = 'padding: 24px; border: 2px solid var(--accent-cyan);';
      seasonBadge = '<span class="badge badge-cyan" style="font-size: 10px; padding: 4px 8px;">₹XX,XXX/season (TBD)</span>';
      seasonButton = '<button class="btn btn-primary" onclick="app.purchaseRecruiterSeasonPass()" style="width: 100%;">⬆ Upgrade to Season Pass</button>';
    } else {
      // No plan — purchase
      seasonStyle = 'padding: 24px; border: 1px solid var(--border-color);';
      seasonBadge = '<span class="badge badge-cyan" style="font-size: 10px; padding: 4px 8px;">₹XX,XXX/season (TBD)</span>';
      seasonButton = '<button class="btn btn-primary" onclick="app.purchaseRecruiterSeasonPass()" style="width: 100%;">Purchase Season Pass</button>';
    }

    // --- AI Premium card ---
    let premiumStyle, premiumBadge, premiumButton;
    if (activeTier === 3) {
      // Premium is active
      premiumStyle = 'padding: 24px; border: 2px solid var(--accent-green); background: rgba(16, 185, 129, 0.02); position: relative;';
      premiumBadge = '<span class="badge badge-green" style="font-size: 10px; padding: 4px 10px; font-weight: 700; border: 1px solid rgba(16, 185, 129, 0.3);">Active Plan</span>';
      premiumButton = '<button class="btn btn-outline" disabled style="width: 100%; border-color: rgba(16, 185, 129, 0.3); color: var(--accent-green); cursor: not-allowed;"><span style="margin-right: 4px;">✓</span> Active Plan</button>';
    } else if (activeTier === 2) {
      // Season Pass active — can upgrade to premium
      premiumStyle = 'padding: 24px; border: 2px solid var(--accent-cyan); position: relative;';
      premiumBadge = '<span class="badge badge-cyan" style="font-size: 10px; padding: 4px 8px;">₹XX,XXX/season (TBD)</span>';
      premiumButton = '<button class="btn btn-primary" onclick="app.purchaseRecruiterPremium()" style="width: 100%;">⬆ Upgrade to Premium</button>';
    } else {
      // No qualifying plan — disabled
      premiumStyle = 'padding: 24px; opacity: 0.4; filter: grayscale(0.8); cursor: not-allowed; border: 1px solid var(--border-color); position: relative;';
      premiumBadge = '<span class="badge badge-muted">Requires Season Pass</span>';
      premiumButton = '<button class="btn btn-primary" disabled style="width: 100%; cursor: not-allowed;">Unavailable</button>';
    }

    container.innerHTML = `
      <div class="plans-grid">
        <!-- Single College Drive Access -->
        <div class="card" style="${singleStyle}">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
            <h4 style="font-size: 16px; color: #fff; margin-bottom: 0;">Single-College Drive</h4>
            ${singleBadge}
          </div>
          <p style="font-size: 13px; color: var(--text-secondary); margin-bottom: 24px;">Unlocks verified student data roster for a single selected college drive.</p>
          ${singleButton}
        </div>

        <!-- Season Pass -->
        <div class="card" style="${seasonStyle}">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
            <h4 style="font-size: 16px; color: #fff; margin-bottom: 0;">Season Pass</h4>
            ${seasonBadge}
          </div>
          <p style="font-size: 13px; color: var(--text-secondary); margin-bottom: 24px;">Unlocks sorting and student data access across all partner colleges for the drive duration.</p>
          ${seasonButton}
        </div>

        <!-- AI Cross-College Matching + Full Details (Premium) -->
        <div class="card" style="${premiumStyle}">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
            <h4 style="font-size: 16px; color: #fff; margin-bottom: 0;">AI Matching + Details</h4>
            ${premiumBadge}
          </div>
          <p style="font-size: 13px; color: var(--text-secondary); margin-bottom: 24px;">AI-based cross-college matching & full student detail access. Top-tier premium plan.</p>
          ${premiumButton}
        </div>
      </div>
    `;
  }

  purchaseRecruiterSeasonPass() {
    this.openCheckout({
      planName: "Season Pass",
      price: "₹XX,XXX/season (TBD)",
      callback: () => {
        if (!this.currentRecruiter) return;
        this.currentRecruiter.seasonPassActive = true;

        // Persist to database array & localStorage
        const idx = this.mockRecruiters.findIndex(r => r.id === this.currentRecruiter.id);
        if (idx >= 0) {
          this.mockRecruiters[idx].seasonPassActive = true;
          localStorage.setItem('mockRecruiters', JSON.stringify(this.mockRecruiters));
        }

        // Dedicated persistence key as defensive fallback
        localStorage.setItem('recruiter_season_pass_' + this.currentRecruiter.id, 'true');

        this.renderRecruiterColleges();
      }
    });
  }

  purchaseRecruiterPremium() {
    this.openCheckout({
      planName: "AI Matching + Full Details (Premium)",
      price: "₹XX,XXX/season (TBD)",
      callback: () => {
        if (!this.currentRecruiter) return;
        this.currentRecruiter.premiumActive = true;
        // Premium implicitly includes Season Pass access
        this.currentRecruiter.seasonPassActive = true;

        // Persist to database array & localStorage
        const idx = this.mockRecruiters.findIndex(r => r.id === this.currentRecruiter.id);
        if (idx >= 0) {
          this.mockRecruiters[idx].premiumActive = true;
          this.mockRecruiters[idx].seasonPassActive = true;
          localStorage.setItem('mockRecruiters', JSON.stringify(this.mockRecruiters));
        }

        // Dedicated persistence keys
        localStorage.setItem('recruiter_premium_' + this.currentRecruiter.id, 'true');
        localStorage.setItem('recruiter_season_pass_' + this.currentRecruiter.id, 'true');

        this.renderRecruiterColleges();
      }
    });
  }

  renderRecruiterColleges() {
    this.renderRecruiterPlans();

    const grid = document.getElementById('recruiter-college-grid');
    if (!grid) return;

    const isVnitUnlocked = !!(
      (this.currentRecruiter && this.currentRecruiter.unlockedColleges && this.currentRecruiter.unlockedColleges['VNIT Nagpur']) ||
      (this.currentRecruiter && this.currentRecruiter.seasonPassActive)
    );

    let vnitCardStyle = 'padding: 24px; cursor: pointer; border: 1px solid var(--border-color); transition: all 0.2s ease;';
    let vnitBadgeHtml = '<span class="badge badge-cyan" style="font-size: 10px; padding: 4px 8px;">₹X,XXX (TBD)</span>';
    let vnitActionText = 'Payment Required — Click to Purchase Access';

    if (isVnitUnlocked) {
      vnitCardStyle = 'padding: 24px; cursor: pointer; border: 2px solid var(--accent-green); background: rgba(16, 185, 129, 0.02); transition: all 0.2s ease;';
      vnitBadgeHtml = '<span class="badge badge-green" style="font-size: 10px; padding: 4px 10px; font-weight: 700; border: 1px solid rgba(16, 185, 129, 0.3);">Access Active</span>';
      vnitActionText = 'Access Granted — Click to Enter Dashboard';
    }

    grid.innerHTML = `
      <!-- VNIT Nagpur -->
      <div class="card" onclick="app.selectRecruiterCollege('VNIT Nagpur')" style="${vnitCardStyle}">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
          <h3 style="font-size: 18px; color: #fff; margin-bottom: 0;">VNIT Nagpur</h3>
          ${vnitBadgeHtml}
        </div>
        <p style="font-size: 13px; color: var(--text-secondary); margin-bottom: 16px;">Visvesvaraya National Institute of Technology. Verified student profiles roster is available for recruitment drives.</p>
        <div style="font-size: 11px; color: ${isVnitUnlocked ? 'var(--accent-green)' : 'var(--text-muted)'}; font-weight: ${isVnitUnlocked ? '700' : 'normal'};">${vnitActionText}</div>
      </div>

      <!-- BITS Pilani -->
      <div class="card" style="padding: 24px; opacity: 0.4; filter: grayscale(0.8); cursor: not-allowed; border: 1px solid var(--border-color); pointer-events: none;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
          <h3 style="font-size: 18px; color: var(--text-secondary); margin-bottom: 0;">BITS Pilani</h3>
          <span class="badge badge-muted">Coming Soon</span>
        </div>
        <p style="font-size: 13px; color: var(--text-secondary); margin-bottom: 16px;">Birla Institute of Technology and Science. Integration in progress.</p>
        <div style="font-size: 11px; color: var(--text-muted);">Unavailable</div>
      </div>

      <!-- SRM University -->
      <div class="card" style="padding: 24px; opacity: 0.4; filter: grayscale(0.8); cursor: not-allowed; border: 1px solid var(--border-color); pointer-events: none;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
          <h3 style="font-size: 18px; color: var(--text-secondary); margin-bottom: 0;">SRM University</h3>
          <span class="badge badge-muted">Not Yet Onboarded</span>
        </div>
        <p style="font-size: 13px; color: var(--text-secondary); margin-bottom: 16px;">SRM Institute of Science and Technology. Onboarding scheduled for Q3.</p>
        <div style="font-size: 11px; color: var(--text-muted);">Unavailable</div>
      </div>

      <!-- Presidency University -->
      <div class="card" style="padding: 24px; opacity: 0.4; filter: grayscale(0.8); cursor: not-allowed; border: 1px solid var(--border-color); pointer-events: none;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
          <h3 style="font-size: 18px; color: var(--text-secondary); margin-bottom: 0;">Presidency University</h3>
          <span class="badge badge-muted">Coming Soon</span>
        </div>
        <p style="font-size: 13px; color: var(--text-secondary); margin-bottom: 16px;">Presidency University. Scheduled drive onboarding active next week.</p>
        <div style="font-size: 11px; color: var(--text-muted);">Unavailable</div>
      </div>
    `;
  }
}

// Global initialization
window.app = new VerdictApp();
