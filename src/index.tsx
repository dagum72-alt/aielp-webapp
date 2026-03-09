import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'
import applyRoutes from './apply'
import adminRoutes from './admin'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import { createMiddleware } from 'hono/factory'

type Bindings = {
  DB: D1Database;
}

const app = new Hono<{ Bindings: Bindings }>()

// CORS 설정 - credentials 허용
app.use('/api/*', cors({
  origin: (origin) => origin,  // 모든 origin 허용 (개발용)
  credentials: true,
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}))

// Auth middleware
const authMiddleware = createMiddleware(async (c, next) => {
  const session = getCookie(c, 'admin_session')
  if (session !== 'authenticated') {
    return c.redirect('/admin/login')
  }
  await next()
})

// Static files
app.use('/static/*', serveStatic({ root: './public' }))

// 라우트 등록
app.route('/apply', applyRoutes)

// 로그인 API (미들웨어보다 먼저)
app.post('/api/admin/login', async (c) => {
  const { username, password } = await c.req.json()
  
  console.log('Login attempt:', { username, password })
  
  // 인증 확인 (ID: admin, PW: 8888)
  if (username === 'admin' && password === '8888') {
    // 쿠키 설정 - PC 브라우저 호환성을 위해 단순화
    setCookie(c, 'admin_session', 'authenticated', {
      path: '/',
      maxAge: 60 * 60 * 24, // 24시간
      httpOnly: false,  // JavaScript에서 접근 가능하도록
      sameSite: 'Lax'   // 보안과 호환성 균형
    })
    console.log('Login successful, cookie set with httpOnly=false, sameSite=Lax')
    
    // 쿠키가 설정되었음을 응답에 명시
    return c.json({ 
      success: true,
      message: 'Login successful',
      cookie_set: true
    })
  }
  
  console.log('Login failed')
  return c.json({ success: false, message: '아이디 또는 비밀번호가 올바르지 않습니다.' }, 401)
})

// 로그아웃 API
app.get('/api/admin/logout', (c) => {
  deleteCookie(c, 'admin_session', { path: '/' })
  return c.redirect('/admin/login')
})

// 테스트 페이지: 관리자 API 테스트
app.get('/admin/test', async (c) => {
  const { env } = c
  
  // 데이터베이스 직접 조회
  const total = await env.DB.prepare('SELECT COUNT(*) as count FROM applications').first()
  const applications = await env.DB.prepare('SELECT * FROM applications LIMIT 5').all()
  
  return c.html(`
    <!DOCTYPE html>
    <html lang="ko">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>관리자 API 테스트</title>
        <script src="https://cdn.tailwindcss.com"></script>
    </head>
    <body class="bg-gray-100 p-8">
        <div class="max-w-4xl mx-auto bg-white p-8 rounded-xl shadow-lg">
            <h1 class="text-3xl font-bold mb-6">관리자 API 테스트</h1>
            
            <div class="mb-6">
                <h2 class="text-xl font-bold mb-2">데이터베이스 직접 조회:</h2>
                <pre class="bg-gray-100 p-4 rounded">${JSON.stringify({ total, applications: applications.results }, null, 2)}</pre>
            </div>
            
            <div class="mb-6">
                <h2 class="text-xl font-bold mb-2">API 호출 테스트:</h2>
                <button id="testStats" class="bg-blue-600 text-white px-4 py-2 rounded mr-2">통계 API 테스트</button>
                <button id="testApps" class="bg-green-600 text-white px-4 py-2 rounded">지원자 API 테스트</button>
                <div id="result" class="mt-4 bg-gray-100 p-4 rounded"></div>
            </div>
            
            <div class="mb-6">
                <h2 class="text-xl font-bold mb-2">쿠키 상태:</h2>
                <pre id="cookies" class="bg-gray-100 p-4 rounded"></pre>
            </div>
            
            <a href="/admin" class="text-blue-600 hover:underline">← 관리자 대시보드로 이동</a>
        </div>
        
        <script src="https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js"></script>
        <script>
            axios.defaults.withCredentials = true;
            
            document.getElementById('cookies').textContent = 'Cookies: ' + document.cookie;
            
            document.getElementById('testStats').onclick = async () => {
                const result = document.getElementById('result');
                try {
                    result.textContent = 'Loading...';
                    const response = await axios.get('/api/stats');
                    result.textContent = JSON.stringify(response.data, null, 2);
                } catch (error) {
                    result.textContent = 'Error: ' + error.message + '\\n' + JSON.stringify(error.response?.data, null, 2);
                }
            };
            
            document.getElementById('testApps').onclick = async () => {
                const result = document.getElementById('result');
                try {
                    result.textContent = 'Loading...';
                    const response = await axios.get('/api/applications');
                    result.textContent = JSON.stringify(response.data, null, 2);
                } catch (error) {
                    result.textContent = 'Error: ' + error.message + '\\n' + JSON.stringify(error.response?.data, null, 2);
                }
            };
        </script>
    </body>
    </html>
  `)
})

// 관리자 미들웨어: /admin으로 시작하는 모든 경로에 적용 (API 제외)
app.use('/admin*', async (c, next) => {
  const path = c.req.path
  
  // /admin/login은 인증 체크 제외
  if (path === '/admin/login') {
    console.log('Login page - no auth required')
    await next()
    return
  }
  
  const session = getCookie(c, 'admin_session')
  console.log('Auth middleware:', { path, session, hasSession: !!session })
  
  if (session !== 'authenticated') {
    console.log('Not authenticated, redirecting to login')
    return c.redirect('/admin/login')
  }
  
  console.log('Authenticated, proceeding')
  await next()
})

// 로그인 페이지 (인증 필요 없음)
app.get('/admin/login', (c) => {
  return c.html(`
    <!DOCTYPE html>
    <html lang="ko">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>관리자 로그인 - AIELP</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&display=swap" rel="stylesheet">
        <style>
          body { font-family: 'Noto Sans KR', sans-serif; }
        </style>
    </head>
    <body style="background: linear-gradient(135deg, #093274 0%, #ace3fc 100%);" class="min-h-screen flex items-center justify-center p-4">
        <div class="bg-white rounded-lg shadow-2xl p-8 w-full max-w-md">
            <div class="text-center mb-8">
                <h1 class="text-3xl font-bold" style="color: #093274;">AIELP 관리자</h1>
                <p class="text-gray-600 mt-2">로그인이 필요합니다</p>
            </div>
            
            <form id="loginForm" class="space-y-6">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">아이디</label>
                    <input type="text" id="username" name="username" required
                           class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">비밀번호</label>
                    <input type="password" id="password" name="password" required
                           class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                </div>
                
                <div id="errorMessage" class="hidden text-red-600 text-sm text-center"></div>
                
                <button type="submit"
                        style="background: #093274;"
                        class="w-full text-white py-3 px-6 rounded-lg font-medium hover:opacity-90 transition-opacity">
                    로그인
                </button>
            </form>
            
            <div class="mt-6 text-center">
                <a href="/" class="text-sm" style="color: #fd6f22;">← 메인 페이지로 돌아가기</a>
            </div>
        </div>
        
        <script>
        document.getElementById('loginForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            const errorDiv = document.getElementById('errorMessage');
            
            console.log('로그인 시도:', { username, password });
            errorDiv.classList.add('hidden');
            
            try {
                const response = await fetch('/api/admin/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password }),
                    credentials: 'include'
                });
                
                console.log('응답 상태:', response.status);
                
                const result = await response.json();
                console.log('응답 데이터:', result);
                
                if (result.success) {
                    console.log('✅ 로그인 성공!');
                    
                    // 방법 1: 세션 스토리지에 저장 (백업용)
                    sessionStorage.setItem('admin_session', 'authenticated');
                    console.log('세션 스토리지 저장 완료');
                    
                    // 방법 2: JavaScript로 쿠키 직접 설정 (24시간 유효)
                    const expires = new Date();
                    expires.setTime(expires.getTime() + (24 * 60 * 60 * 1000));
                    document.cookie = 'admin_session=authenticated; expires=' + expires.toUTCString() + '; path=/; SameSite=Lax';
                    console.log('쿠키 설정 완료:', document.cookie);
                    
                    // 방법 3: 로컬 스토리지에도 저장 (추가 백업)
                    localStorage.setItem('admin_logged_in', 'true');
                    localStorage.setItem('admin_login_time', Date.now().toString());
                    
                    console.log('모든 인증 정보 저장 완료!');
                    console.log('3초 후 관리자 페이지로 이동합니다...');
                    
                    // 확실한 저장을 위해 약간의 대기 시간
                    await new Promise(resolve => setTimeout(resolve, 500));
                    
                    // 리다이렉트
                    window.location.href = '/admin';
                } else {
                    errorDiv.textContent = result.message || '로그인 실패';
                    errorDiv.classList.remove('hidden');
                }
            } catch (error) {
                console.error('로그인 에러:', error);
                errorDiv.textContent = '서버 오류가 발생했습니다: ' + error.message;
                errorDiv.classList.remove('hidden');
            }
        });
        </script>
    </body>
    </html>
  `)
})

// 관리자 라우트 등록
app.route('/admin', adminRoutes)

// 뉴스 상세 페이지: 강사진 소개 (TODO: 실제 이미지 파일 업로드 필요)
app.get('/news/instructors', (c) => {
  return c.html(`
    <!DOCTYPE html>
    <html lang="ko">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>AIELP 2기 강사진 소개</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;700;900&display=swap" rel="stylesheet">
        <style>body { font-family: 'Noto Sans KR', sans-serif; }</style>
    </head>
    <body class="bg-gray-50">
        <div class="max-w-5xl mx-auto px-4 py-12">
            <div class="mb-8">
                <a href="/" class="text-[#fd6f22] hover:underline">← 메인으로 돌아가기</a>
            </div>
            <h1 class="text-2xl md:text-3xl font-black text-gray-900 mb-6">AIELP 2기 강사진 소개</h1>
            <div class="bg-white p-8 rounded-xl shadow-lg mb-6">
                <p class="text-gray-600 mb-6">AI Executive Leadership Program 2기 전문 강사진을 소개합니다.</p>
                
                <!-- 강사진 카드뉴스 이미지 -->
                <div class="mb-6">
                    <img src="/static/images/instructors_1.png" alt="AIELP 2기 강사진 소개" class="w-full rounded-lg shadow-md">
                </div>
                
                <!-- 강의 계획표 다운로드 버튼 -->
                <div class="mt-6 pt-6 border-t border-gray-200">
                    <h2 class="text-xl font-bold text-gray-900 mb-4">
                        <i class="fas fa-calendar-alt text-[#093274] mr-2"></i>
                        강의 계획표
                    </h2>
                    <p class="text-gray-600 mb-4">
                        AIELP 2기 전체 강의 일정과 주제별 상세 내용을 확인하세요.
                    </p>
                    
                    <!-- 강의 계획표 이미지 -->
                    <div class="mb-6 space-y-4">
                        <img src="/static/images/aielp_2gi_schedule_1.png" alt="AIELP 2기 강의 계획표 1" class="w-full rounded-lg shadow-md border border-gray-200">
                        <img src="/static/images/aielp_2gi_schedule_2.png" alt="AIELP 2기 강의 계획표 2" class="w-full rounded-lg shadow-md border border-gray-200">
                    </div>
                    
                    <!-- PDF 다운로드 버튼 -->
                    <a href="/static/AIELP_2기_강의계획표.pdf" 
                       download="AIELP_2기_강의계획표.pdf"
                       class="inline-flex items-center px-6 py-3 rounded-lg font-semibold text-white transition-all hover:opacity-90 shadow-lg"
                       style="background: linear-gradient(135deg, #093274 0%, #fd6f22 100%);">
                        <i class="fas fa-download mr-2"></i>
                        강의 계획표 다운로드 (PDF)
                    </a>
                </div>
            </div>
            <div class="bg-blue-50 border-l-4 border-[#093274] p-6 rounded-lg">
                <p class="text-gray-700">
                    <i class="fas fa-info-circle text-[#093274] mr-2"></i>
                    문의: 010-4608-5799 | hkaiedu@naver.com
                </p>
            </div>
        </div>
    </body>
    </html>
  `)
})

// 뉴스 상세 페이지: 프로모션 혜택 (TODO: 실제 이미지 파일 업로드 필요)
app.get('/news/promotion', (c) => {
  return c.html(`
    <!DOCTYPE html>
    <html lang="ko">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>2월 28일까지 특별 가격</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;700;900&display=swap" rel="stylesheet">
        <style>body { font-family: 'Noto Sans KR', sans-serif; }</style>
    </head>
    <body class="bg-gray-50">
        <div class="max-w-5xl mx-auto px-4 py-12">
            <div class="mb-8">
                <a href="/" class="text-[#fd6f22] hover:underline">← 메인으로 돌아가기</a>
            </div>
            <h1 class="text-2xl md:text-3xl font-black text-gray-900 mb-6">2월 28일까지 특별 가격</h1>
            <div class="bg-white p-8 rounded-xl shadow-lg mb-6">
                <h2 class="text-2xl font-bold text-gray-900 mb-4">얼리버드 특별 할인</h2>
                <p class="text-gray-700 mb-4">
                    AIELP 제2기 등록 시 2월 28일까지 특별 가격을 제공합니다.
                </p>
                
                <!-- AIELP 2기 과정 안내 카드뉴스 -->
                <div class="my-6">
                    <img src="/static/images/course_info.png" alt="AIELP 2기 과정 안내" class="w-full rounded-lg shadow-md">
                </div>
                
                <div class="grid md:grid-cols-2 gap-6 my-6">
                    <div class="bg-gradient-to-br from-[#fd6f22] to-orange-400 p-6 rounded-lg text-white">
                        <div class="text-sm mb-2">SPECIAL PRICE</div>
                        <div class="text-4xl font-black mb-2">250만원</div>
                        <div class="text-sm">정상가 280만원 → 30만원 할인</div>
                    </div>
                    <div class="bg-gradient-to-br from-[#093274] to-blue-600 p-6 rounded-lg text-white">
                        <div class="text-sm mb-2">EARLY BIRD</div>
                        <div class="text-4xl font-black mb-2">220만원</div>
                        <div class="text-sm">선착순 10명 한정 (60만원 할인)</div>
                    </div>
                </div>
            </div>
            <div class="bg-yellow-50 border-l-4 border-[#fd6f22] p-6 rounded-lg mb-6">
                <h3 class="font-bold text-gray-900 mb-2">혜택 안내</h3>
                <ul class="text-gray-700 space-y-2">
                    <li>✓ 13주 전체 과정 수강</li>
                    <li>✓ 1:1 맞춤 AI 전략 컨설팅</li>
                    <li>✓ AI 업무 에이전트 제공</li>
                    <li>✓ 13주 무결석 시 기업홍보영상 제작</li>
                </ul>
            </div>
            <div class="text-center">
                <a href="/apply?type=special_early" class="inline-block px-10 py-4 bg-[#fd6f22] text-white font-bold rounded-lg hover:opacity-90 transition">
                    지금 바로 지원하기 →
                </a>
            </div>
        </div>
    </body>
    </html>
  `)
})

// 뉴스 상세 페이지: 기업홍보영상 샘플
app.get('/news/corporate-video', (c) => {
  return c.html(`
    <!DOCTYPE html>
    <html lang="ko">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>기업홍보영상 샘플</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;700;900&display=swap" rel="stylesheet">
        <style>body { font-family: 'Noto Sans KR', sans-serif; }</style>
    </head>
    <body class="bg-gray-50">
        <div class="max-w-5xl mx-auto px-4 py-12">
            <div class="mb-8">
                <a href="/" class="text-[#fd6f22] hover:underline">← 메인으로 돌아가기</a>
            </div>
            <h1 class="text-2xl md:text-3xl font-black text-gray-900 mb-6">13주 무결석자 혜택</h1>
            <div class="bg-white p-8 rounded-xl shadow-lg mb-6">
                <h2 class="text-2xl font-bold text-gray-900 mb-4">기업홍보영상 제작 샘플</h2>
                <p class="text-gray-700 mb-6">
                    AIELP 13주 전 과정을 무결석으로 수료하시면 귀사의 기업홍보영상을 제작해드립니다.
                </p>
                
                <!-- YouTube Video Embed 1 -->
                <div class="mb-8">
                    <h3 class="text-xl font-bold text-gray-900 mb-3">샘플 영상 1</h3>
                    <div class="relative mb-6" style="padding-bottom: 56.25%; height: 0;">
                        <iframe 
                            src="https://www.youtube.com/embed/PmKVbepjZDM" 
                            frameborder="0" 
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                            allowfullscreen
                            class="absolute top-0 left-0 w-full h-full rounded-lg shadow-lg"
                        ></iframe>
                    </div>
                </div>
                
                <!-- YouTube Video Embed 2 -->
                <div class="mb-8">
                    <h3 class="text-xl font-bold text-gray-900 mb-3">샘플 영상 2</h3>
                    <div class="relative mb-6" style="padding-bottom: 56.25%; height: 0;">
                        <iframe 
                            src="https://www.youtube.com/embed/_6GyA2I5Hp0" 
                            frameborder="0" 
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                            allowfullscreen
                            class="absolute top-0 left-0 w-full h-full rounded-lg shadow-lg"
                        ></iframe>
                    </div>
                </div>
                
                <div class="bg-blue-50 p-6 rounded-lg">
                    <h3 class="font-bold text-gray-900 mb-3">영상 제작 혜택 안내</h3>
                    <ul class="text-gray-700 space-y-2 text-sm">
                        <li>✓ 13주 무결석 수료 시 제공</li>
                        <li>✓ 기업 소개 및 비전 담은 2-3분 영상</li>
                        <li>✓ 전문 촬영팀의 고품질 제작</li>
                        <li>✓ 홈페이지, SNS 등 다목적 활용 가능</li>
                    </ul>
                </div>
            </div>
            <div class="bg-green-50 border-l-4 border-green-500 p-6 rounded-lg">
                <p class="text-gray-700">
                    <i class="fas fa-check-circle text-green-500 mr-2"></i>
                    <strong>조건:</strong> AIELP 13주 전 과정 무결석 수료
                </p>
            </div>
        </div>
    </body>
    </html>
  `)
})

// 메인 랜딩 페이지
app.get('/', (c) => {
  return c.html(`
    <!DOCTYPE html>
    <html lang="ko">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>AIELP 최고위과정 - AI Executive Leadership Program</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;700;900&display=swap');
          body { font-family: 'Noto Sans KR', sans-serif; }
          
          /* 한국인공지능전문교육원 브랜드 색상 */
          :root {
            --primary-color: #093274;      /* 대표색 (진한 파란색) */
            --accent-color: #fd6f22;       /* 포인트색 (오렌지) */
            --secondary-bg: #ace3fc;       /* 바탕보조색 (밝은 파란색) */
            --light-bg: #eeeeee;           /* 바탕색 (밝은 회색) */
          }
          
          .gradient-bg { background: linear-gradient(135deg, var(--primary-color) 0%, #1a5cb8 100%); }
          .hero-pattern { background-image: url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ace3fc' fill-opacity='0.1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E"); }
          .brand-accent { color: var(--accent-color); }
          .brand-accent-bg { background-color: var(--accent-color); }
          .brand-primary { color: var(--primary-color); }
          .brand-primary-bg { background-color: var(--primary-color); }
        </style>
    </head>
    <body class="bg-gray-50">
        <!-- Navigation Bar -->
        <nav class="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-sm shadow-md">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div class="flex justify-between items-center h-16">
                    <div class="flex items-center gap-4">
                        <img src="/static/images/kaiei_logo.png" alt="한국인공지능전문교육원 로고" class="h-10 w-10">
                        <div class="flex flex-col">
                            <div class="text-xs text-gray-600">한국인공지능전문교육원</div>
                            <div class="flex items-center gap-2">
                                <h1 class="text-xl font-black" style="color: #093274;">AIELP</h1>
                                <span class="text-sm text-gray-600">최고위과정</span>
                            </div>
                        </div>
                    </div>
                    <div class="hidden md:flex items-center space-x-8">
                        <a href="#intro" class="text-gray-700 hover:text-[#fd6f22] font-medium transition">교육원소개</a>
                        <a href="#direction" class="text-gray-700 hover:text-[#fd6f22] font-medium transition">교육방향</a>
                        <a href="#curriculum" class="text-gray-700 hover:text-[#fd6f22] font-medium transition">교육과정</a>
                        <a href="#gallery" class="text-gray-700 hover:text-[#fd6f22] font-medium transition">교육현장</a>
                        <a href="#news" class="text-gray-700 hover:text-[#fd6f22] font-medium transition">교육원소식</a>
                        <a href="/apply" class="px-6 py-2 bg-[#fd6f22] text-white font-bold rounded-lg hover:opacity-90 transition">
                            지원하기
                        </a>
                    </div>
                    <!-- Mobile menu button -->
                    <button id="mobileMenuBtn" class="md:hidden p-2 rounded-lg hover:bg-gray-100">
                        <i class="fas fa-bars text-xl" style="color: #093274;"></i>
                    </button>
                </div>
                <!-- Mobile menu -->
                <div id="mobileMenu" class="hidden md:hidden pb-4">
                    <div class="flex flex-col space-y-3">
                        <a href="#intro" class="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg font-medium">교육원소개</a>
                        <a href="#direction" class="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg font-medium">교육방향</a>
                        <a href="#curriculum" class="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg font-medium">교육과정</a>
                        <a href="#gallery" class="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg font-medium">교육현장</a>
                        <a href="#news" class="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg font-medium">교육원소식</a>
                        <a href="/apply" class="px-4 py-2 bg-[#fd6f22] text-white font-bold rounded-lg hover:opacity-90 text-center">
                            지원하기
                        </a>
                    </div>
                </div>
            </div>
        </nav>
        
        <!-- Hero Section -->
        <section class="gradient-bg hero-pattern relative overflow-hidden mt-16">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-32">
                <div class="text-center">
                    <div class="mb-6">
                        <span class="inline-block px-6 py-2 bg-[#ace3fc] text-[#093274] font-bold rounded-full text-sm">
                            제2기 전략 리더 선발 중
                        </span>
                    </div>
                    <h1 class="text-3xl sm:text-4xl md:text-5xl lg:text-7xl font-black mb-4 sm:mb-6 leading-tight px-4" style="color: #2E3D86;">
                        AI를 아는 리더와<br/>모르는 리더의 격차는
                    </h1>
                    <p class="text-2xl sm:text-3xl lg:text-4xl font-bold mb-6 sm:mb-8 text-[#fd6f22] px-4">
                        3년 뒤 기업의 격차가 됩니다
                    </p>
                    <p class="text-base sm:text-lg lg:text-2xl mb-8 sm:mb-12 font-light max-w-3xl mx-auto leading-relaxed px-4" style="color: #2E3D86;">
                        AIELP는 AI를 '도구'로 배우는 과정이 아니라<br/>
                        AI를 '<span class="font-bold text-[#fd6f22]">경영 무기</span>'로 설계하는<br/>
                        최고위 전략 과정입니다.
                    </p>
                    
                    <!-- YouTube Video Embed -->
                    <div class="max-w-4xl mx-auto mb-12">
                        <div class="relative" style="padding-bottom: 56.25%; height: 0;">
                            <iframe 
                                src="https://www.youtube.com/embed/PmKVbepjZDM" 
                                frameborder="0" 
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                                allowfullscreen
                                class="absolute top-0 left-0 w-full h-full rounded-xl shadow-2xl"
                            ></iframe>
                        </div>
                    </div>
                    
                    <div class="flex flex-col sm:flex-row gap-4 justify-center items-center px-4">
                        <a href="/apply" class="w-full sm:w-auto px-8 sm:px-10 py-4 sm:py-5 bg-[#fd6f22] text-white font-bold text-base sm:text-lg rounded-lg hover:opacity-90 transition-all duration-300 shadow-2xl transform hover:scale-105 text-center">
                            <i class="fas fa-rocket mr-2"></i>2기 전략 리더 지원하기
                        </a>
                        <a href="#curriculum" class="w-full sm:w-auto px-8 sm:px-10 py-4 sm:py-5 bg-transparent border-2 border-white text-white font-bold text-base sm:text-lg rounded-lg hover:bg-white hover:text-[#093274] transition-all duration-300 text-center">
                            커리큘럼 보기
                        </a>
                    </div>
                    <div class="mt-6 sm:mt-8 flex flex-wrap items-center justify-center gap-4 sm:gap-8 text-xs sm:text-sm px-4">
                        <div class="flex items-center gap-2">
                            <i class="fas fa-check-circle text-[#fd6f22]"></i>
                            <span>13주 집중 과정</span>
                        </div>
                        <div class="flex items-center gap-2">
                            <i class="fas fa-check-circle text-[#fd6f22]"></i>
                            <span>1:1 맞춤 컨설팅</span>
                        </div>
                        <div class="flex items-center gap-2">
                            <i class="fas fa-check-circle text-[#fd6f22]"></i>
                            <span>실전 중심 교육</span>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <!-- Course Schedule Section -->
        <section class="py-16 bg-white border-b-4 border-[#fd6f22]">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div class="text-center mb-8">
                    <h2 class="text-3xl font-black mb-2" style="color: #093274;">AIELP 2기 과정 안내</h2>
                    <p class="text-gray-600">AI Executive Leadership Program</p>
                </div>
                <div class="grid md:grid-cols-3 gap-6">
                    <!-- 교육 일정 박스 (파스텔 블루) -->
                    <div class="bg-gradient-to-br from-blue-100 to-blue-50 p-8 rounded-2xl shadow-lg border-2 border-blue-200">
                        <div class="text-blue-700 text-sm font-bold mb-3">
                            <i class="fas fa-calendar-alt mr-2"></i>교육 일정
                        </div>
                        <div class="text-xl font-bold mb-2 text-gray-900">2026년 4월 15일 ~ 7월 22일</div>
                        <div class="text-sm text-blue-600">(5월27일/6월3일/6월24일 휴강)</div>
                        <div class="text-sm text-blue-600">매주 수요일 PM 6:00~9:00</div>
                        <div class="text-sm text-blue-600">(석식 제공)</div>
                    </div>
                    <!-- 교육 장소 박스 (파스텔 핑크) -->
                    <div class="bg-gradient-to-br from-pink-100 to-pink-50 p-8 rounded-2xl shadow-lg border-2 border-pink-200">
                        <div class="text-pink-700 text-sm font-bold mb-3">
                            <i class="fas fa-map-marker-alt mr-2"></i>교육 장소
                        </div>
                        <div class="text-xl font-bold mb-2 text-gray-900">부산 벡스코 컨벤션홀</div>
                        <div class="text-sm text-pink-600">50명</div>
                    </div>
                    <!-- 수강료 박스 (파스텔 그린) -->
                    <div class="bg-gradient-to-br from-green-100 to-green-50 p-8 rounded-2xl shadow-lg border-2 border-green-200">
                        <div class="text-green-700 text-sm font-bold mb-3">
                            <i class="fas fa-won-sign mr-2"></i>수강료
                        </div>
                        <div class="text-xl font-bold mb-2 text-gray-900">280만원</div>
                        <div class="text-xs text-green-600">계좌: 국민 114001-04-227840</div>
                        <div class="text-xs text-green-600">(예금주: 정다금/한국인공지능전문교육원)</div>
                    </div>
                </div>
            </div>
        </section>

        <!-- WHY Section -->
        <section class="py-20 bg-white" id="intro">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div class="text-center mb-16">
                    <h2 class="text-3xl lg:text-4xl font-black text-gray-900 mb-4">
                        왜 지금 AI 리더십인가?
                    </h2>
                    <p class="text-xl text-gray-600">
                        경영 환경이 바뀌고 있습니다<br/>
                        준비된 리더만이 살아남습니다
                    </p>
                </div>
                
                <div class="grid md:grid-cols-3 gap-8">
                    <div class="bg-gradient-to-br from-red-50 to-red-100 p-8 rounded-2xl border-l-4 border-[#fd6f22]">
                        <div class="text-4xl mb-4">⚠️</div>
                        <h3 class="text-2xl font-bold text-gray-900 mb-3">격차는 이미 시작됐습니다</h3>
                        <p class="text-gray-700 leading-relaxed">
                            AI 도입 기업과 미도입 기업의 생산성 격차는 <strong>300% 이상</strong>. 
                            2년 내 따라잡기 불가능한 수준으로 벌어집니다.
                        </p>
                    </div>
                    
                    <div class="bg-gradient-to-br from-orange-50 to-orange-100 p-8 rounded-2xl border-l-4 border-[#fd6f22]">
                        <div class="text-4xl mb-4">🎯</div>
                        <h3 class="text-2xl font-bold text-gray-900 mb-3">전략 없는 도입은 돈만 낭비</h3>
                        <p class="text-gray-700 leading-relaxed">
                            AI 도구만 도입해도 될까요?<br/>
                            <strong>절대 아닙니다.</strong><br/>
                            전략 설계 없이는 예산만 낭비하고<br/>
                            성과는 제로입니다.
                        </p>
                    </div>
                    
                    <div class="bg-gradient-to-br from-green-50 to-green-100 p-8 rounded-2xl border-l-4 border-green-500">
                        <div class="text-4xl mb-4">💡</div>
                        <h3 class="text-2xl font-bold text-gray-900 mb-3">리더의 이해도가 전부</h3>
                        <p class="text-gray-700 leading-relaxed">
                            개발자에게만 맡기면 안됩니다.<br/>
                            리더가 직접 전략을 설계하고<br/>
                            의사결정해야 제대로 작동합니다.
                        </p>
                    </div>
                </div>
            </div>
        </section>

        <!-- WHO Section -->
        <section class="py-20 bg-gray-50" id="direction">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div class="text-center mb-16">
                    <h2 class="text-3xl lg:text-4xl font-black text-gray-900 mb-4">
                        누가 들어야 하는가?
                    </h2>
                    <p class="text-xl text-gray-600">
                        AIELP는 의사결정권을 가진<br/>
                        리더를 위한 과정입니다
                    </p>
                </div>
                
                <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow">
                        <div class="w-16 h-16 bg-[#ace3fc] rounded-full flex items-center justify-center mb-4">
                            <i class="fas fa-crown text-3xl text-[#093274]"></i>
                        </div>
                        <h3 class="text-xl font-bold text-gray-900 mb-2">기업 CEO 및 임원</h3>
                        <p class="text-gray-600">조직 전체의 AI 전략을 설계하고<br/>실행을 총괄하는 리더</p>
                    </div>
                    
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow">
                        <div class="w-16 h-16 bg-[#ace3fc] rounded-full flex items-center justify-center mb-4">
                            <i class="fas fa-gavel text-3xl text-[#093274]"></i>
                        </div>
                        <h3 class="text-xl font-bold text-gray-900 mb-2">전문자격사</h3>
                        <p class="text-gray-600">변호사, 회계사, 의사 등 전문직 종사자</p>
                    </div>
                    
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow">
                        <div class="w-16 h-16 bg-[#ace3fc] rounded-full flex items-center justify-center mb-4">
                            <i class="fas fa-building text-3xl text-[#093274]"></i>
                        </div>
                        <h3 class="text-xl font-bold text-gray-900 mb-2">공공기관 기관장급</h3>
                        <p class="text-gray-600">공공부문의 디지털 전환을<br/>이끄는 의사결정자</p>
                    </div>
                    
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow">
                        <div class="w-16 h-16 bg-[#ace3fc] rounded-full flex items-center justify-center mb-4">
                            <i class="fas fa-rocket text-3xl text-[#093274]"></i>
                        </div>
                        <h3 class="text-xl font-bold text-gray-900 mb-2">AI 도입 준비 리더</h3>
                        <p class="text-gray-600">조직에 AI를 도입하려는<br/>구체적 계획이 있는 리더</p>
                    </div>
                    
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow">
                        <div class="w-16 h-16 bg-[#ace3fc] rounded-full flex items-center justify-center mb-4">
                            <i class="fas fa-users-cog text-3xl text-[#093274]"></i>
                        </div>
                        <h3 class="text-xl font-bold text-gray-900 mb-2">개발팀 협업 리더</h3>
                        <p class="text-gray-600">내부 개발자, 외주 업체와 협업해야 하는<br/>의사결정권자</p>
                    </div>
                    
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow">
                        <div class="w-16 h-16 bg-[#ace3fc] rounded-full flex items-center justify-center mb-4">
                            <i class="fas fa-chart-line text-3xl text-[#093274]"></i>
                        </div>
                        <h3 class="text-xl font-bold text-gray-900 mb-2">사업 확장 리더</h3>
                        <p class="text-gray-600">AI 기반 신사업,<br/>수익모델을 발굴하려는 리더</p>
                    </div>
                </div>
            </div>
        </section>

        <!-- RESULT Section -->
        <section class="py-20 bg-white" id="gallery">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div class="text-center mb-16">
                    <h2 class="text-3xl lg:text-4xl font-black text-gray-900 mb-4">
                        무엇이 달라지는가?
                    </h2>
                    <p class="text-xl text-gray-600">
                        AIELP 이수 후, 여러분은 이렇게 바뀝니다
                    </p>
                </div>
                
                <div class="bg-gradient-to-br from-purple-50 to-indigo-50 p-12 rounded-3xl">
                    <div class="grid md:grid-cols-2 gap-8">
                        <div class="space-y-6">
                            <div class="flex items-start gap-3">
                                <div class="flex-shrink-0 w-8 h-8 md:w-12 md:h-12 bg-gray-100 text-gray-800 rounded-full flex items-center justify-center font-bold text-sm md:text-lg border-2 border-gray-300">1</div>
                                <div>
                                    <h3 class="text-lg md:text-xl font-bold text-gray-900 mb-2">AI 전략 설계 능력</h3>
                                    <p class="text-sm md:text-base text-gray-700">- 개인 AI 전략 로드맵 1부 완성,<br/>
                                    우리 회사 AI 도입 실행 설계서 작성 가능</p>
                                </div>
                            </div>
                            
                            <div class="flex items-start gap-3">
                                <div class="flex-shrink-0 w-8 h-8 md:w-12 md:h-12 bg-gray-100 text-gray-800 rounded-full flex items-center justify-center font-bold text-sm md:text-lg border-2 border-gray-300">2</div>
                                <div>
                                    <h3 class="text-lg md:text-xl font-bold text-gray-900 mb-2">AI 도입 판단 기준 확보</h3>
                                    <p class="text-sm md:text-base text-gray-700">- 어떤 AI를 언제, 어떻게 도입할지<br/>
                                    명확한 판단 기준 확립</p>
                                </div>
                            </div>
                            
                            <div class="flex items-start gap-3">
                                <div class="flex-shrink-0 w-8 h-8 md:w-12 md:h-12 bg-gray-100 text-gray-800 rounded-full flex items-center justify-center font-bold text-sm md:text-lg border-2 border-gray-300">3</div>
                                <div>
                                    <h3 class="text-lg md:text-xl font-bold text-gray-900 mb-2">개발자와 대화 가능</h3>
                                    <p class="text-sm md:text-base text-gray-700">- AI 에이전트 구조 이해로 개발자·외주와 협업 가이드 작성 가능</p>
                                </div>
                            </div>
                        </div>
                        
                        <div class="space-y-6">
                            <div class="flex items-start gap-3">
                                <div class="flex-shrink-0 w-8 h-8 md:w-12 md:h-12 bg-gray-100 text-gray-800 rounded-full flex items-center justify-center font-bold text-sm md:text-lg border-2 border-gray-300">4</div>
                                <div>
                                    <h3 class="text-lg md:text-xl font-bold text-gray-900 mb-2">외주·대행 검증 능력</h3>
                                    <p class="text-sm md:text-base text-gray-700">- AI 업체 제안서 분석, 비용 적정성 판단, 실행 가능성 평가 가능</p>
                                </div>
                            </div>
                            
                            <div class="flex items-start gap-3">
                                <div class="flex-shrink-0 w-8 h-8 md:w-12 md:h-12 bg-gray-100 text-gray-800 rounded-full flex items-center justify-center font-bold text-sm md:text-lg border-2 border-gray-300">5</div>
                                <div>
                                    <h3 class="text-lg md:text-xl font-bold text-gray-900 mb-2">AI 기반 수익모델 발굴</h3>
                                    <p class="text-sm md:text-base text-gray-700">- AI를 활용한 신규 비즈니스<br/>
                                    모델 설계 및 실행 계획 수립</p>
                                </div>
                            </div>
                            
                            <div class="flex items-start gap-3">
                                <div class="flex-shrink-0 w-8 h-8 md:w-12 md:h-12 bg-gray-100 text-gray-800 rounded-full flex items-center justify-center font-bold text-sm md:text-lg border-2 border-gray-300">6</div>
                                <div>
                                    <h3 class="text-lg md:text-xl font-bold text-gray-900 mb-2">조직 적용 실행력</h3>
                                    <p class="text-sm md:text-base text-gray-700">- 조직 적용 실행 체크리스트 작성,<br/>
                                    단계별 실행 전략 수립</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <!-- Curriculum Section -->
        <section class="py-20 bg-gray-50" id="curriculum">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div class="text-center mb-16">
                    <h2 class="text-3xl sm:text-4xl lg:text-5xl font-black text-gray-900 mb-4">
                        AIELP 1기 강의 계획표
                    </h2>
                    <p class="text-xl text-gray-600">
                        13주 실전 중심 전략 교육 과정
                    </p>
                </div>
                
                <!-- AIELP 1기 강의 계획표 이미지 -->
                <div class="space-y-8 mb-12">
                    <div class="bg-white p-6 rounded-xl shadow-lg">
                        <img src="/static/images/curriculum_page1.png" alt="AIELP 1기 강의 계획표 1-5주차" class="w-full rounded-lg">
                    </div>
                    <div class="bg-white p-6 rounded-xl shadow-lg">
                        <img src="/static/images/curriculum_page2.png" alt="AIELP 1기 강의 계획표 6-13주차" class="w-full rounded-lg">
                    </div>
                </div>
                
                <!-- AIELP 강사진 -->
                <div class="mt-8 space-y-8">
                    <h3 class="text-3xl font-bold text-gray-900 text-center mb-6">AIELP 강사진</h3>
                    <div class="bg-white p-6 rounded-xl shadow-lg">
                        <img src="/static/images/aielp_1st_instructors.png" alt="AIELP 1기 강사진" class="w-full rounded-lg">
                    </div>
                </div>
                
                <!-- AIELP 제2기 강사진 (추후 이미지 추가 예정) -->
                <!-- TODO: AIELP 제2기 강사진 이미지 추가 필요 -->
                
                <div class="mt-12 text-center">
                    <div class="bg-blue-50 border-l-4 border-[#093274] p-6 rounded-lg inline-block">
                        <p class="text-gray-700 font-medium">
                            <i class="fas fa-info-circle text-[#093274] mr-2"></i>
                            매주 수요일 PM 6:00~9:00 (석식 제공)<br/>
                            12주 + 수료식 = 13주, 39시간 + 1:1 멘토링 별도 진행
                        </p>
                    </div>
                </div>
            </div>
        </section>

        <!-- Benefits Section -->
        <section class="py-20 bg-white">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div class="text-center mb-16">
                    <h2 class="text-4xl lg:text-5xl font-black text-gray-900 mb-4">
                        이수 혜택
                    </h2>
                </div>
                
                <div class="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div class="text-center p-8 bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl">
                        <i class="fas fa-robot text-5xl text-[#093274] mb-4"></i>
                        <h3 class="text-lg font-bold text-gray-900 mb-2">업무 AI 에이전트 제공</h3>
                        <p class="text-sm text-gray-600">맞춤형 AI 도구 무상 제공</p>
                    </div>
                    
                    <div class="text-center p-8 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl">
                        <i class="fas fa-handshake text-5xl text-[#093274] mb-4"></i>
                        <h3 class="text-lg font-bold text-gray-900 mb-2">1:1 무료 컨설팅</h3>
                        <p class="text-sm text-gray-600">AI 도입 기업 전문 컨설팅</p>
                    </div>
                    
                    <div class="text-center p-8 bg-gradient-to-br from-green-50 to-green-100 rounded-xl">
                        <i class="fas fa-flag text-5xl text-[#093274] mb-4"></i>
                        <h3 class="text-lg font-bold text-gray-900 mb-2 whitespace-nowrap">정부지원사업 우선 협업</h3>
                        <p class="text-sm text-gray-600">AI 관련 정부 과제 연계</p>
                    </div>
                    
                    <div class="text-center p-8 bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl">
                        <i class="fas fa-video text-5xl text-[#fd6f22] mb-4"></i>
                        <h3 class="text-lg font-bold text-gray-900 mb-2">기업 홍보영상 제작</h3>
                        <p class="text-sm text-gray-600"><strong class="text-[#fd6f22]">13주 무결석자 혜택</strong></p>
                    </div>
                </div>
            </div>
        </section>

        <!-- Pricing Section -->
        <section class="py-20 relative overflow-hidden">
            <!-- 배경 이미지 -->
            <div class="absolute inset-0 z-0">
                <img src="/static/images/pricing_background.png" alt="배경" class="w-full h-full object-cover opacity-20">
                <div class="absolute inset-0 bg-[#093274]/90"></div>
            </div>
            
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                <div class="text-center mb-16 text-white">
                    <h2 class="text-4xl lg:text-5xl font-black mb-4">
                        등록 안내
                    </h2>
                    <p class="text-xl text-[#ace3fc]">
                        전략 선발형 등록 시스템
                    </p>
                </div>
                
                <div class="grid md:grid-cols-4 gap-6 max-w-7xl mx-auto text-white">
                    <!-- 얼리버드 220만원 -->
                    <div class="relative overflow-hidden rounded-2xl shadow-xl group">
                        <div class="absolute inset-0">
                            <img src="/static/images/pricing_background.png" alt="" class="w-full h-full object-cover">
                            <div class="absolute inset-0 bg-gradient-to-br from-blue-600/80 to-purple-600/80"></div>
                        </div>
                        <div class="relative p-6 sm:p-8">
                            <div class="text-xs text-blue-200 font-bold mb-2 tracking-wider">EARLY BIRD</div>
                            <h3 class="text-xl font-bold mb-3">얼리 전략 리더 등록</h3>
                            <div class="text-5xl font-black mb-3">220<span class="text-xl">만원</span></div>
                            <p class="text-blue-200 text-sm mb-6">선착순 10명 한정</p>
                            <ul class="space-y-2 mb-8 text-sm">
                                <li class="flex items-start gap-2">
                                    <i class="fas fa-check text-yellow-300 mt-1"></i>
                                    <span>전체 혜택 동일 제공</span>
                                </li>
                                <li class="flex items-start gap-2">
                                    <i class="fas fa-check text-yellow-300 mt-1"></i>
                                    <span>AIELP인증서</span>
                                </li>
                            </ul>
                            <a href="/apply?type=early_bird" class="block text-center px-6 py-3 bg-white text-blue-600 font-bold rounded-lg hover:bg-yellow-300 hover:text-gray-900 transition-all duration-300 shadow-lg">
                                지원하기
                            </a>
                        </div>
                    </div>
                    
                    <!-- 2월 28일 특별가 250만원 -->
                    <div class="relative overflow-hidden rounded-2xl shadow-2xl transform scale-100 md:scale-110 z-10 group">
                        <div class="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-yellow-400 to-orange-400 text-gray-900 px-4 py-1 rounded-full text-xs font-bold shadow-lg z-20">
                            2/28까지 한정 ⭐
                        </div>
                        <div class="absolute inset-0">
                            <img src="/static/images/pricing_background.png" alt="" class="w-full h-full object-cover">
                            <div class="absolute inset-0 bg-gradient-to-br from-orange-500/90 to-pink-600/90"></div>
                        </div>
                        <div class="relative p-8 pt-10">
                            <div class="text-xs text-yellow-200 font-bold mb-2 tracking-wider">SPECIAL OFFER</div>
                            <h3 class="text-xl font-bold mb-3">특별 얼리버드</h3>
                            <div class="text-5xl font-black mb-3">250<span class="text-xl">만원</span></div>
                            <p class="text-yellow-100 text-sm mb-6">2월 28일까지 등록 시</p>
                            <ul class="space-y-2 mb-8 text-sm">
                                <li class="flex items-start gap-2">
                                    <i class="fas fa-check text-yellow-300 mt-1"></i>
                                    <span>전체 혜택 동일 제공</span>
                                </li>
                                <li class="flex items-start gap-2">
                                    <i class="fas fa-check text-yellow-300 mt-1"></i>
                                    <span>AIELP인증서</span>
                                </li>
                            </ul>
                            <a href="/apply?type=special_early" class="block text-center px-6 py-3 bg-white text-orange-600 font-bold rounded-lg hover:bg-yellow-300 hover:text-gray-900 transition-all duration-300 shadow-lg">
                                지원하기
                            </a>
                        </div>
                    </div>
                    
                    <!-- 법인 252만원 -->
                    <div class="relative overflow-hidden rounded-2xl shadow-xl group">
                        <div class="absolute inset-0">
                            <img src="/static/images/pricing_background.png" alt="" class="w-full h-full object-cover">
                            <div class="absolute inset-0 bg-gradient-to-br from-indigo-600/80 to-blue-600/80"></div>
                        </div>
                        <div class="relative p-6 sm:p-8">
                            <div class="text-xs text-blue-200 font-bold mb-2 tracking-wider">CORPORATE</div>
                            <h3 class="text-xl font-bold mb-3">법인 2인 이상 등록</h3>
                            <div class="text-5xl font-black mb-3">252<span class="text-xl">만원</span></div>
                            <p class="text-blue-200 text-sm mb-6">1인당 가격 (10% 할인)</p>
                            <ul class="space-y-2 mb-8 text-sm">
                                <li class="flex items-start gap-2">
                                    <i class="fas fa-check text-yellow-300 mt-1"></i>
                                    <span>전체 혜택 동일 제공</span>
                                </li>
                                <li class="flex items-start gap-2">
                                    <i class="fas fa-check text-yellow-300 mt-1"></i>
                                    <span>AIELP인증서</span>
                                </li>
                            </ul>
                            <a href="/apply?type=corporate" class="block text-center px-6 py-3 bg-white text-indigo-600 font-bold rounded-lg hover:bg-blue-300 hover:text-gray-900 transition-all duration-300 shadow-lg">
                                지원하기
                            </a>
                        </div>
                    </div>
                    
                    <!-- 일반 280만원 -->
                    <div class="relative overflow-hidden rounded-2xl shadow-xl group">
                        <div class="absolute inset-0">
                            <img src="/static/images/pricing_background.png" alt="" class="w-full h-full object-cover">
                            <div class="absolute inset-0 bg-gradient-to-br from-purple-600/80 to-pink-600/80"></div>
                        </div>
                        <div class="relative p-6 sm:p-8">
                            <div class="text-xs text-purple-200 font-bold mb-2 tracking-wider">REGULAR</div>
                            <h3 class="text-xl font-bold mb-3">일반 등록</h3>
                            <div class="text-5xl font-black mb-3">280<span class="text-xl">만원</span></div>
                            <p class="text-purple-200 text-sm mb-6">정상 수강료</p>
                            <ul class="space-y-2 mb-8 text-sm">
                                <li class="flex items-start gap-2">
                                    <i class="fas fa-check text-yellow-300 mt-1"></i>
                                    <span>전체 혜택 동일 제공</span>
                                </li>
                                <li class="flex items-start gap-2">
                                    <i class="fas fa-check text-yellow-300 mt-1"></i>
                                    <span>AIELP인증서</span>
                                </li>
                            </ul>
                            <a href="/apply?type=regular" class="block text-center px-6 py-3 bg-white text-purple-600 font-bold rounded-lg hover:bg-pink-300 hover:text-gray-900 transition-all duration-300 shadow-lg">
                                지원하기
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <!-- CTA Section -->
        <section class="py-20 bg-gradient-to-r from-[#093274] to-[#1a5cb8] text-white">
            <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                <h2 class="text-3xl lg:text-4xl font-black mb-6">
                    AI 시대,<br/>
                    준비된 리더가 되십시오
                </h2>
                <p class="text-xl mb-10 leading-relaxed">
                    AIELP는<br/>
                    단순히 AI를 배우는 과정이 아닙니다.<br/>
                    기업의 미래를 설계하는 전략 과정입니다.
                </p>
                <a href="/apply" class="inline-block px-12 py-5 bg-[#fd6f22] text-white font-black text-xl rounded-lg hover:opacity-90 transition-all duration-300 shadow-2xl transform hover:scale-105">
                    <i class="fas fa-edit mr-2"></i>2기 전략 리더 지원하기
                </a>
                <div class="mt-8 text-sm text-[#ace3fc]">
                    <i class="fas fa-clock mr-2"></i>지원서 작성 시간: 약 5분
                </div>
                <div class="mt-4">
                    <a href="https://www.koreaaiedu.co.kr/" target="_blank" class="text-[#ace3fc] hover:text-white transition text-sm">
                        <i class="fas fa-external-link-alt mr-1"></i>교육원 홈페이지
                    </a>
                </div>
            </div>
        </section>

        <!-- NEWS Section -->
        <section class="py-20 bg-gray-50" id="news">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div class="text-center mb-16">
                    <h2 class="text-3xl lg:text-4xl font-black text-gray-900 mb-4">
                        교육원 소식
                    </h2>
                    <p class="text-xl text-gray-600">
                        최신 AI 트렌드와 교육 소식을 확인하세요
                    </p>
                </div>
                
                <div class="grid md:grid-cols-3 gap-8">
                    <!-- News Card 1: 강사진 소개 -->
                    <div class="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition-shadow group">
                        <div class="relative h-64 overflow-hidden">
                            <img src="/static/images/instructors_1.png" alt="AIELP 제2기 강사진" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300">
                            <div class="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                            <div class="absolute bottom-4 left-4 right-4">
                                <div class="text-white text-sm font-medium mb-1">2026.02.10</div>
                                <h3 class="text-white text-2xl font-bold">AIELP 2기 강사진 소개</h3>
                            </div>
                        </div>
                        <div class="p-6">
                            <p class="text-gray-600 mb-4">AI Executive Leadership Program 2기 전문 강사진을 소개합니다.</p>
                            <a href="/news/instructors" class="inline-flex items-center text-[#fd6f22] font-bold hover:underline">
                                자세히 보기 
                                <i class="fas fa-arrow-right ml-2"></i>
                            </a>
                        </div>
                    </div>
                    
                    <!-- News Card 2: 프로모션 혜택 -->
                    <div class="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition-shadow group">
                        <div class="relative h-64 overflow-hidden">
                            <img src="/static/images/course_info.png" alt="AIELP 2기 과정 안내" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300">
                            <div class="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                            <div class="absolute bottom-4 left-4 right-4">
                                <div class="text-white text-sm font-medium mb-1">2026.02.15</div>
                                <h3 class="text-white text-2xl font-bold">2월 28일까지 특별 가격</h3>
                            </div>
                        </div>
                        <div class="p-6">
                            <p class="text-gray-600 mb-4">얼리버드 등록 시 250만원 특별 할인 혜택을 제공합니다.</p>
                            <a href="/news/promotion" class="inline-flex items-center text-[#fd6f22] font-bold hover:underline">
                                자세히 보기
                                <i class="fas fa-arrow-right ml-2"></i>
                            </a>
                        </div>
                    </div>
                    
                    <!-- News Card 3: 기업홍보영상 샘플 -->
                    <div class="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition-shadow group">
                        <div class="relative h-64 overflow-hidden">
                            <img src="/static/images/aielp_benefits.png" alt="13주 무결석자 혜택" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300">
                            <div class="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                            <div class="absolute bottom-4 left-4 right-4">
                                <div class="text-white text-sm font-medium mb-1">2026.02.10</div>
                                <h3 class="text-white text-2xl font-bold">13주 무결석자 혜택</h3>
                            </div>
                        </div>
                        <div class="p-6">
                            <p class="text-gray-600 mb-4">13주 전 과정 무결석 시 기업홍보영상 제작 혜택을 제공합니다.</p>
                            <a href="/news/corporate-video" class="inline-flex items-center text-[#fd6f22] font-bold hover:underline">
                                샘플 영상 보기
                                <i class="fas fa-arrow-right ml-2"></i>
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <!-- Footer -->
        <footer class="bg-[#093274] text-white py-12">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div class="grid md:grid-cols-3 gap-8 mb-8">
                    <div>
                        <h3 class="text-xl font-bold mb-4">AIELP 최고위과정</h3>
                        <p class="text-sm text-[#ace3fc]">
                            한국인공지능전문교육원<br/>
                            AI Executive Leadership Program
                        </p>
                    </div>
                    <div>
                        <h4 class="text-white font-bold mb-3 text-sm">연락처</h4>
                        <p class="text-sm text-[#ace3fc]">
                            상담문의: 010-4608-5799<br/>
                            이메일: hkaiedu@naver.com
                        </p>
                    </div>
                    <div>
                        <h4 class="text-white font-bold mb-3 text-sm">주소 및 입금 계좌</h4>
                        <p class="text-sm text-[#ace3fc] mb-3">
                            부산시 수영구 수영로 465<br/>
                            남천빌딩 6층
                        </p>
                        <p class="text-sm text-[#ace3fc]">
                            입금계좌: 국민은행 114001-04-227840<br/>
                            예금주: 정다금 (한국인공지능전문교육원)
                        </p>
                    </div>
                </div>
                <div class="border-t border-[#ace3fc]/30 pt-8 text-center">
                    <p class="text-sm text-[#ace3fc]">
                        사업자등록번호: 884-67-00487
                    </p>
                    <p class="text-sm text-[#ace3fc] mt-2">
                        한국인공지능전문교육원<br/>
                        Copyright © 2026 All rights reserved.
                    </p>
                    <div class="mt-4 text-sm">
                        <a href="/admin/login" class="text-[#ace3fc]/70 hover:text-white transition text-xs">
                            관리자
                        </a>
                    </div>
                </div>
            </div>
        </footer>
        
        <!-- Scripts -->
        <script>
            // Mobile menu toggle
            const mobileMenuBtn = document.getElementById('mobileMenuBtn');
            const mobileMenu = document.getElementById('mobileMenu');
            
            mobileMenuBtn.addEventListener('click', () => {
                mobileMenu.classList.toggle('hidden');
            });
            
            // Smooth scrolling for anchor links
            document.querySelectorAll('a[href^="#"]').forEach(anchor => {
                anchor.addEventListener('click', function (e) {
                    e.preventDefault();
                    const target = document.querySelector(this.getAttribute('href'));
                    if (target) {
                        const navHeight = 64; // Navigation bar height
                        const targetPosition = target.offsetTop - navHeight;
                        window.scrollTo({
                            top: targetPosition,
                            behavior: 'smooth'
                        });
                        // Close mobile menu if open
                        mobileMenu.classList.add('hidden');
                    }
                });
            });
        </script>
    </body>
    </html>
  `)
})

// API: 지원서 제출
app.post('/api/apply', async (c) => {
  const { env } = c
  const data = await c.req.json()
  
  try {
    const result = await env.DB.prepare(`
      INSERT INTO applications (
        name, email, phone, company, position,
        revenue_scale, employee_count, industry,
        ai_adoption_stage, ai_use_cases,
        leader_type, role_focus,
        participation_purpose, expected_outcome, specific_challenges,
        ai_tools_used, technical_level, learning_goals,
        registration_type, payment_amount,
        referrer_name, referrer_email, general_referrer_name
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      data.name, data.email, data.phone, data.company, data.position,
      data.revenue_scale, data.employee_count, data.industry,
      data.ai_adoption_stage, JSON.stringify(data.ai_use_cases || []),
      data.leader_type, data.role_focus,
      data.participation_purpose, data.expected_outcome, data.specific_challenges,
      JSON.stringify(data.ai_tools_used || []), data.technical_level, JSON.stringify(data.learning_goals || []),
      data.registration_type, data.payment_amount,
      data.referrer_name || null, data.referrer_email || null, data.general_referrer_name || null
    ).run()
    
    return c.json({ 
      success: true, 
      id: result.meta.last_row_id,
      message: '지원서가 성공적으로 제출되었습니다.'
    })
  } catch (error: any) {
    return c.json({ 
      success: false, 
      error: error.message 
    }, 400)
  }
})

// API: 지원서 목록 조회
app.get('/api/applications', async (c) => {
  const { env } = c
  const status = c.req.query('status')
  const leader_type = c.req.query('leader_type')
  
  let query = 'SELECT * FROM applications WHERE 1=1'
  const params: any[] = []
  
  if (status) {
    query += ' AND status = ?'
    params.push(status)
  }
  
  if (leader_type) {
    query += ' AND leader_type = ?'
    params.push(leader_type)
  }
  
  query += ' ORDER BY created_at DESC'
  
  const result = await env.DB.prepare(query).bind(...params).all()
  
  return c.json(result.results)
})

// API: 지원서 상세 조회
app.get('/api/applications/:id', async (c) => {
  const { env } = c
  const id = c.req.param('id')
  
  const result = await env.DB.prepare('SELECT * FROM applications WHERE id = ?').bind(id).first()
  
  if (!result) {
    return c.json({ error: 'Application not found' }, 404)
  }
  
  return c.json(result)
})

// API: 통계
app.get('/api/stats', async (c) => {
  const { env } = c
  
  const total = await env.DB.prepare('SELECT COUNT(*) as count FROM applications').first()
  const byStatus = await env.DB.prepare('SELECT status, COUNT(*) as count FROM applications GROUP BY status').all()
  const byType = await env.DB.prepare('SELECT leader_type, COUNT(*) as count FROM applications GROUP BY leader_type').all()
  const byRegistration = await env.DB.prepare('SELECT registration_type, COUNT(*) as count FROM applications GROUP BY registration_type').all()
  
  return c.json({
    total: total?.count || 0,
    by_status: byStatus.results,
    by_leader_type: byType.results,
    by_registration_type: byRegistration.results
  })
})

// API: 개별 지원자 삭제
app.delete('/api/applications/:id', async (c) => {
  const { env } = c
  const id = c.req.param('id')
  
  try {
    await env.DB.prepare('DELETE FROM applications WHERE id = ?').bind(id).run()
    return c.json({ success: true, message: '지원자가 삭제되었습니다.' })
  } catch (error) {
    return c.json({ success: false, message: '삭제 중 오류가 발생했습니다.' }, 500)
  }
})

// API: 전체 지원자 삭제 (연습용 데이터 초기화)
app.delete('/api/applications', async (c) => {
  const { env } = c
  
  try {
    await env.DB.prepare('DELETE FROM applications').run()
    return c.json({ success: true, message: '모든 지원자가 삭제되었습니다.' })
  } catch (error) {
    return c.json({ success: false, message: '삭제 중 오류가 발생했습니다.' }, 500)
  }
})

// API: 구글 스프레드시트용 CSV 다운로드
app.get('/api/applications/export/csv', async (c) => {
  const { env } = c
  
  try {
    const result = await env.DB.prepare('SELECT * FROM applications ORDER BY created_at DESC').all()
    const applications = result.results
    
    // CSV 헤더
    const headers = [
      'ID', '이름', '이메일', '연락처', '회사', '직책', '매출규모', '직원수', '업종',
      'AI도입단계', 'AI사용도구', '기술수준', '리더유형', '참여목적', '기대결과', 
      '현재과제', '등록유형', '결제금액', '결제상태', '상태', 'CRM단계', '지원일시'
    ]
    
    // CSV 데이터 변환
    const rows = applications.map((app: any) => [
      app.id,
      app.name,
      app.email,
      app.phone,
      app.company,
      app.position,
      app.revenue_scale || '',
      app.employee_count || '',
      app.industry || '',
      app.ai_adoption_stage || '',
      app.ai_tools_used ? JSON.parse(app.ai_tools_used).join('; ') : '',
      app.technical_level || '',
      app.leader_type,
      app.participation_purpose,
      app.expected_outcome,
      app.specific_challenges || '',
      app.registration_type,
      app.payment_amount,
      app.payment_status,
      app.status,
      app.crm_stage,
      app.created_at
    ])
    
    // CSV 생성 (따옴표로 감싸기)
    const csvContent = [
      headers.map(h => `"${h}"`).join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n')
    
    // UTF-8 BOM 추가 (엑셀에서 한글 깨짐 방지)
    const bom = '\uFEFF'
    
    return c.text(bom + csvContent, 200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="AIELP_applicants_${new Date().toISOString().slice(0, 10)}.csv"`
    })
  } catch (error) {
    return c.json({ success: false, message: 'CSV 생성 중 오류가 발생했습니다.' }, 500)
  }
})

export default app
