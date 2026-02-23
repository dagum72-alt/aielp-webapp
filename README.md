# AIELP 최고위과정 수강신청 시스템

## 프로젝트 개요
- **이름**: AIELP 최고위과정 (AI Executive Leadership Program)
- **목표**: CEO, 임원, 전문자격사를 위한 고급 AI 리더십 교육 프로그램 수강 신청 및 관리 시스템
- **특징**: 전략 선발형 구조, 리더 유형 자동 분류, CRM 자동화 흐름

## 주요 기능

### ✅ 현재 완료된 기능

1. **최고위 과정 랜딩 페이지**
   - WHY → WHO → WHAT → RESULT → APPLY 퍼널 구조
   - CEO급 타겟 고급 디자인
   - 전략 선발형 포지셔닝
   - 가격 전략 구조 (얼리버드/일반/법인 등록)

2. **지원서 시스템**
   - 20개 이상의 심층 질문
   - 리더 유형 자동 분류 (직접 실행형/전략 수립형/팀 협업형)
   - AI 도입 현황 진단
   - 등록 유형별 가격 차별화

3. **관리자 대시보드**
   - 실시간 통계 (총 지원자, 상태별 분포)
   - 차트 시각화 (Chart.js)
   - 지원자 목록 및 필터링
   - 지원자 상세 정보 모달
   - **개별 지원자 삭제 기능** ✨ NEW
   - **전체 지원자 삭제 (데이터 초기화)** ✨ NEW
   - **CSV 내보내기 (구글 스프레드시트 연동)** ✨ NEW

4. **데이터베이스 구조**
   - Applications: 지원자 정보 (기본 정보, 조직 정보, AI 현황, 리더 유형)
   - Contact History: CRM 자동화 이력
   - Cohorts: 기수 관리
   - Enrollments: 실제 등록 학생

### 📋 현재 기능 진입 URL

#### 사용자 페이지
- **메인 랜딩**: `/` - AIELP 소개 및 수강 안내
- **지원서 작성**: `/apply` - 전략 리더 지원서 폼
  - Query parameters: `?type=early_bird|regular|corporate|alumni_referral`

#### 관리자 페이지
- **로그인**: `/admin/login` - 관리자 인증 (ID: admin, PW: 8888)
- **대시보드**: `/admin` - 지원자 관리, 통계, CRM

#### API 엔드포인트
- `POST /api/apply` - 지원서 제출
  - 필수 파라미터: name, email, phone, company, position, ai_adoption_stage, leader_type, role_focus, participation_purpose, expected_outcome, registration_type, payment_amount
- `GET /api/applications` - 지원자 목록 조회
  - Query: `?status=submitted&leader_type=direct_execution`
- `GET /api/applications/:id` - 지원자 상세 조회
- `DELETE /api/applications/:id` - 개별 지원자 삭제 ✨ NEW
- `DELETE /api/applications` - 전체 지원자 삭제 ✨ NEW
- `GET /api/applications/export/csv` - CSV 파일 다운로드 ✨ NEW
- `GET /api/stats` - 통계 데이터 조회

## 공개 URL

### 🌐 현재 배포된 URL
- **메인 페이지**: https://3000-i52iign63qmv51dy27z4j-5185f4aa.sandbox.novita.ai
- **지원서 페이지**: https://3000-i52iign63qmv51dy27z4j-5185f4aa.sandbox.novita.ai/apply
- **관리자 대시보드**: https://3000-i52iign63qmv51dy27z4j-5185f4aa.sandbox.novita.ai/admin

### 📱 테스트 계정
- **관리자 계정**: 
  - ID: `admin`
  - PW: `8888`
  - 이메일: dagum72@gmail.com
- **샘플 지원자 데이터**: 연습용 데이터는 "전체 삭제" 버튼으로 초기화 가능

## 데이터 아키텍처

### 데이터 모델

#### Applications (지원서)
```
- 기본 정보: 이름, 이메일, 연락처, 회사, 직책
- 조직 정보: 매출 규모, 직원 수, 업종
- AI 도입 현황: 도입 단계, 사용 도구, 기술 수준
- 리더 유형: direct_execution | strategic_outsource | team_collaboration
- 참여 동기: 목적, 기대 결과, 현재 과제
- 등록 정보: 등록 유형, 결제 금액, 결제 상태
- CRM 메타: 상태, 단계, 태그, 메모
```

#### Contact History (연락 이력)
```
- 연락 유형: email, sms, phone, meeting
- 자동화 트리거: welcome, reminder, followup
- 추적: 발송, 열람, 클릭 시간
```

### 스토리지 서비스
- **Cloudflare D1 (SQLite)**: 지원자 데이터, CRM 이력, 기수 관리
- **로컬 개발**: `.wrangler/state/v3/d1` (SQLite local)

## 데이터 흐름

1. **지원서 제출**: 사용자 → `/apply` 폼 작성 → `POST /api/apply` → D1 DB 저장
2. **자동 분류**: 리더 유형, AI 도입 단계 자동 태그 생성
3. **CRM 흐름**: 지원서 제출 → 이메일 발송 (예정) → 상담 유도 → 등록 확정
4. **관리자 확인**: `/admin` 대시보드 → 통계 확인 → 지원자 상세 조회 → 상태 업데이트

## 사용자 가이드

### 지원자 (리더)

1. **메인 페이지 방문**: 랜딩 페이지에서 AIELP 소개 확인
2. **등록 유형 선택**: 얼리버드(220만원), 일반(280만원), 법인(252만원), 동문 추천(252만원)
3. **지원서 작성**: 약 10분 소요
   - 기본 정보 (6개 항목)
   - 조직 정보 (3개 항목)
   - AI 도입 현황 (3개 항목)
   - 리더 유형 진단 (3개 항목)
   - 참여 동기 (4개 항목)
   - 등록 정보 (2개 항목)
4. **제출 완료**: 담당자가 영업일 기준 1-2일 내 연락

### 관리자

1. **대시보드 접속**: `/admin/login` (ID: admin, PW: 8888)
2. **통계 확인**: 총 지원자, 상태별/유형별 분포
3. **지원자 관리**:
   - 필터링: 상태, 리더 유형
   - 상세 보기: 클릭하여 전체 정보 확인
   - **개별 삭제**: 각 지원자 행의 "삭제" 버튼 클릭 ✨ NEW
   - **전체 삭제**: 연습용 데이터 초기화 (2단계 확인) ✨ NEW
4. **데이터 분석**: Chart.js로 시각화된 차트 확인
5. **데이터 내보내기**: ✨ NEW
   - **CSV 내보내기** 버튼 클릭
   - 파일 다운로드: `AIELP_applicants_YYYY-MM-DD.csv`
   - **구글 스프레드시트로 가져오기**:
     - Google Drive → 파일 업로드 → 스프레드시트로 열기
     - 또는 Google Sheets → 파일 → 가져오기 → CSV 선택
   - 상세 가이드: [GOOGLE_SHEETS_GUIDE.md](./GOOGLE_SHEETS_GUIDE.md)

## 배포 상태

- **플랫폼**: Cloudflare Pages (예정)
- **현재 상태**: ✅ 로컬 개발 환경 완료
- **기술 스택**: 
  - Backend: Hono + TypeScript
  - Frontend: TailwindCSS + Vanilla JS
  - Database: Cloudflare D1 (SQLite)
  - Charts: Chart.js
  - Export: CSV (UTF-8 BOM for Excel compatibility)
- **마지막 업데이트**: 2026-02-23

## 개발 환경 설정

### 로컬 실행

```bash
# 의존성 설치
npm install

# 데이터베이스 마이그레이션
npm run db:migrate:local

# 테스트 데이터 삽입
npm run db:seed

# 빌드
npm run build

# 개발 서버 시작 (PM2)
pm2 start ecosystem.config.cjs

# 서비스 확인
curl http://localhost:3000

# PM2 로그 확인
pm2 logs aielp-webapp --nostream
```

### 데이터베이스 관리

```bash
# 로컬 DB 초기화
npm run db:reset

# 로컬 DB 쿼리 실행
npx wrangler d1 execute webapp-production --local --command="SELECT * FROM applications"

# 마이그레이션 적용
npm run db:migrate:local
```

### 배포 (Cloudflare Pages)

```bash
# 프로덕션 빌드
npm run build

# D1 데이터베이스 생성
npx wrangler d1 create webapp-production

# wrangler.jsonc에 database_id 입력

# 프로덕션 마이그레이션
npx wrangler d1 migrations apply webapp-production

# Cloudflare Pages에 배포
npm run deploy
```

## 향후 개발 계획

### 🚧 미구현 기능

1. **CRM 자동화 강화**
   - 자동 이메일/SMS 발송
   - 단계별 자동 상태 변경
   - 리마인더 시스템

2. **결제 시스템 통합**
   - 카드 결제 연동
   - 계좌 이체 확인
   - 세금계산서 자동 발행

3. **수료 후 관리**
   - 동문 네트워크 시스템
   - 분기별 AI 브리핑
   - 프리미엄 컨설팅 연결

4. **고급 분석**
   - 전환율 분석
   - A/B 테스트
   - 리드 스코어링

## 권장 다음 단계

1. **CRM 자동화 구현**
   - SendGrid/Mailgun API 통합
   - 이메일 템플릿 설계
   - 자동 발송 트리거 설정

2. **결제 시스템 추가**
   - Stripe/Toss Payments 연동
   - 결제 상태 추적
   - 영수증 자동 발송

3. **Cloudflare Pages 배포**
   - 프로덕션 D1 데이터베이스 설정
   - 커스텀 도메인 연결
   - 환경 변수 설정

4. **보안 강화**
   - 관리자 인증 시스템
   - API 인증 토큰
   - Rate limiting

## 프로젝트 구조

```
webapp/
├── src/
│   ├── index.tsx          # 메인 앱 + API 라우트
│   ├── apply.tsx          # 지원서 페이지
│   └── admin.tsx          # 관리자 대시보드
├── migrations/
│   └── 0001_initial_schema.sql  # DB 스키마
├── public/
│   └── static/
│       └── images/        # 이미지 파일
├── .wrangler/             # 로컬 D1 데이터베이스
├── ecosystem.config.cjs   # PM2 설정
├── wrangler.jsonc         # Cloudflare 설정
├── package.json           # 의존성 및 스크립트
├── seed.sql               # 테스트 데이터
├── README.md              # 본 문서
└── GOOGLE_SHEETS_GUIDE.md # 구글 스프레드시트 가이드 ✨ NEW
```

## 라이선스

이 프로젝트는 AIELP 최고위과정 전용 시스템입니다.

## 연락처

- **프로젝트**: AIELP - AI Executive Leadership Program
- **목적**: AI 리더 양성 교육 수강 신청 시스템
