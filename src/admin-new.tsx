import { Hono } from 'hono'
import { setCookie, getCookie } from 'hono/cookie'

type Bindings = {
  DB: D1Database;
}

const adminRoutes = new Hono<{ Bindings: Bindings }>()

// 로그인 페이지
adminRoutes.get('/login', (c) => {
  return c.html(\`
    <!DOCTYPE html>
    <html lang="ko">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>관리자 로그인 - AIELP</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;700;900&display=swap');
          body { font-family: 'Noto Sans KR', sans-serif; }
        </style>
    </head>
    <body class="bg-[#eeeeee] min-h-screen flex items-center justify-center">
        <div class="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">
            <div class="text-center mb-8">
                <div class="w-20 h-20 bg-[#093274] rounded-full flex items-center justify-center mx-auto mb-4">
                    <i class="fas fa-lock text-3xl text-white"></i>
                </div>
                <h1 class="text-3xl font-black text-[#093274]">관리자 로그인</h1>
                <p class="text-gray-600 mt-2">AIELP 관리 시스템</p>
            </div>
            
            <form id="loginForm" class="space-y-6">
                <div>
                    <label class="block text-sm font-bold text-gray-700 mb-2">아이디</label>
                    <input type="text" id="username" required class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#093274] focus:border-transparent" placeholder="admin">
                </div>
                
                <div>
                    <label class="block text-sm font-bold text-gray-700 mb-2">비밀번호</label>
                    <input type="password" id="password" required class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#093274] focus:border-transparent" placeholder="••••">
                </div>
                
                <div id="errorMessage" class="hidden bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                    <i class="fas fa-exclamation-circle mr-2"></i>
                    <span id="errorText"></span>
                </div>
                
                <button type="submit" class="w-full bg-[#fd6f22] text-white font-bold py-3 rounded-lg hover:opacity-90 transition">
                    <i class="fas fa-sign-in-alt mr-2"></i>로그인
                </button>
                
                <div class="text-center">
                    <a href="/" class="text-sm text-gray-600 hover:text-[#093274] transition">
                        <i class="fas fa-arrow-left mr-1"></i>메인으로 돌아가기
                    </a>
                </div>
            </form>
        </div>

        <script src="https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js"></script>
        <script>
            document.getElementById('loginForm').addEventListener('submit', async (e) => {
                e.preventDefault();
                
                const username = document.getElementById('username').value;
                const password = document.getElementById('password').value;
                const errorMessage = document.getElementById('errorMessage');
                const errorText = document.getElementById('errorText');
                
                try {
                    const response = await axios.post('/admin/api/login', {
                        username,
                        password
                    });
                    
                    if (response.data.success) {
                        window.location.href = '/admin';
                    }
                } catch (error) {
                    errorMessage.classList.remove('hidden');
                    errorText.textContent = error.response?.data?.error || '로그인에 실패했습니다.';
                }
            });
        </script>
    </body>
    </html>
  \`)
})

// 로그인 API
adminRoutes.post('/api/login', async (c) => {
  const { username, password } = await c.req.json()
  
  // 간단한 인증 (실제로는 데이터베이스나 환경변수 사용 권장)
  if (username === 'admin' && password === '8888') {
    // 쿠키 설정 (24시간 유효)
    setCookie(c, 'admin_session', 'authenticated', {
      maxAge: 86400,
      httpOnly: true,
      secure: false, // 개발 환경에서는 false
      sameSite: 'Lax'
    })
    
    return c.json({ success: true })
  }
  
  return c.json({ success: false, error: '아이디 또는 비밀번호가 올바르지 않습니다.' }, 401)
})

// 로그아웃 API
adminRoutes.get('/api/logout', (c) => {
  setCookie(c, 'admin_session', '', {
    maxAge: 0
  })
  return c.redirect('/admin/login')
})

// 인증 미들웨어
const authMiddleware = async (c: any, next: any) => {
  const session = getCookie(c, 'admin_session')
  
  if (session !== 'authenticated') {
    return c.redirect('/admin/login')
  }
  
  await next()
}

// 관리자 대시보드 메인 (인증 필요)
adminRoutes.get('/', authMiddleware, (c) => {
  return c.html(\`
    <!DOCTYPE html>
    <html lang="ko">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>AIELP 관리자 대시보드</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
        <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;700;900&display=swap');
          body { font-family: 'Noto Sans KR', sans-serif; }
        </style>
    </head>
    <body class="bg-gray-100">
        <!-- Header -->
        <div class="bg-[#093274] text-white py-6">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div class="flex items-center justify-between">
                    <div>
                        <h1 class="text-3xl font-black">
                            <i class="fas fa-chart-line mr-2"></i>AIELP 관리자 대시보드
                        </h1>
                        <p class="text-[#ace3fc] text-sm mt-1">AI Executive Leadership Program Management</p>
                    </div>
                    <div class="flex items-center gap-4">
                        <a href="/" class="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition">
                            <i class="fas fa-home mr-2"></i>메인으로
                        </a>
                        <a href="/admin/api/logout" class="px-4 py-2 bg-[#fd6f22] hover:opacity-90 rounded-lg transition">
                            <i class="fas fa-sign-out-alt mr-2"></i>로그아웃
                        </a>
                    </div>
                </div>
            </div>
        </div>

        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <!-- 통계 카드 -->
            <div id="statsCards" class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <!-- Loading... -->
                <div class="bg-white p-6 rounded-xl shadow-md animate-pulse">
                    <div class="h-8 bg-gray-200 rounded mb-2"></div>
                    <div class="h-4 bg-gray-200 rounded"></div>
                </div>
            </div>

            <!-- 차트 -->
            <div class="grid md:grid-cols-2 gap-6 mb-8">
                <div class="bg-white p-6 rounded-xl shadow-md">
                    <h2 class="text-xl font-bold text-gray-900 mb-4">지원 상태별 분포</h2>
                    <canvas id="statusChart"></canvas>
                </div>
                
                <div class="bg-white p-6 rounded-xl shadow-md">
                    <h2 class="text-xl font-bold text-gray-900 mb-4">리더 유형 분포</h2>
                    <canvas id="leaderTypeChart"></canvas>
                </div>
            </div>

            <!-- 필터 -->
            <div class="bg-white p-6 rounded-xl shadow-md mb-6">
                <div class="flex flex-wrap gap-4 items-end">
                    <div class="flex-1 min-w-[200px]">
                        <label class="block text-sm font-bold text-gray-700 mb-2">상태</label>
                        <select id="filterStatus" class="w-full px-4 py-2 border border-gray-300 rounded-lg">
                            <option value="">전체</option>
                            <option value="submitted">제출됨</option>
                            <option value="reviewed">검토됨</option>
                            <option value="approved">승인됨</option>
                            <option value="rejected">거절됨</option>
                            <option value="enrolled">등록 완료</option>
                        </select>
                    </div>
                    
                    <div class="flex-1 min-w-[200px]">
                        <label class="block text-sm font-bold text-gray-700 mb-2">리더 유형</label>
                        <select id="filterLeaderType" class="w-full px-4 py-2 border border-gray-300 rounded-lg">
                            <option value="">전체</option>
                            <option value="direct_execution">직접 실행형</option>
                            <option value="strategic_outsource">전략 수립 + 외주 관리형</option>
                            <option value="team_collaboration">팀 협업형</option>
                        </select>
                    </div>
                    
                    <button id="applyFilter" class="px-6 py-2 bg-[#093274] text-white font-bold rounded-lg hover:opacity-90 transition">
                        <i class="fas fa-filter mr-2"></i>필터 적용
                    </button>
                    
                    <button id="resetFilter" class="px-6 py-2 bg-gray-300 text-gray-700 font-bold rounded-lg hover:bg-gray-400 transition">
                        <i class="fas fa-redo mr-2"></i>초기화
                    </button>
                </div>
            </div>

            <!-- 지원자 목록 -->
            <div class="bg-white rounded-xl shadow-md">
                <div class="p-6 border-b border-gray-200">
                    <div class="flex items-center justify-between">
                        <h2 class="text-2xl font-bold text-gray-900">지원자 목록</h2>
                        <div class="text-sm text-gray-600">
                            총 <span id="totalCount" class="font-bold text-[#fd6f22]">0</span>명
                        </div>
                    </div>
                </div>
                
                <div class="overflow-x-auto">
                    <table class="w-full">
                        <thead class="bg-gray-50 border-b">
                            <tr>
                                <th class="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">ID</th>
                                <th class="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">이름</th>
                                <th class="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">회사</th>
                                <th class="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">직책</th>
                                <th class="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">리더 유형</th>
                                <th class="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">등록 유형</th>
                                <th class="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">상태</th>
                                <th class="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">지원일</th>
                                <th class="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">액션</th>
                            </tr>
                        </thead>
                        <tbody id="applicationsTable" class="divide-y divide-gray-200">
                            <!-- Loading... -->
                            <tr>
                                <td colspan="9" class="px-6 py-8 text-center text-gray-500">
                                    <i class="fas fa-spinner fa-spin text-2xl"></i>
                                    <p class="mt-2">데이터를 불러오는 중...</p>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- 상세 모달 -->
        <div id="detailModal" class="hidden fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div class="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                <div class="sticky top-0 bg-white border-b p-6 flex items-center justify-between">
                    <h3 class="text-2xl font-bold text-gray-900">지원자 상세 정보</h3>
                    <button onclick="closeModal()" class="text-gray-400 hover:text-gray-600">
                        <i class="fas fa-times text-2xl"></i>
                    </button>
                </div>
                <div id="modalContent" class="p-6">
                    <!-- Content will be inserted here -->
                </div>
            </div>
        </div>

        <script src="https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js"></script>
        <script>
            let statusChart, leaderTypeChart;
            
            // 통계 로드
            async function loadStats() {
                try {
                    const response = await axios.get('/api/stats');
                    const stats = response.data;
                    
                    // 통계 카드 렌더링
                    const statsCards = document.getElementById('statsCards');
                    statsCards.innerHTML = \\\`
                        <div class="bg-gradient-to-br from-[#093274] to-[#1a5cb8] text-white p-6 rounded-xl shadow-md">
                            <div class="flex items-center justify-between mb-2">
                                <div class="text-3xl font-black">\\\${stats.total}</div>
                                <i class="fas fa-users text-4xl opacity-50"></i>
                            </div>
                            <div class="text-sm font-medium opacity-90">총 지원자</div>
                        </div>
                        
                        <div class="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-6 rounded-xl shadow-md">
                            <div class="flex items-center justify-between mb-2">
                                <div class="text-3xl font-black">\\\${stats.by_status.find(s => s.status === 'submitted')?.count || 0}</div>
                                <i class="fas fa-file-alt text-4xl opacity-50"></i>
                            </div>
                            <div class="text-sm font-medium opacity-90">신규 지원</div>
                        </div>
                        
                        <div class="bg-gradient-to-br from-green-500 to-green-600 text-white p-6 rounded-xl shadow-md">
                            <div class="flex items-center justify-between mb-2">
                                <div class="text-3xl font-black">\\\${stats.by_status.find(s => s.status === 'approved')?.count || 0}</div>
                                <i class="fas fa-check-circle text-4xl opacity-50"></i>
                            </div>
                            <div class="text-sm font-medium opacity-90">승인됨</div>
                        </div>
                        
                        <div class="bg-gradient-to-br from-[#fd6f22] to-[#e55e1a] text-white p-6 rounded-xl shadow-md">
                            <div class="flex items-center justify-between mb-2">
                                <div class="text-3xl font-black">\\\${stats.by_status.find(s => s.status === 'enrolled')?.count || 0}</div>
                                <i class="fas fa-graduation-cap text-4xl opacity-50"></i>
                            </div>
                            <div class="text-sm font-medium opacity-90">등록 완료</div>
                        </div>
                    \\\`;
                    
                    // 차트 업데이트
                    updateCharts(stats);
                } catch (error) {
                    console.error('Error loading stats:', error);
                }
            }
            
            // 차트 업데이트
            function updateCharts(stats) {
                // 상태별 차트
                const statusCtx = document.getElementById('statusChart').getContext('2d');
                if (statusChart) statusChart.destroy();
                
                const statusLabels = {
                    'submitted': '제출됨',
                    'reviewed': '검토됨',
                    'approved': '승인됨',
                    'rejected': '거절됨',
                    'enrolled': '등록 완료'
                };
                
                statusChart = new Chart(statusCtx, {
                    type: 'doughnut',
                    data: {
                        labels: stats.by_status.map(s => statusLabels[s.status] || s.status),
                        datasets: [{
                            data: stats.by_status.map(s => s.count),
                            backgroundColor: [
                                '#3B82F6', // blue
                                '#F59E0B', // amber
                                '#10B981', // green
                                '#EF4444', // red
                                '#fd6f22'  // accent
                            ]
                        }]
                    },
                    options: {
                        responsive: true,
                        plugins: {
                            legend: {
                                position: 'bottom'
                            }
                        }
                    }
                });
                
                // 리더 유형 차트
                const leaderCtx = document.getElementById('leaderTypeChart').getContext('2d');
                if (leaderTypeChart) leaderTypeChart.destroy();
                
                const leaderLabels = {
                    'direct_execution': '직접 실행형',
                    'strategic_outsource': '전략 수립 + 외주',
                    'team_collaboration': '팀 협업형'
                };
                
                leaderTypeChart = new Chart(leaderCtx, {
                    type: 'bar',
                    data: {
                        labels: stats.by_leader_type.map(s => leaderLabels[s.leader_type] || s.leader_type),
                        datasets: [{
                            label: '지원자 수',
                            data: stats.by_leader_type.map(s => s.count),
                            backgroundColor: '#093274'
                        }]
                    },
                    options: {
                        responsive: true,
                        plugins: {
                            legend: {
                                display: false
                            }
                        },
                        scales: {
                            y: {
                                beginAtZero: true,
                                ticks: {
                                    stepSize: 1
                                }
                            }
                        }
                    }
                });
            }
            
            // 지원자 목록 로드
            async function loadApplications(filters = {}) {
                try {
                    const params = new URLSearchParams();
                    if (filters.status) params.append('status', filters.status);
                    if (filters.leader_type) params.append('leader_type', filters.leader_type);
                    
                    const response = await axios.get(\\\`/api/applications?\\\${params}\\\`);
                    const applications = response.data;
                    
                    const table = document.getElementById('applicationsTable');
                    const totalCount = document.getElementById('totalCount');
                    totalCount.textContent = applications.length;
                    
                    if (applications.length === 0) {
                        table.innerHTML = \\\`
                            <tr>
                                <td colspan="9" class="px-6 py-8 text-center text-gray-500">
                                    <i class="fas fa-inbox text-4xl mb-2"></i>
                                    <p>지원자가 없습니다</p>
                                </td>
                            </tr>
                        \\\`;
                        return;
                    }
                    
                    const statusLabels = {
                        'submitted': '<span class="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-bold rounded">제출됨</span>',
                        'reviewed': '<span class="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs font-bold rounded">검토됨</span>',
                        'approved': '<span class="px-2 py-1 bg-green-100 text-green-800 text-xs font-bold rounded">승인됨</span>',
                        'rejected': '<span class="px-2 py-1 bg-red-100 text-red-800 text-xs font-bold rounded">거절됨</span>',
                        'enrolled': '<span class="px-2 py-1 bg-[#ace3fc] text-[#093274] text-xs font-bold rounded">등록 완료</span>'
                    };
                    
                    const leaderTypeLabels = {
                        'direct_execution': '직접 실행형',
                        'strategic_outsource': '전략 수립 + 외주',
                        'team_collaboration': '팀 협업형'
                    };
                    
                    const registrationTypeLabels = {
                        'special_early': '특별 얼리버드',
                        'early_bird': '얼리버드',
                        'regular': '일반',
                        'corporate': '법인',
                        'alumni_referral': '동문 추천'
                    };
                    
                    table.innerHTML = applications.map(app => \\\`
                        <tr class="hover:bg-gray-50">
                            <td class="px-6 py-4 text-sm font-medium text-gray-900">#\\\${app.id}</td>
                            <td class="px-6 py-4 text-sm font-medium text-gray-900">\\\${app.name}</td>
                            <td class="px-6 py-4 text-sm text-gray-600">\\\${app.company}</td>
                            <td class="px-6 py-4 text-sm text-gray-600">\\\${app.position}</td>
                            <td class="px-6 py-4 text-sm text-gray-600">\\\${leaderTypeLabels[app.leader_type] || app.leader_type}</td>
                            <td class="px-6 py-4 text-sm text-gray-600">\\\${registrationTypeLabels[app.registration_type] || app.registration_type}</td>
                            <td class="px-6 py-4 text-sm">\\\${statusLabels[app.status] || app.status}</td>
                            <td class="px-6 py-4 text-sm text-gray-600">\\\${new Date(app.created_at).toLocaleDateString('ko-KR')}</td>
                            <td class="px-6 py-4 text-sm">
                                <button onclick="viewDetail(\\\${app.id})" class="text-[#093274] hover:text-[#fd6f22] font-medium">
                                    <i class="fas fa-eye mr-1"></i>상세
                                </button>
                            </td>
                        </tr>
                    \\\`).join('');
                } catch (error) {
                    console.error('Error loading applications:', error);
                }
            }
            
            // 상세 보기
            async function viewDetail(id) {
                try {
                    const response = await axios.get(\\\`/api/applications/\\\${id}\\\`);
                    const app = response.data;
                    
                    const modalContent = document.getElementById('modalContent');
                    modalContent.innerHTML = \\\`
                        <div class="space-y-6">
                            <div class="grid md:grid-cols-2 gap-6">
                                <div>
                                    <h4 class="text-sm font-bold text-gray-500 mb-2">기본 정보</h4>
                                    <dl class="space-y-2">
                                        <div><dt class="text-xs text-gray-500">이름</dt><dd class="font-medium">\\\${app.name}</dd></div>
                                        <div><dt class="text-xs text-gray-500">이메일</dt><dd class="font-medium">\\\${app.email}</dd></div>
                                        <div><dt class="text-xs text-gray-500">연락처</dt><dd class="font-medium">\\\${app.phone}</dd></div>
                                        <div><dt class="text-xs text-gray-500">회사</dt><dd class="font-medium">\\\${app.company}</dd></div>
                                        <div><dt class="text-xs text-gray-500">직책</dt><dd class="font-medium">\\\${app.position}</dd></div>
                                    </dl>
                                </div>
                                
                                <div>
                                    <h4 class="text-sm font-bold text-gray-500 mb-2">조직 정보</h4>
                                    <dl class="space-y-2">
                                        <div><dt class="text-xs text-gray-500">매출 규모</dt><dd class="font-medium">\\\${app.revenue_scale || '-'}</dd></div>
                                        <div><dt class="text-xs text-gray-500">직원 수</dt><dd class="font-medium">\\\${app.employee_count || '-'}</dd></div>
                                        <div><dt class="text-xs text-gray-500">업종</dt><dd class="font-medium">\\\${app.industry || '-'}</dd></div>
                                    </dl>
                                </div>
                            </div>
                            
                            <div>
                                <h4 class="text-sm font-bold text-gray-500 mb-2">AI 도입 현황</h4>
                                <dl class="space-y-2">
                                    <div><dt class="text-xs text-gray-500">도입 단계</dt><dd class="font-medium">\\\${app.ai_adoption_stage}</dd></div>
                                    <div><dt class="text-xs text-gray-500">사용 도구</dt><dd class="font-medium">\\\${app.ai_tools_used ? JSON.parse(app.ai_tools_used).join(', ') : '-'}</dd></div>
                                    <div><dt class="text-xs text-gray-500">기술 수준</dt><dd class="font-medium">\\\${app.technical_level || '-'}</dd></div>
                                </dl>
                            </div>
                            
                            <div>
                                <h4 class="text-sm font-bold text-gray-500 mb-2">참여 동기</h4>
                                <div class="bg-gray-50 p-4 rounded-lg space-y-3">
                                    <div>
                                        <dt class="text-xs text-gray-500 mb-1">참여 목적</dt>
                                        <dd class="text-sm">\\\${app.participation_purpose}</dd>
                                    </div>
                                    <div>
                                        <dt class="text-xs text-gray-500 mb-1">기대 결과</dt>
                                        <dd class="text-sm">\\\${app.expected_outcome}</dd>
                                    </div>
                                    \\\${app.specific_challenges ? \\\`
                                    <div>
                                        <dt class="text-xs text-gray-500 mb-1">현재 과제</dt>
                                        <dd class="text-sm">\\\${app.specific_challenges}</dd>
                                    </div>
                                    \\\` : ''}
                                </div>
                            </div>
                            
                            <div class="grid md:grid-cols-2 gap-6">
                                <div>
                                    <h4 class="text-sm font-bold text-gray-500 mb-2">등록 정보</h4>
                                    <dl class="space-y-2">
                                        <div><dt class="text-xs text-gray-500">등록 유형</dt><dd class="font-medium">\\\${app.registration_type}</dd></div>
                                        <div><dt class="text-xs text-gray-500">결제 금액</dt><dd class="font-medium text-[#fd6f22]">\\\${app.payment_amount.toLocaleString()}원</dd></div>
                                        <div><dt class="text-xs text-gray-500">결제 상태</dt><dd class="font-medium">\\\${app.payment_status}</dd></div>
                                    </dl>
                                </div>
                                
                                <div>
                                    <h4 class="text-sm font-bold text-gray-500 mb-2">메타 정보</h4>
                                    <dl class="space-y-2">
                                        <div><dt class="text-xs text-gray-500">상태</dt><dd class="font-medium">\\\${app.status}</dd></div>
                                        <div><dt class="text-xs text-gray-500">CRM 단계</dt><dd class="font-medium">\\\${app.crm_stage}</dd></div>
                                        <div><dt class="text-xs text-gray-500">지원일</dt><dd class="font-medium">\\\${new Date(app.created_at).toLocaleString('ko-KR')}</dd></div>
                                    </dl>
                                </div>
                            </div>
                        </div>
                    \\\`;
                    
                    document.getElementById('detailModal').classList.remove('hidden');
                } catch (error) {
                    console.error('Error loading detail:', error);
                }
            }
            
            function closeModal() {
                document.getElementById('detailModal').classList.add('hidden');
            }
            
            // 필터 적용
            document.getElementById('applyFilter').addEventListener('click', () => {
                const filters = {
                    status: document.getElementById('filterStatus').value,
                    leader_type: document.getElementById('filterLeaderType').value
                };
                loadApplications(filters);
            });
            
            document.getElementById('resetFilter').addEventListener('click', () => {
                document.getElementById('filterStatus').value = '';
                document.getElementById('filterLeaderType').value = '';
                loadApplications();
            });
            
            // 초기 로드
            loadStats();
            loadApplications();
            
            // 5분마다 자동 새로고침
            setInterval(() => {
                loadStats();
                loadApplications();
            }, 300000);
        </script>
    </body>
    </html>
  \`)
})

export default adminRoutes
