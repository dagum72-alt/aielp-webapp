-- Applications table (지원서 데이터)
CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  
  -- 기본 정보
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  company TEXT NOT NULL,
  position TEXT NOT NULL,
  
  -- 조직 정보
  revenue_scale TEXT, -- '1억 미만', '1-10억', '10-50억', '50-100억', '100억 이상'
  employee_count TEXT, -- '10명 미만', '10-50명', '50-100명', '100-500명', '500명 이상'
  industry TEXT,
  
  -- AI 도입 현황
  ai_adoption_stage TEXT NOT NULL, -- 'not_started', 'partial_use', 'experiment', 'internal_team'
  ai_use_cases TEXT, -- JSON array
  
  -- 리더 유형 분류
  leader_type TEXT NOT NULL, -- 'direct_execution', 'strategic_outsource', 'team_collaboration'
  role_focus TEXT NOT NULL, -- 'strategy', 'execution', 'development', 'outsource'
  
  -- 지원 동기
  participation_purpose TEXT NOT NULL,
  expected_outcome TEXT NOT NULL,
  specific_challenges TEXT,
  
  -- AI 경험 및 역량
  ai_tools_used TEXT, -- JSON array
  technical_level TEXT, -- 'beginner', 'intermediate', 'advanced'
  learning_goals TEXT, -- JSON array
  
  -- 등록 정보
  registration_type TEXT NOT NULL, -- 'early_bird', 'regular', 'corporate', 'alumni_referral'
  payment_amount INTEGER NOT NULL,
  payment_status TEXT DEFAULT 'pending', -- 'pending', 'confirmed', 'cancelled'
  payment_method TEXT, -- 'card', 'bank_transfer', 'invoice'
  
  -- 추천인 정보
  referrer_name TEXT,
  referrer_email TEXT,
  
  -- 메타데이터
  status TEXT DEFAULT 'submitted', -- 'submitted', 'reviewed', 'approved', 'rejected', 'enrolled'
  tags TEXT, -- JSON array for CRM segmentation
  notes TEXT, -- 관리자 메모
  
  -- 자동화 필드
  crm_stage TEXT DEFAULT 'lead', -- 'lead', 'qualified', 'enrolled', 'graduated'
  last_contact_date DATETIME,
  next_followup_date DATETIME,
  
  -- 타임스탬프
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE(email)
);

-- Contact History table (CRM 자동화 이력)
CREATE TABLE IF NOT EXISTS contact_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  application_id INTEGER NOT NULL,
  
  contact_type TEXT NOT NULL, -- 'email', 'sms', 'phone', 'meeting'
  subject TEXT,
  content TEXT,
  
  sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  opened_at DATETIME,
  clicked_at DATETIME,
  
  automation_trigger TEXT, -- 'welcome', 'reminder', 'followup', 'manual'
  
  FOREIGN KEY (application_id) REFERENCES applications(id)
);

-- Program Cohorts table (기수 관리)
CREATE TABLE IF NOT EXISTS cohorts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  
  cohort_number INTEGER NOT NULL UNIQUE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  
  capacity INTEGER DEFAULT 30,
  enrolled_count INTEGER DEFAULT 0,
  
  status TEXT DEFAULT 'planning', -- 'planning', 'recruiting', 'in_progress', 'completed'
  
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Enrollment table (실제 등록 학생)
CREATE TABLE IF NOT EXISTS enrollments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  
  application_id INTEGER NOT NULL UNIQUE,
  cohort_id INTEGER NOT NULL,
  
  enrollment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  completion_status TEXT DEFAULT 'active', -- 'active', 'completed', 'dropped'
  completion_date DATETIME,
  
  attendance_rate REAL DEFAULT 0.0,
  satisfaction_score INTEGER, -- 1-5
  
  FOREIGN KEY (application_id) REFERENCES applications(id),
  FOREIGN KEY (cohort_id) REFERENCES cohorts(id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_applications_email ON applications(email);
CREATE INDEX IF NOT EXISTS idx_applications_status ON applications(status);
CREATE INDEX IF NOT EXISTS idx_applications_leader_type ON applications(leader_type);
CREATE INDEX IF NOT EXISTS idx_applications_registration_type ON applications(registration_type);
CREATE INDEX IF NOT EXISTS idx_applications_created_at ON applications(created_at);
CREATE INDEX IF NOT EXISTS idx_contact_history_application_id ON contact_history(application_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_cohort_id ON enrollments(cohort_id);
