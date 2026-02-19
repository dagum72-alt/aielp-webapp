-- Insert sample cohorts
INSERT OR IGNORE INTO cohorts (cohort_number, start_date, end_date, capacity, status) VALUES 
  (1, '2024-03-01', '2024-05-31', 30, 'recruiting'),
  (2, '2024-06-01', '2024-08-31', 30, 'planning');

-- Insert sample applications for testing
INSERT OR IGNORE INTO applications (
  name, email, phone, company, position,
  revenue_scale, employee_count, industry,
  ai_adoption_stage, ai_use_cases,
  leader_type, role_focus,
  participation_purpose, expected_outcome,
  ai_tools_used, technical_level, learning_goals,
  registration_type, payment_amount,
  status, crm_stage
) VALUES 
  (
    '김철수', 'ceo@example.com', '010-1234-5678',
    '테크스타트업 주식회사', 'CEO',
    '10-50억', '50-100명', '소프트웨어/IT',
    'partial_use', '["ChatGPT 활용", "업무 자동화"]',
    'strategic_outsource', 'strategy',
    'AI를 활용한 사업 전략 수립', '조직 전체 AI 도입 로드맵 완성',
    '["ChatGPT", "Notion AI"]', 'intermediate', '["AI 전략 수립", "개발자 협업"]',
    'early_bird', 2200000,
    'approved', 'qualified'
  ),
  (
    '이영희', 'cto@startup.com', '010-2345-6789',
    '혁신솔루션 주식회사', 'CTO',
    '1-10억', '10-50명', '소프트웨어/IT',
    'internal_team', '["사내 AI 도구 개발", "고객 서비스 자동화"]',
    'direct_execution', 'development',
    '최신 AI 기술 학습 및 조직 적용', 'AI 에이전트 직접 구축',
    '["Claude", "OpenAI API", "LangChain"]', 'advanced', '["AI 개발 역량", "프로덕트 설계"]',
    'regular', 2800000,
    'submitted', 'lead'
  ),
  (
    '박지성', 'director@corp.com', '010-3456-7890',
    '글로벌컨설팅 주식회사', '전무이사',
    '100억 이상', '500명 이상', '컨설팅',
    'experiment', '["고객 리포트 자동화", "데이터 분석"]',
    'team_collaboration', 'execution',
    '컨설팅 업무의 AI 혁신', '고객사 AI 도입 컨설팅 역량 강화',
    '["ChatGPT", "Midjourney", "Perplexity"]', 'intermediate', '["AI 전략 설계", "비즈니스 모델"]',
    'corporate', 2520000,
    'submitted', 'lead'
  );
