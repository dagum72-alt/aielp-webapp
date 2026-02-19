import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'
import applyRoutes from './apply'
import adminRoutes from './admin'

type Bindings = {
  DB: D1Database;
}

const app = new Hono<{ Bindings: Bindings }>()

// CORS 설정
app.use('/api/*', cors())

// Static files
app.use('/static/*', serveStatic({ root: './public' }))

// 라우트 등록
app.route('/apply', applyRoutes)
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
          .gradient-bg { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
          .hero-pattern { background-image: url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E"); }
        </style>
    </head>
    <body class="bg-gray-50">
        <!-- Hero Section -->
        <section class="gradient-bg hero-pattern relative overflow-hidden">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-32">
                <div class="text-center text-white">
                    <div class="mb-6">
                        <span class="inline-block px-6 py-2 bg-white/20 backdrop-blur-sm rounded-full text-sm font-medium">
                            제1기 전략 리더 선발 중
                        </span>
                    </div>
                    <h1 class="text-5xl lg:text-7xl font-black mb-6 leading-tight">
                        AI를 아는 리더와<br/>모르는 리더의 격차는
                    </h1>
                    <p class="text-3xl lg:text-4xl font-bold mb-8 text-yellow-300">
                        3년 뒤 기업의 격차가 됩니다
                    </p>
                    <p class="text-xl lg:text-2xl mb-12 font-light max-w-3xl mx-auto leading-relaxed">
                        AIELP는 AI를 '도구'로 배우는 과정이 아니라<br/>
                        AI를 '<span class="font-bold text-yellow-300">경영 무기</span>'로 설계하는 최고위 전략 과정입니다
                    </p>
                    <div class="flex flex-col sm:flex-row gap-4 justify-center items-center">
                        <a href="/apply" class="px-10 py-5 bg-white text-purple-700 font-bold text-lg rounded-lg hover:bg-yellow-300 hover:text-purple-900 transition-all duration-300 shadow-2xl transform hover:scale-105">
                            <i class="fas fa-rocket mr-2"></i>전략 리더 지원하기
                        </a>
                        <a href="#curriculum" class="px-10 py-5 bg-transparent border-2 border-white text-white font-bold text-lg rounded-lg hover:bg-white hover:text-purple-700 transition-all duration-300">
                            커리큘럼 보기
                        </a>
                    </div>
                    <div class="mt-8 flex items-center justify-center gap-8 text-sm">
                        <div class="flex items-center gap-2">
                            <i class="fas fa-check-circle text-yellow-300"></i>
                            <span>13주 집중 과정</span>
                        </div>
                        <div class="flex items-center gap-2">
                            <i class="fas fa-check-circle text-yellow-300"></i>
                            <span>1:1 맞춤 컨설팅</span>
                        </div>
                        <div class="flex items-center gap-2">
                            <i class="fas fa-check-circle text-yellow-300"></i>
                            <span>실전 중심 교육</span>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <!-- WHY Section -->
        <section class="py-20 bg-white" id="why">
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
                    <div class="bg-gradient-to-br from-red-50 to-red-100 p-8 rounded-2xl border-l-4 border-red-500">
                        <div class="text-4xl mb-4">⚠️</div>
                        <h3 class="text-2xl font-bold text-gray-900 mb-3">격차는 이미 시작됐습니다</h3>
                        <p class="text-gray-700 leading-relaxed">
                            AI 도입 기업과 미도입 기업의 생산성 격차는 <strong>300% 이상</strong>. 
                            2년 내 따라잡기 불가능한 수준으로 벌어집니다.
                        </p>
                    </div>
                    
                    <div class="bg-gradient-to-br from-orange-50 to-orange-100 p-8 rounded-2xl border-l-4 border-orange-500">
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
        <section class="py-20 bg-gray-50" id="who">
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
                        <div class="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mb-4">
                            <i class="fas fa-crown text-3xl text-purple-600"></i>
                        </div>
                        <h3 class="text-xl font-bold text-gray-900 mb-2">기업 CEO 및 임원</h3>
                        <p class="text-gray-600">조직 전체의 AI 전략을 설계하고 실행을 총괄하는 리더</p>
                    </div>
                    
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow">
                        <div class="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                            <i class="fas fa-gavel text-3xl text-blue-600"></i>
                        </div>
                        <h3 class="text-xl font-bold text-gray-900 mb-2">전문자격사</h3>
                        <p class="text-gray-600">변호사, 회계사, 의사 등 전문직 종사자</p>
                    </div>
                    
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow">
                        <div class="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                            <i class="fas fa-building text-3xl text-green-600"></i>
                        </div>
                        <h3 class="text-xl font-bold text-gray-900 mb-2">공공기관 기관장급</h3>
                        <p class="text-gray-600">공공부문의 디지털 전환을 이끄는 의사결정자</p>
                    </div>
                    
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow">
                        <div class="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mb-4">
                            <i class="fas fa-rocket text-3xl text-yellow-600"></i>
                        </div>
                        <h3 class="text-xl font-bold text-gray-900 mb-2">AI 도입 준비 리더</h3>
                        <p class="text-gray-600">조직에 AI를 도입하려는 구체적 계획이 있는 리더</p>
                    </div>
                    
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow">
                        <div class="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
                            <i class="fas fa-users-cog text-3xl text-red-600"></i>
                        </div>
                        <h3 class="text-xl font-bold text-gray-900 mb-2">개발팀 협업 리더</h3>
                        <p class="text-gray-600">내부 개발자, 외주 업체와 협업해야 하는 의사결정자</p>
                    </div>
                    
                    <div class="bg-white p-8 rounded-xl shadow-lg hover:shadow-2xl transition-shadow">
                        <div class="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mb-4">
                            <i class="fas fa-chart-line text-3xl text-indigo-600"></i>
                        </div>
                        <h3 class="text-xl font-bold text-gray-900 mb-2">사업 확장 리더</h3>
                        <p class="text-gray-600">AI 기반 신사업, 수익모델을 발굴하려는 리더</p>
                    </div>
                </div>
            </div>
        </section>

        <!-- RESULT Section -->
        <section class="py-20 bg-white" id="result">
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
                                <div class="flex-shrink-0 w-12 h-12 bg-purple-600 text-white rounded-full flex items-center justify-center font-bold text-lg">1</div>
                                <div>
                                    <h3 class="text-xl font-bold text-gray-900 mb-2">AI 전략 설계 능력</h3>
                                    <p class="text-gray-700">개인 AI 전략 로드맵 1부 완성, 우리 회사 AI 도입 실행 설계서 작성 가능</p>
                                </div>
                            </div>
                            
                            <div class="flex items-start gap-4">
                                <div class="flex-shrink-0 w-12 h-12 bg-purple-600 text-white rounded-full flex items-center justify-center font-bold text-lg">2</div>
                                <div>
                                    <h3 class="text-xl font-bold text-gray-900 mb-2">AI 도입 판단 기준 확보</h3>
                                    <p class="text-gray-700">어떤 AI를 언제, 어떻게 도입할지 명확한 판단 기준 확립</p>
                                </div>
                            </div>
                            
                            <div class="flex items-start gap-4">
                                <div class="flex-shrink-0 w-12 h-12 bg-purple-600 text-white rounded-full flex items-center justify-center font-bold text-lg">3</div>
                                <div>
                                    <h3 class="text-xl font-bold text-gray-900 mb-2">개발자와 대화 가능</h3>
                                    <p class="text-gray-700">AI 에이전트 구조 이해, 개발자·외주와 협업 가이드 작성 가능</p>
                                </div>
                            </div>
                        </div>
                        
                        <div class="space-y-6">
                            <div class="flex items-start gap-4">
                                <div class="flex-shrink-0 w-12 h-12 bg-indigo-600 text-white rounded-full flex items-center justify-center font-bold text-lg">4</div>
                                <div>
                                    <h3 class="text-xl font-bold text-gray-900 mb-2">외주·대행 검증 능력</h3>
                                    <p class="text-gray-700">AI 업체 제안서 분석, 비용 적정성 판단, 실행 가능성 평가 가능</p>
                                </div>
                            </div>
                            
                            <div class="flex items-start gap-4">
                                <div class="flex-shrink-0 w-12 h-12 bg-indigo-600 text-white rounded-full flex items-center justify-center font-bold text-lg">5</div>
                                <div>
                                    <h3 class="text-xl font-bold text-gray-900 mb-2">AI 기반 수익모델 발굴</h3>
                                    <p class="text-gray-700">AI를 활용한 신규 비즈니스 모델 설계 및 실행 계획 수립</p>
                                </div>
                            </div>
                            
                            <div class="flex items-start gap-4">
                                <div class="flex-shrink-0 w-12 h-12 bg-indigo-600 text-white rounded-full flex items-center justify-center font-bold text-lg">6</div>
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
                
                <div class="grid md:grid-cols-4 gap-6">
                    <div class="bg-white p-6 rounded-xl shadow-md">
                        <div class="text-purple-600 font-bold text-sm mb-2">1-3주차</div>
                        <h3 class="text-xl font-bold text-gray-900 mb-3">AI 전략 기초</h3>
                        <ul class="text-gray-600 text-sm space-y-2">
                            <li>• AI 비즈니스 이해</li>
                            <li>• 경영 전략 설계</li>
                            <li>• ROI 분석 방법</li>
                        </ul>
                    </div>
                    
                    <div class="bg-white p-6 rounded-xl shadow-md">
                        <div class="text-indigo-600 font-bold text-sm mb-2">4-6주차</div>
                        <h3 class="text-xl font-bold text-gray-900 mb-3">AI 도구 실습</h3>
                        <ul class="text-gray-600 text-sm space-y-2">
                            <li>• GPT-4 활용법</li>
                            <li>• AI 에이전트 설계</li>
                            <li>• 자동화 구축</li>
                        </ul>
                    </div>
                    
                    <div class="bg-white p-6 rounded-xl shadow-md">
                        <div class="text-blue-600 font-bold text-sm mb-2">7-10주차</div>
                        <h3 class="text-xl font-bold text-gray-900 mb-3">실전 적용</h3>
                        <ul class="text-gray-600 text-sm space-y-2">
                            <li>• 조직 도입 전략</li>
                            <li>• 개발자 협업</li>
                            <li>• 외주 관리</li>
                        </ul>
                    </div>
                    
                    <div class="bg-white p-6 rounded-xl shadow-md">
                        <div class="text-green-600 font-bold text-sm mb-2">11-13주차</div>
                        <h3 class="text-xl font-bold text-gray-900 mb-3">종합 프로젝트</h3>
                        <ul class="text-gray-600 text-sm space-y-2">
                            <li>• 전략 설계서 작성</li>
                            <li>• 발표 및 피드백</li>
                            <li>• 실행 계획 수립</li>
                        </ul>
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
                        <i class="fas fa-robot text-5xl text-purple-600 mb-4"></i>
                        <h3 class="text-lg font-bold text-gray-900 mb-2">업무 AI 에이전트 제공</h3>
                        <p class="text-sm text-gray-600">맞춤형 AI 도구 무상 제공</p>
                    </div>
                    
                    <div class="text-center p-8 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl">
                        <i class="fas fa-handshake text-5xl text-blue-600 mb-4"></i>
                        <h3 class="text-lg font-bold text-gray-900 mb-2">1:1 무료 컨설팅</h3>
                        <p class="text-sm text-gray-600">AI 도입 기업 전문 컨설팅</p>
                    </div>
                    
                    <div class="text-center p-8 bg-gradient-to-br from-green-50 to-green-100 rounded-xl">
                        <i class="fas fa-flag text-5xl text-green-600 mb-4"></i>
                        <h3 class="text-lg font-bold text-gray-900 mb-2">정부지원사업 우선 협업</h3>
                        <p class="text-sm text-gray-600">AI 관련 정부 과제 연계</p>
                    </div>
                    
                    <div class="text-center p-8 bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl">
                        <i class="fas fa-video text-5xl text-yellow-600 mb-4"></i>
                        <h3 class="text-lg font-bold text-gray-900 mb-2">기업 홍보영상 제작</h3>
                        <p class="text-sm text-gray-600">조건부 홍보 콘텐츠 제공</p>
                    </div>
                </div>
            </div>
        </section>

        <!-- Pricing Section -->
        <section class="py-20 bg-gray-900 text-white">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div class="text-center mb-16">
                    <h2 class="text-4xl lg:text-5xl font-black mb-4">
                        등록 안내
                    </h2>
                    <p class="text-xl text-gray-300">
                        전략 선발형 등록 시스템
                    </p>
                </div>
                
                <div class="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
                    <div class="bg-gray-800 p-8 rounded-2xl border border-gray-700">
                        <div class="text-sm text-yellow-400 font-bold mb-2">EARLY BIRD</div>
                        <h3 class="text-2xl font-bold mb-4">얼리 전략 리더 등록</h3>
                        <div class="text-4xl font-black mb-4">220<span class="text-2xl">만원</span></div>
                        <p class="text-gray-400 text-sm mb-6">선착순 10명 한정</p>
                        <ul class="space-y-3 mb-8 text-sm">
                            <li class="flex items-start gap-2">
                                <i class="fas fa-check text-yellow-400 mt-1"></i>
                                <span>전체 혜택 동일 제공</span>
                            </li>
                            <li class="flex items-start gap-2">
                                <i class="fas fa-check text-yellow-400 mt-1"></i>
                                <span>전략 리더 인증 배지</span>
                            </li>
                        </ul>
                        <a href="/apply?type=early_bird" class="block text-center px-6 py-3 bg-yellow-400 text-gray-900 font-bold rounded-lg hover:bg-yellow-300 transition">
                            지원하기
                        </a>
                    </div>
                    
                    <div class="bg-gradient-to-br from-purple-600 to-indigo-600 p-8 rounded-2xl border-4 border-yellow-400 transform scale-105 shadow-2xl">
                        <div class="text-sm text-yellow-300 font-bold mb-2">REGULAR</div>
                        <h3 class="text-2xl font-bold mb-4">일반 등록</h3>
                        <div class="text-4xl font-black mb-4">280<span class="text-2xl">만원</span></div>
                        <p class="text-purple-200 text-sm mb-6">정상 수강료</p>
                        <ul class="space-y-3 mb-8 text-sm">
                            <li class="flex items-start gap-2">
                                <i class="fas fa-check text-yellow-300 mt-1"></i>
                                <span>전체 혜택 제공</span>
                            </li>
                            <li class="flex items-start gap-2">
                                <i class="fas fa-check text-yellow-300 mt-1"></i>
                                <span>AIELP 인증서</span>
                            </li>
                        </ul>
                        <a href="/apply?type=regular" class="block text-center px-6 py-3 bg-white text-purple-700 font-bold rounded-lg hover:bg-yellow-300 transition">
                            지원하기
                        </a>
                    </div>
                    
                    <div class="bg-gray-800 p-8 rounded-2xl border border-gray-700">
                        <div class="text-sm text-blue-400 font-bold mb-2">CORPORATE</div>
                        <h3 class="text-2xl font-bold mb-4">법인 2인 이상 등록</h3>
                        <div class="text-4xl font-black mb-4">252<span class="text-2xl">만원</span></div>
                        <p class="text-gray-400 text-sm mb-6">1인당 가격 (10% 할인)</p>
                        <ul class="space-y-3 mb-8 text-sm">
                            <li class="flex items-start gap-2">
                                <i class="fas fa-check text-blue-400 mt-1"></i>
                                <span>조직 맞춤 컨설팅</span>
                            </li>
                            <li class="flex items-start gap-2">
                                <i class="fas fa-check text-blue-400 mt-1"></i>
                                <span>그룹 프로젝트 지원</span>
                            </li>
                        </ul>
                        <a href="/apply?type=corporate" class="block text-center px-6 py-3 bg-blue-500 text-white font-bold rounded-lg hover:bg-blue-400 transition">
                            지원하기
                        </a>
                    </div>
                </div>
            </div>
        </section>

        <!-- CTA Section -->
        <section class="py-20 bg-gradient-to-r from-purple-600 to-indigo-600 text-white">
            <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                <h2 class="text-4xl lg:text-5xl font-black mb-6">
                    AI 시대, 준비된 리더가 되십시오
                </h2>
                <p class="text-xl mb-10 leading-relaxed">
                    AIELP는 단순히 AI를 배우는 과정이 아닙니다.<br/>
                    기업의 미래를 설계하는 전략 과정입니다.
                </p>
                <a href="/apply" class="inline-block px-12 py-5 bg-yellow-400 text-purple-900 font-black text-xl rounded-lg hover:bg-yellow-300 transition-all duration-300 shadow-2xl transform hover:scale-105">
                    <i class="fas fa-edit mr-2"></i>전략 리더 지원서 작성하기
                </a>
                <div class="mt-8 text-sm text-purple-200">
                    <i class="fas fa-clock mr-2"></i>지원서 작성 시간: 약 10분
                </div>
            </div>
        </section>

        <!-- Footer -->
        <footer class="bg-gray-900 text-gray-400 py-12">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                <p class="text-lg font-bold text-white mb-2">AIELP - AI Executive Leadership Program</p>
                <p class="text-sm">AI를 경영 전략 무기로 만드는 최고위 과정</p>
                <div class="mt-6 text-sm">
                    <a href="/admin" class="hover:text-white transition">관리자</a>
                </div>
            </div>
        </footer>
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
        referrer_name, referrer_email
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      data.name, data.email, data.phone, data.company, data.position,
      data.revenue_scale, data.employee_count, data.industry,
      data.ai_adoption_stage, JSON.stringify(data.ai_use_cases || []),
      data.leader_type, data.role_focus,
      data.participation_purpose, data.expected_outcome, data.specific_challenges,
      JSON.stringify(data.ai_tools_used || []), data.technical_level, JSON.stringify(data.learning_goals || []),
      data.registration_type, data.payment_amount,
      data.referrer_name || null, data.referrer_email || null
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
