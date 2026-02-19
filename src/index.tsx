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

// CORS 설정
app.use('/api/*', cors())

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
            
            try {
                const response = await fetch('/api/admin/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password })
                });
                
                const result = await response.json();
                
                if (result.success) {
                    window.location.href = '/admin';
                } else {
                    errorDiv.textContent = result.message || '로그인 실패';
                    errorDiv.classList.remove('hidden');
                }
            } catch (error) {
                errorDiv.textContent = '서버 오류가 발생했습니다.';
                errorDiv.classList.remove('hidden');
            }
        });
        </script>
    </body>
    </html>
  `)
})

// 로그인 API
app.post('/api/admin/login', async (c) => {
  const { username, password } = await c.req.json()
  
  // 인증 확인 (ID: admin, PW: 8888)
  if (username === 'admin' && password === '8888') {
    setCookie(c, 'admin_session', 'authenticated', {
      path: '/',
      maxAge: 60 * 60 * 24, // 24시간
      httpOnly: true,
      secure: true,
      sameSite: 'Strict'
    })
    return c.json({ success: true })
  }
  
  return c.json({ success: false, message: '아이디 또는 비밀번호가 올바르지 않습니다.' }, 401)
})

// 로그아웃
app.get('/api/admin/logout', (c) => {
  deleteCookie(c, 'admin_session')
  return c.redirect('/admin/login')
})

// 관리자 페이지 보호
app.use('/admin', authMiddleware)
app.route('/admin', adminRoutes)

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
                    <div class="flex items-center">
                        <h1 class="text-xl font-black" style="color: #093274;">AIELP</h1>
                        <span class="ml-2 text-sm text-gray-600">최고위과정</span>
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
                <div class="text-center text-white">
                    <div class="mb-6">
                        <span class="inline-block px-6 py-2 bg-[#ace3fc] text-[#093274] font-bold rounded-full text-sm">
                            제1기 전략 리더 선발 중
                        </span>
                    </div>
                    <h1 class="text-5xl lg:text-7xl font-black mb-6 leading-tight">
                        AI를 아는 리더와<br/>모르는 리더의 격차는
                    </h1>
                    <p class="text-3xl lg:text-4xl font-bold mb-8 text-[#fd6f22]">
                        3년 뒤 기업의 격차가 됩니다
                    </p>
                    <p class="text-xl lg:text-2xl mb-12 font-light max-w-3xl mx-auto leading-relaxed">
                        AIELP는 AI를 '도구'로 배우는 과정이 아니라<br/>
                        AI를 '<span class="font-bold text-[#fd6f22]">경영 무기</span>'로 설계하는 최고위 전략 과정입니다
                    </p>
                    
                    <!-- YouTube Video Embed -->
                    <div class="max-w-4xl mx-auto mb-12">
                        <div class="relative" style="padding-bottom: 56.25%; height: 0;">
                            <iframe 
                                src="https://www.youtube.com/embed/0INo8petUJw" 
                                frameborder="0" 
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                                allowfullscreen
                                class="absolute top-0 left-0 w-full h-full rounded-xl shadow-2xl"
                            ></iframe>
                        </div>
                    </div>
                    
                    <div class="flex flex-col sm:flex-row gap-4 justify-center items-center">
                        <a href="/apply" class="px-10 py-5 bg-[#fd6f22] text-white font-bold text-lg rounded-lg hover:opacity-90 transition-all duration-300 shadow-2xl transform hover:scale-105">
                            <i class="fas fa-rocket mr-2"></i>전략 리더 지원하기
                        </a>
                        <a href="#curriculum" class="px-10 py-5 bg-transparent border-2 border-white text-white font-bold text-lg rounded-lg hover:bg-white hover:text-[#093274] transition-all duration-300">
                            커리큘럼 보기
                        </a>
                    </div>
                    <div class="mt-8 flex items-center justify-center gap-8 text-sm">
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

        <!-- WHY Section -->
        <section class="py-20 bg-white" id="intro">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div class="text-center mb-16">
                    <h2 class="text-4xl lg:text-5xl font-black text-gray-900 mb-4">
                        왜 지금 AI 리더십인가?
                    </h2>
                    <p class="text-xl text-gray-600">
                        경영 환경이 바뀌고 있습니다. 준비된 리더만이 살아남습니다.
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
                            AI 도구만 도입해도 될까요? <strong>절대 아닙니다.</strong>
                            전략 설계 없이는 예산만 낭비하고 성과는 제로입니다.
                        </p>
                    </div>
                    
                    <div class="bg-gradient-to-br from-green-50 to-green-100 p-8 rounded-2xl border-l-4 border-green-500">
                        <div class="text-4xl mb-4">💡</div>
                        <h3 class="text-2xl font-bold text-gray-900 mb-3">리더의 이해도가 전부</h3>
                        <p class="text-gray-700 leading-relaxed">
                            개발자에게만 맡기면 안 됩니다. <strong>리더가 직접</strong> 전략을 설계하고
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
                    <h2 class="text-4xl lg:text-5xl font-black text-gray-900 mb-4">
                        누가 들어야 하는가?
                    </h2>
                    <p class="text-xl text-gray-600">
                        AIELP는 의사결정권을 가진 리더를 위한 과정입니다
                    </p>
                </div>
                
                <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow">
                        <div class="w-16 h-16 bg-[#ace3fc] rounded-full flex items-center justify-center mb-4">
                            <i class="fas fa-crown text-3xl text-[#093274]"></i>
                        </div>
                        <h3 class="text-xl font-bold text-gray-900 mb-2">기업 CEO 및 임원</h3>
                        <p class="text-gray-600">조직 전체의 AI 전략을 설계하고 실행을 총괄하는 리더</p>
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
                        <p class="text-gray-600">공공부문의 디지털 전환을 이끄는 의사결정자</p>
                    </div>
                    
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow">
                        <div class="w-16 h-16 bg-[#ace3fc] rounded-full flex items-center justify-center mb-4">
                            <i class="fas fa-rocket text-3xl text-[#093274]"></i>
                        </div>
                        <h3 class="text-xl font-bold text-gray-900 mb-2">AI 도입 준비 리더</h3>
                        <p class="text-gray-600">조직에 AI를 도입하려는 구체적 계획이 있는 리더</p>
                    </div>
                    
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow">
                        <div class="w-16 h-16 bg-[#ace3fc] rounded-full flex items-center justify-center mb-4">
                            <i class="fas fa-users-cog text-3xl text-[#093274]"></i>
                        </div>
                        <h3 class="text-xl font-bold text-gray-900 mb-2">개발팀 협업 리더</h3>
                        <p class="text-gray-600">내부 개발자, 외주 업체와 협업해야 하는 의사결정자</p>
                    </div>
                    
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow">
                        <div class="w-16 h-16 bg-[#ace3fc] rounded-full flex items-center justify-center mb-4">
                            <i class="fas fa-chart-line text-3xl text-[#093274]"></i>
                        </div>
                        <h3 class="text-xl font-bold text-gray-900 mb-2">사업 확장 리더</h3>
                        <p class="text-gray-600">AI 기반 신사업, 수익모델을 발굴하려는 리더</p>
                    </div>
                </div>
            </div>
        </section>

        <!-- RESULT Section -->
        <section class="py-20 bg-white" id="gallery">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div class="text-center mb-16">
                    <h2 class="text-4xl lg:text-5xl font-black text-gray-900 mb-4">
                        무엇이 달라지는가?
                    </h2>
                    <p class="text-xl text-gray-600">
                        AIELP 이수 후, 여러분은 이렇게 바뀝니다
                    </p>
                </div>
                
                <div class="bg-gradient-to-br from-purple-50 to-indigo-50 p-12 rounded-3xl">
                    <div class="grid md:grid-cols-2 gap-8">
                        <div class="space-y-6">
                            <div class="flex items-start gap-4">
                                <div class="flex-shrink-0 w-12 h-12 bg-[#093274] text-white rounded-full flex items-center justify-center font-bold text-lg">1</div>
                                <div>
                                    <h3 class="text-xl font-bold text-gray-900 mb-2">AI 전략 설계 능력</h3>
                                    <p class="text-gray-700">개인 AI 전략 로드맵 1부 완성, 우리 회사 AI 도입 실행 설계서 작성 가능</p>
                                </div>
                            </div>
                            
                            <div class="flex items-start gap-4">
                                <div class="flex-shrink-0 w-12 h-12 bg-[#093274] text-white rounded-full flex items-center justify-center font-bold text-lg">2</div>
                                <div>
                                    <h3 class="text-xl font-bold text-gray-900 mb-2">AI 도입 판단 기준 확보</h3>
                                    <p class="text-gray-700">어떤 AI를 언제, 어떻게 도입할지 명확한 판단 기준 확립</p>
                                </div>
                            </div>
                            
                            <div class="flex items-start gap-4">
                                <div class="flex-shrink-0 w-12 h-12 bg-[#093274] text-white rounded-full flex items-center justify-center font-bold text-lg">3</div>
                                <div>
                                    <h3 class="text-xl font-bold text-gray-900 mb-2">개발자와 대화 가능</h3>
                                    <p class="text-gray-700">AI 에이전트 구조 이해, 개발자·외주와 협업 가이드 작성 가능</p>
                                </div>
                            </div>
                        </div>
                        
                        <div class="space-y-6">
                            <div class="flex items-start gap-4">
                                <div class="flex-shrink-0 w-12 h-12 bg-[#fd6f22] text-white rounded-full flex items-center justify-center font-bold text-lg">4</div>
                                <div>
                                    <h3 class="text-xl font-bold text-gray-900 mb-2">외주·대행 검증 능력</h3>
                                    <p class="text-gray-700">AI 업체 제안서 분석, 비용 적정성 판단, 실행 가능성 평가 가능</p>
                                </div>
                            </div>
                            
                            <div class="flex items-start gap-4">
                                <div class="flex-shrink-0 w-12 h-12 bg-[#fd6f22] text-white rounded-full flex items-center justify-center font-bold text-lg">5</div>
                                <div>
                                    <h3 class="text-xl font-bold text-gray-900 mb-2">AI 기반 수익모델 발굴</h3>
                                    <p class="text-gray-700">AI를 활용한 신규 비즈니스 모델 설계 및 실행 계획 수립</p>
                                </div>
                            </div>
                            
                            <div class="flex items-start gap-4">
                                <div class="flex-shrink-0 w-12 h-12 bg-[#fd6f22] text-white rounded-full flex items-center justify-center font-bold text-lg">6</div>
                                <div>
                                    <h3 class="text-xl font-bold text-gray-900 mb-2">조직 적용 실행력</h3>
                                    <p class="text-gray-700">조직 적용 실행 체크리스트 작성, 단계별 실행 전략 수립</p>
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
                    <h2 class="text-4xl lg:text-5xl font-black text-gray-900 mb-4">
                        13주 전략 커리큘럼
                    </h2>
                    <p class="text-xl text-gray-600">
                        이론이 아닌 실행, 강의가 아닌 설계 중심
                    </p>
                </div>
                
                <div class="space-y-6">
                    <!-- Week 1 -->
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow border-l-4 border-[#fd6f22]">
                        <div class="flex items-start gap-6">
                            <div class="flex-shrink-0 w-24 text-center">
                                <div class="text-3xl font-black text-[#093274]">1주차</div>
                                <div class="text-sm text-gray-500 mt-1">오리엔테이션</div>
                            </div>
                            <div class="flex-1">
                                <h3 class="text-2xl font-bold text-gray-900 mb-3">AI 경영 패러다임의 전환</h3>
                                <p class="text-gray-700 mb-4">
                                    AI 시대의 경영 전략 이해와 리더의 역할 재정의. CEO가 직접 이해하고 실행해야 할 AI 전략의 핵심 요소를 파악합니다.
                                </p>
                                <div class="flex flex-wrap gap-4 text-sm">
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-user-tie text-[#fd6f22]"></i>
                                        <span class="text-gray-600">강사: 김철수 CEO (AI기업 대표)</span>
                                    </div>
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-file-alt text-[#093274]"></i>
                                        <span class="text-gray-600">결과물: AI 경영 전략 체크리스트</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Week 2 -->
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow border-l-4 border-purple-500">
                        <div class="flex items-start gap-6">
                            <div class="flex-shrink-0 w-24 text-center">
                                <div class="text-3xl font-black text-[#093274]">2주차</div>
                                <div class="text-sm text-gray-500 mt-1">전략 수립</div>
                            </div>
                            <div class="flex-1">
                                <h3 class="text-2xl font-bold text-gray-900 mb-3">AI 비즈니스 모델 설계</h3>
                                <p class="text-gray-700 mb-4">
                                    우리 기업에 적합한 AI 비즈니스 모델 도출 및 수익화 전략 수립. ROI 계산 방법론과 단계별 실행 계획 작성법을 학습합니다.
                                </p>
                                <div class="flex flex-wrap gap-4 text-sm">
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-user-tie text-[#fd6f22]"></i>
                                        <span class="text-gray-600">강사: 이영희 교수 (전략경영 전문)</span>
                                    </div>
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-file-alt text-[#093274]"></i>
                                        <span class="text-gray-600">결과물: AI 비즈니스 모델 캔버스</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Week 3 -->
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow border-l-4 border-blue-500">
                        <div class="flex items-start gap-6">
                            <div class="flex-shrink-0 w-24 text-center">
                                <div class="text-3xl font-black text-[#093274]">3주차</div>
                                <div class="text-sm text-gray-500 mt-1">실무 도구</div>
                            </div>
                            <div class="flex-1">
                                <h3 class="text-2xl font-bold text-gray-900 mb-3">GPT-4 & Claude 실전 활용</h3>
                                <p class="text-gray-700 mb-4">
                                    AI 언어 모델의 실무 활용법: 프롬프트 엔지니어링, 업무 자동화, 의사결정 지원. 경영진이 직접 사용할 수 있는 AI 워크플로우 구축.
                                </p>
                                <div class="flex flex-wrap gap-4 text-sm">
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-user-tie text-[#fd6f22]"></i>
                                        <span class="text-gray-600">강사: 박민수 AI 전문가</span>
                                    </div>
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-file-alt text-[#093274]"></i>
                                        <span class="text-gray-600">결과물: 맞춤형 프롬프트 라이브러리</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Week 4 -->
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow border-l-4 border-indigo-500">
                        <div class="flex items-start gap-6">
                            <div class="flex-shrink-0 w-24 text-center">
                                <div class="text-3xl font-black text-[#093274]">4주차</div>
                                <div class="text-sm text-gray-500 mt-1">에이전트</div>
                            </div>
                            <div class="flex-1">
                                <h3 class="text-2xl font-bold text-gray-900 mb-3">AI 에이전트 설계 워크샵</h3>
                                <p class="text-gray-700 mb-4">
                                    노코드/로우코드 도구를 활용한 AI 에이전트 구축. 실무에 바로 적용 가능한 자동화 시스템 설계 및 프로토타입 제작.
                                </p>
                                <div class="flex flex-wrap gap-4 text-sm">
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-user-tie text-[#fd6f22]"></i>
                                        <span class="text-gray-600">강사: 정다금 CTO</span>
                                    </div>
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-file-alt text-[#093274]"></i>
                                        <span class="text-gray-600">결과물: AI 에이전트 프로토타입</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Week 5 -->
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow border-l-4 border-green-500">
                        <div class="flex items-start gap-6">
                            <div class="flex-shrink-0 w-24 text-center">
                                <div class="text-3xl font-black text-[#093274]">5주차</div>
                                <div class="text-sm text-gray-500 mt-1">데이터 전략</div>
                            </div>
                            <div class="flex-1">
                                <h3 class="text-2xl font-bold text-gray-900 mb-3">AI를 위한 데이터 전략</h3>
                                <p class="text-gray-700 mb-4">
                                    데이터 수집, 정제, 활용 전략. AI 시스템 구축을 위한 데이터 인프라 설계와 데이터 거버넌스 체계 수립.
                                </p>
                                <div class="flex flex-wrap gap-4 text-sm">
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-user-tie text-[#fd6f22]"></i>
                                        <span class="text-gray-600">강사: 최동욱 데이터 과학자</span>
                                    </div>
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-file-alt text-[#093274]"></i>
                                        <span class="text-gray-600">결과물: 데이터 전략 로드맵</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Week 6 -->
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow border-l-4 border-yellow-500">
                        <div class="flex items-start gap-6">
                            <div class="flex-shrink-0 w-24 text-center">
                                <div class="text-3xl font-black text-[#093274]">6주차</div>
                                <div class="text-sm text-gray-500 mt-1">개발 협업</div>
                            </div>
                            <div class="flex-1">
                                <h3 class="text-2xl font-bold text-gray-900 mb-3">개발자와의 효과적 협업</h3>
                                <p class="text-gray-700 mb-4">
                                    기술 커뮤니케이션 방법론. 개발자에게 효과적으로 요구사항을 전달하고, 기술적 의사결정에 참여하는 방법.
                                </p>
                                <div class="flex flex-wrap gap-4 text-sm">
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-user-tie text-[#fd6f22]"></i>
                                        <span class="text-gray-600">강사: 강호동 테크 리더</span>
                                    </div>
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-file-alt text-[#093274]"></i>
                                        <span class="text-gray-600">결과물: 기술 요구사항 정의서</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Week 7 -->
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow border-l-4 border-red-500">
                        <div class="flex items-start gap-6">
                            <div class="flex-shrink-0 w-24 text-center">
                                <div class="text-3xl font-black text-[#093274]">7주차</div>
                                <div class="text-sm text-gray-500 mt-1">외주 관리</div>
                            </div>
                            <div class="flex-1">
                                <h3 class="text-2xl font-bold text-gray-900 mb-3">AI 프로젝트 외주 관리</h3>
                                <p class="text-gray-700 mb-4">
                                    외주 업체 선정, 계약, 프로젝트 관리. RFP 작성법, 기술 검증 방법, 납품물 평가 기준 수립.
                                </p>
                                <div class="flex flex-wrap gap-4 text-sm">
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-user-tie text-[#fd6f22]"></i>
                                        <span class="text-gray-600">강사: 유재석 PM 전문가</span>
                                    </div>
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-file-alt text-[#093274]"></i>
                                        <span class="text-gray-600">결과물: RFP 템플릿 & 체크리스트</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Week 8 -->
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow border-l-4 border-pink-500">
                        <div class="flex items-start gap-6">
                            <div class="flex-shrink-0 w-24 text-center">
                                <div class="text-3xl font-black text-[#093274]">8주차</div>
                                <div class="text-sm text-gray-500 mt-1">조직 변화</div>
                            </div>
                            <div class="flex-1">
                                <h3 class="text-2xl font-bold text-gray-900 mb-3">AI 도입을 위한 조직 변화 관리</h3>
                                <p class="text-gray-700 mb-4">
                                    조직 문화 혁신과 구성원 교육 전략. AI 도입에 대한 저항 관리와 성공적인 변화 관리 방법론.
                                </p>
                                <div class="flex flex-wrap gap-4 text-sm">
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-user-tie text-[#fd6f22]"></i>
                                        <span class="text-gray-600">강사: 신동엽 조직 컨설턴트</span>
                                    </div>
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-file-alt text-[#093274]"></i>
                                        <span class="text-gray-600">결과물: 변화 관리 계획서</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Week 9 -->
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow border-l-4 border-teal-500">
                        <div class="flex items-start gap-6">
                            <div class="flex-shrink-0 w-24 text-center">
                                <div class="text-3xl font-black text-[#093274]">9주차</div>
                                <div class="text-sm text-gray-500 mt-1">법률·윤리</div>
                            </div>
                            <div class="flex-1">
                                <h3 class="text-2xl font-bold text-gray-900 mb-3">AI 법률·윤리·규제 대응</h3>
                                <p class="text-gray-700 mb-4">
                                    AI 관련 법률 이슈, 개인정보 보호, 저작권, 책임 소재. 윤리적 AI 사용 가이드라인 수립.
                                </p>
                                <div class="flex flex-wrap gap-4 text-sm">
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-user-tie text-[#fd6f22]"></i>
                                        <span class="text-gray-600">강사: 김영란 변호사</span>
                                    </div>
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-file-alt text-[#093274]"></i>
                                        <span class="text-gray-600">결과물: AI 윤리 가이드라인</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Week 10 -->
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow border-l-4 border-orange-500">
                        <div class="flex items-start gap-6">
                            <div class="flex-shrink-0 w-24 text-center">
                                <div class="text-3xl font-black text-[#093274]">10주차</div>
                                <div class="text-sm text-gray-500 mt-1">성과 측정</div>
                            </div>
                            <div class="flex-1">
                                <h3 class="text-2xl font-bold text-gray-900 mb-3">AI 프로젝트 성과 측정과 ROI</h3>
                                <p class="text-gray-700 mb-4">
                                    정량적·정성적 성과 지표 설계. AI 투자 대비 효과 측정 방법론과 지속적 개선 체계 구축.
                                </p>
                                <div class="flex flex-wrap gap-4 text-sm">
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-user-tie text-[#fd6f22]"></i>
                                        <span class="text-gray-600">강사: 이경규 CFO</span>
                                    </div>
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-file-alt text-[#093274]"></i>
                                        <span class="text-gray-600">결과물: 성과 측정 대시보드</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Week 11 -->
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow border-l-4 border-purple-600">
                        <div class="flex items-start gap-6">
                            <div class="flex-shrink-0 w-24 text-center">
                                <div class="text-3xl font-black text-[#093274]">11주차</div>
                                <div class="text-sm text-gray-500 mt-1">종합 설계</div>
                            </div>
                            <div class="flex-1">
                                <h3 class="text-2xl font-bold text-gray-900 mb-3">AI 전략 실행 설계서 작성</h3>
                                <p class="text-gray-700 mb-4">
                                    13주간 학습한 내용을 종합하여 우리 조직의 AI 전략 실행 설계서 작성. 1:1 멘토링 진행.
                                </p>
                                <div class="flex flex-wrap gap-4 text-sm">
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-user-tie text-[#fd6f22]"></i>
                                        <span class="text-gray-600">강사: 전 강사진 1:1 멘토링</span>
                                    </div>
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-file-alt text-[#093274]"></i>
                                        <span class="text-gray-600">결과물: AI 전략 실행 설계서 (1차)</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Week 12 -->
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow border-l-4 border-blue-600">
                        <div class="flex items-start gap-6">
                            <div class="flex-shrink-0 w-24 text-center">
                                <div class="text-3xl font-black text-[#093274]">12주차</div>
                                <div class="text-sm text-gray-500 mt-1">발표·피드백</div>
                            </div>
                            <div class="flex-1">
                                <h3 class="text-2xl font-bold text-gray-900 mb-3">전략 발표 및 동료 피드백</h3>
                                <p class="text-gray-700 mb-4">
                                    각자의 AI 전략 실행 설계서 발표. 동료 리더들과의 토론을 통한 전략 검증 및 개선.
                                </p>
                                <div class="flex flex-wrap gap-4 text-sm">
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-user-tie text-[#fd6f22]"></i>
                                        <span class="text-gray-600">강사: 전 강사진 & 동료 리더</span>
                                    </div>
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-file-alt text-[#093274]"></i>
                                        <span class="text-gray-600">결과물: 발표 자료 & 피드백 리포트</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Week 13 -->
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow border-l-4 border-green-600">
                        <div class="flex items-start gap-6">
                            <div class="flex-shrink-0 w-24 text-center">
                                <div class="text-3xl font-black text-[#093274]">13주차</div>
                                <div class="text-sm text-gray-500 mt-1">수료·네트워킹</div>
                            </div>
                            <div class="flex-1">
                                <h3 class="text-2xl font-bold text-gray-900 mb-3">최종 전략 확정 및 수료식</h3>
                                <p class="text-gray-700 mb-4">
                                    최종 AI 전략 실행 설계서 제출 및 수료. 동문 네트워크 형성과 지속적 성장 계획 수립.
                                </p>
                                <div class="flex flex-wrap gap-4 text-sm">
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-user-tie text-[#fd6f22]"></i>
                                        <span class="text-gray-600">강사: 전 강사진 & 원장</span>
                                    </div>
                                    <div class="flex items-center gap-2">
                                        <i class="fas fa-file-alt text-[#093274]"></i>
                                        <span class="text-gray-600">결과물: AI 전략 실행 설계서 (최종본) & 수료증</span>
                                    </div>
                                </div>
                            </div>
                        </div>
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
                        <h3 class="text-lg font-bold text-gray-900 mb-2">정부지원사업 우선 협업</h3>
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
        <section class="py-20 bg-[#093274] text-white">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div class="text-center mb-16">
                    <h2 class="text-4xl lg:text-5xl font-black mb-4">
                        등록 안내
                    </h2>
                    <p class="text-xl text-[#ace3fc]">
                        전략 선발형 등록 시스템
                    </p>
                </div>
                
                <div class="grid md:grid-cols-4 gap-6 max-w-7xl mx-auto">
                    <!-- 2월 28일 특별가 -->
                    <div class="bg-[#fd6f22] p-8 rounded-2xl border-4 border-yellow-300 transform scale-105 shadow-2xl relative">
                        <div class="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-yellow-300 text-[#093274] px-4 py-1 rounded-full text-xs font-bold">
                            2/28까지 한정
                        </div>
                        <div class="text-sm text-yellow-100 font-bold mb-2 mt-4">SPECIAL OFFER</div>
                        <h3 class="text-2xl font-bold mb-4">특별 얼리버드</h3>
                        <div class="text-4xl font-black mb-4">250<span class="text-2xl">만원</span></div>
                        <p class="text-yellow-100 text-sm mb-6">2월 28일까지 등록 시</p>
                        <ul class="space-y-3 mb-8 text-sm">
                            <li class="flex items-start gap-2">
                                <i class="fas fa-check text-yellow-300 mt-1"></i>
                                <span>전체 혜택 동일 제공</span>
                            </li>
                            <li class="flex items-start gap-2">
                                <i class="fas fa-check text-yellow-300 mt-1"></i>
                                <span>특별 할인 적용</span>
                            </li>
                            <li class="flex items-start gap-2">
                                <i class="fas fa-check text-yellow-300 mt-1"></i>
                                <span>우선 상담 제공</span>
                            </li>
                        </ul>
                        <a href="/apply?type=special_early" class="block text-center px-6 py-3 bg-white text-[#fd6f22] font-bold rounded-lg hover:bg-yellow-300 transition">
                            지원하기
                        </a>
                    </div>
                    
                    <!-- 얼리버드 -->
                    <div class="bg-white/10 backdrop-blur-sm p-8 rounded-2xl border border-[#ace3fc]">
                        <div class="text-sm text-[#ace3fc] font-bold mb-2">EARLY BIRD</div>
                        <h3 class="text-2xl font-bold mb-4">얼리 전략 리더 등록</h3>
                        <div class="text-4xl font-black mb-4">220<span class="text-2xl">만원</span></div>
                        <p class="text-[#ace3fc] text-sm mb-6">선착순 10명 한정</p>
                        <ul class="space-y-3 mb-8 text-sm">
                            <li class="flex items-start gap-2">
                                <i class="fas fa-check text-[#fd6f22] mt-1"></i>
                                <span>전체 혜택 동일 제공</span>
                            </li>
                            <li class="flex items-start gap-2">
                                <i class="fas fa-check text-[#fd6f22] mt-1"></i>
                                <span>전략 리더 인증 배지</span>
                            </li>
                        </ul>
                        <a href="/apply?type=early_bird" class="block text-center px-6 py-3 bg-[#fd6f22] text-white font-bold rounded-lg hover:opacity-90 transition">
                            지원하기
                        </a>
                    </div>
                    
                    <!-- 일반 -->
                    <div class="bg-white/10 backdrop-blur-sm p-8 rounded-2xl border border-[#ace3fc]">
                        <div class="text-sm text-[#ace3fc] font-bold mb-2">REGULAR</div>
                        <h3 class="text-2xl font-bold mb-4">일반 등록</h3>
                        <div class="text-4xl font-black mb-4">280<span class="text-2xl">만원</span></div>
                        <p class="text-[#ace3fc] text-sm mb-6">정상 수강료</p>
                        <ul class="space-y-3 mb-8 text-sm">
                            <li class="flex items-start gap-2">
                                <i class="fas fa-check text-[#fd6f22] mt-1"></i>
                                <span>전체 혜택 제공</span>
                            </li>
                            <li class="flex items-start gap-2">
                                <i class="fas fa-check text-[#fd6f22] mt-1"></i>
                                <span>AIELP 인증서</span>
                            </li>
                        </ul>
                        <a href="/apply?type=regular" class="block text-center px-6 py-3 bg-white text-[#093274] font-bold rounded-lg hover:bg-[#ace3fc] transition">
                            지원하기
                        </a>
                    </div>
                    
                    <!-- 법인 -->
                    <div class="bg-white/10 backdrop-blur-sm p-8 rounded-2xl border border-[#ace3fc]">
                        <div class="text-sm text-[#ace3fc] font-bold mb-2">CORPORATE</div>
                        <h3 class="text-2xl font-bold mb-4">법인 2인 이상 등록</h3>
                        <div class="text-4xl font-black mb-4">252<span class="text-2xl">만원</span></div>
                        <p class="text-[#ace3fc] text-sm mb-6">1인당 가격 (10% 할인)</p>
                        <ul class="space-y-3 mb-8 text-sm">
                            <li class="flex items-start gap-2">
                                <i class="fas fa-check text-[#fd6f22] mt-1"></i>
                                <span>조직 맞춤 컨설팅</span>
                            </li>
                            <li class="flex items-start gap-2">
                                <i class="fas fa-check text-[#fd6f22] mt-1"></i>
                                <span>그룹 프로젝트 지원</span>
                            </li>
                        </ul>
                        <a href="/apply?type=corporate" class="block text-center px-6 py-3 bg-[#ace3fc] text-[#093274] font-bold rounded-lg hover:bg-white transition">
                            지원하기
                        </a>
                    </div>
                </div>
            </div>
        </section>

        <!-- CTA Section -->
        <section class="py-20 bg-gradient-to-r from-[#093274] to-[#1a5cb8] text-white">
            <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                <h2 class="text-4xl lg:text-5xl font-black mb-6">
                    AI 시대, 준비된 리더가 되십시오
                </h2>
                <p class="text-xl mb-10 leading-relaxed">
                    AIELP는 단순히 AI를 배우는 과정이 아닙니다.<br/>
                    기업의 미래를 설계하는 전략 과정입니다.
                </p>
                <a href="/apply" class="inline-block px-12 py-5 bg-[#fd6f22] text-white font-black text-xl rounded-lg hover:opacity-90 transition-all duration-300 shadow-2xl transform hover:scale-105">
                    <i class="fas fa-edit mr-2"></i>전략 리더 지원서 작성하기
                </a>
                <div class="mt-8 text-sm text-[#ace3fc]">
                    <i class="fas fa-clock mr-2"></i>지원서 작성 시간: 약 10분
                </div>
            </div>
        </section>

        <!-- NEWS Section -->
        <section class="py-20 bg-gray-50" id="news">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div class="text-center mb-16">
                    <h2 class="text-4xl lg:text-5xl font-black text-gray-900 mb-4">
                        교육원 소식
                    </h2>
                    <p class="text-xl text-gray-600">
                        최신 AI 트렌드와 교육 소식을 확인하세요
                    </p>
                </div>
                
                <div class="grid md:grid-cols-3 gap-8">
                    <!-- News Card 1 -->
                    <div class="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition-shadow">
                        <div class="h-48 bg-gradient-to-br from-[#093274] to-[#ace3fc]"></div>
                        <div class="p-6">
                            <div class="text-sm text-gray-500 mb-2">2026.02.15</div>
                            <h3 class="text-xl font-bold text-gray-900 mb-3">AIELP 제1기 모집 시작</h3>
                            <p class="text-gray-600 mb-4">AI Executive Leadership Program 제1기 전략 리더 선발이 시작되었습니다.</p>
                            <a href="#apply" class="text-[#fd6f22] font-bold hover:underline">
                                자세히 보기 →
                            </a>
                        </div>
                    </div>
                    
                    <!-- News Card 2 -->
                    <div class="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition-shadow">
                        <div class="h-48 bg-gradient-to-br from-[#fd6f22] to-[#ace3fc]"></div>
                        <div class="p-6">
                            <div class="text-sm text-gray-500 mb-2">2026.02.10</div>
                            <h3 class="text-xl font-bold text-gray-900 mb-3">2월 28일까지 특별 가격</h3>
                            <p class="text-gray-600 mb-4">얼리버드 등록 시 250만원 특별 할인 혜택을 제공합니다.</p>
                            <a href="#apply" class="text-[#fd6f22] font-bold hover:underline">
                                자세히 보기 →
                            </a>
                        </div>
                    </div>
                    
                    <!-- News Card 3 -->
                    <div class="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition-shadow">
                        <div class="h-48 bg-gradient-to-br from-[#ace3fc] to-[#093274]"></div>
                        <div class="p-6">
                            <div class="text-sm text-gray-500 mb-2">2026.02.05</div>
                            <h3 class="text-xl font-bold text-gray-900 mb-3">13주 무결석자 혜택 안내</h3>
                            <p class="text-gray-600 mb-4">13주 전 과정 무결석 시 특별 혜택을 제공합니다.</p>
                            <a href="#apply" class="text-[#fd6f22] font-bold hover:underline">
                                자세히 보기 →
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
                        <h4 class="font-bold mb-3">연락처</h4>
                        <p class="text-sm text-[#ace3fc]">
                            상담문의: <strong class="text-[#fd6f22]">010-4608-5799</strong><br/>
                            이메일: hkaiedu@naver.com
                        </p>
                    </div>
                    <div>
                        <h4 class="font-bold mb-3">주소 및 입금 계좌</h4>
                        <p class="text-sm text-[#ace3fc] mb-3">
                            부산시 수영구 수영로 465<br/>
                            남천빌딩 6층
                        </p>
                        <p class="text-sm text-[#ace3fc]">
                            입금계좌: <strong class="text-[#fd6f22]">국민은행 114001-04-227840</strong><br/>
                            예금주: 정다금 (한국인공지능전문교육원)
                        </p>
                    </div>
                </div>
                <div class="border-t border-[#ace3fc]/30 pt-8 text-center">
                    <p class="text-sm text-[#ace3fc]">
                        사업자등록번호: 884-67-00487
                    </p>
                    <p class="text-sm text-[#ace3fc] mt-2">
                        Copyright © 2026 한국인공지능전문교육원 All rights reserved.
                    </p>
                    <div class="mt-4 text-sm">
                        <a href="https://www.koreaaiedu.co.kr/" target="_blank" class="text-[#ace3fc] hover:text-white transition mr-4">
                            <i class="fas fa-external-link-alt mr-1"></i>교육원 홈페이지
                        </a>
                        <a href="/admin" class="text-[#ace3fc]/70 hover:text-white transition text-xs">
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

export default app
