import { Hono } from 'hono'
import { getCookie } from 'hono/cookie'

type Bindings = {
  DB: D1Database;
}

const adminRoutes = new Hono<{ Bindings: Bindings }>()

// 인증 미들웨어 추가
adminRoutes.use('*', async (c, next) => {
  const cookieSession = getCookie(c, 'admin_session')
  const path = c.req.path
  
  console.log('Admin auth middleware:', { 
    path, 
    cookieSession, 
    hasCookie: !!cookieSession 
  })
  
  // 쿠키에서 세션 확인
  if (cookieSession === 'authenticated') {
    console.log('Admin: Authenticated via cookie, proceeding')
    await next()
    return
  }
  
  // 쿠키가 없으면 로그인 페이지로 리다이렉트
  console.log('Admin: Not authenticated, redirecting to login')
  return c.redirect('/admin/login')
})

// 관리자 대시보드 메인
adminRoutes.get('/', (c) => {
  return c.html(`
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
        <div class="bg-gradient-to-r from-gray-900 to-gray-800 text-white py-6">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div class="flex items-center justify-between">
                    <div>
                        <h1 class="text-3xl font-black">
                            <i class="fas fa-chart-line mr-2"></i>AIELP 관리자 대시보드
                        </h1>
                        <p class="text-gray-300 text-sm mt-1">AI Executive Leadership Program Management</p>
                    </div>
                    <div class="flex gap-3">
                        <a href="/" class="px-6 py-2 bg-white text-gray-900 font-bold rounded-lg hover:bg-gray-100 transition">
                            <i class="fas fa-home mr-2"></i>메인으로
                        </a>
                        <a href="/api/admin/logout" class="px-6 py-2 bg-red-500 text-white font-bold rounded-lg hover:bg-red-600 transition">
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
                    
                    <button id="applyFilter" class="px-6 py-2 bg-purple-600 text-white font-bold rounded-lg hover:bg-purple-700 transition">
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
                    <div class="flex items-center justify-between flex-wrap gap-4">
                        <div>
                            <h2 class="text-2xl font-bold text-gray-900">지원자 목록</h2>
                            <div class="text-sm text-gray-600 mt-1">
                                총 <span id="totalCount" class="font-bold text-purple-600">0</span>명
                            </div>
                        </div>
                        <div class="flex gap-3">
                            <button id="exportCSV" class="px-4 py-2 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 transition flex items-center gap-2">
                                <i class="fas fa-file-excel"></i>
                                CSV 내보내기
                            </button>
                            <button id="deleteAllBtn" class="px-4 py-2 bg-red-600 text-white font-bold rounded-lg hover:bg-red-700 transition flex items-center gap-2">
                                <i class="fas fa-trash-alt"></i>
                                전체 삭제
                            </button>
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
            // Axios 기본 설정 - 쿠키 자동 전송
            axios.defaults.withCredentials = true;
            
            let statusChart, leaderTypeChart;
            
            // 통계 로드
            async function loadStats() {
                try {
                    console.log('Loading stats...');
                    const response = await axios.get('/api/stats');
                    console.log('Stats response:', response.data);
                    const stats = response.data;
                    
                    // 통계 카드 렌더링
                    const statsCards = document.getElementById('statsCards');
                    statsCards.innerHTML = \`
                        <div class="bg-gradient-to-br from-purple-500 to-purple-600 text-white p-6 rounded-xl shadow-md">
                            <div class="flex items-center justify-between mb-2">
                                <div class="text-3xl font-black">\${stats.total}</div>
                                <i class="fas fa-users text-4xl opacity-50"></i>
                            </div>
                            <div class="text-sm font-medium opacity-90">총 지원자</div>
                        </div>
                        
                        <div class="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-6 rounded-xl shadow-md">
                            <div class="flex items-center justify-between mb-2">
                                <div class="text-3xl font-black">\${stats.by_status.find(s => s.status === 'submitted')?.count || 0}</div>
                                <i class="fas fa-file-alt text-4xl opacity-50"></i>
                            </div>
                            <div class="text-sm font-medium opacity-90">신규 지원</div>
                        </div>
                        
                        <div class="bg-gradient-to-br from-green-500 to-green-600 text-white p-6 rounded-xl shadow-md">
                            <div class="flex items-center justify-between mb-2">
                                <div class="text-3xl font-black">\${stats.by_status.find(s => s.status === 'approved')?.count || 0}</div>
                                <i class="fas fa-check-circle text-4xl opacity-50"></i>
                            </div>
                            <div class="text-sm font-medium opacity-90">승인됨</div>
                        </div>
                        
                        <div class="bg-gradient-to-br from-yellow-500 to-yellow-600 text-white p-6 rounded-xl shadow-md">
                            <div class="flex items-center justify-between mb-2">
                                <div class="text-3xl font-black">\${stats.by_status.find(s => s.status === 'enrolled')?.count || 0}</div>
                                <i class="fas fa-graduation-cap text-4xl opacity-50"></i>
                            </div>
                            <div class="text-sm font-medium opacity-90">등록 완료</div>
                        </div>
                    \`;
                    
                    // 차트 업데이트
                    updateCharts(stats);
                } catch (error) {
                    console.error('Error loading stats:', error);
                    console.error('Error details:', error.response);
                    const statsCards = document.getElementById('statsCards');
                    statsCards.innerHTML = \`
                        <div class="col-span-4 bg-red-100 p-6 rounded-xl shadow-md text-center">
                            <i class="fas fa-exclamation-triangle text-red-600 text-3xl mb-2"></i>
                            <p class="text-red-800 font-bold">통계 로드 실패</p>
                            <p class="text-red-600 text-sm mt-2">\${error.message}</p>
                            <button onclick="loadStats()" class="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">
                                다시 시도
                            </button>
                        </div>
                    \`;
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
                                '#8B5CF6'  // purple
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
                            backgroundColor: '#8B5CF6'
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
                    console.log('Loading applications with filters:', filters);
                    const params = new URLSearchParams();
                    if (filters.status) params.append('status', filters.status);
                    if (filters.leader_type) params.append('leader_type', filters.leader_type);
                    
                    const response = await axios.get(\`/api/applications?\${params}\`);
                    console.log('Applications response:', response.data);
                    const applications = response.data;
                    
                    const table = document.getElementById('applicationsTable');
                    const totalCount = document.getElementById('totalCount');
                    totalCount.textContent = applications.length;
                    
                    if (applications.length === 0) {
                        table.innerHTML = \`
                            <tr>
                                <td colspan="9" class="px-6 py-8 text-center text-gray-500">
                                    <i class="fas fa-inbox text-4xl mb-2"></i>
                                    <p>지원자가 없습니다</p>
                                </td>
                            </tr>
                        \`;
                        return;
                    }
                    
                    const statusLabels = {
                        'submitted': '<span class="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-bold rounded">제출됨</span>',
                        'reviewed': '<span class="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs font-bold rounded">검토됨</span>',
                        'approved': '<span class="px-2 py-1 bg-green-100 text-green-800 text-xs font-bold rounded">승인됨</span>',
                        'rejected': '<span class="px-2 py-1 bg-red-100 text-red-800 text-xs font-bold rounded">거절됨</span>',
                        'enrolled': '<span class="px-2 py-1 bg-purple-100 text-purple-800 text-xs font-bold rounded">등록 완료</span>'
                    };
                    
                    const leaderTypeLabels = {
                        'direct_execution': '직접 실행형',
                        'strategic_outsource': '전략 수립 + 외주',
                        'team_collaboration': '팀 협업형'
                    };
                    
                    const registrationTypeLabels = {
                        'early_bird': '얼리버드',
                        'regular': '일반',
                        'corporate': '법인',
                        'alumni_referral': '동문 추천'
                    };
                    
                    table.innerHTML = applications.map(app => \`
                        <tr class="hover:bg-gray-50">
                            <td class="px-6 py-4 text-sm font-medium text-gray-900">#\${app.id}</td>
                            <td class="px-6 py-4 text-sm font-medium text-gray-900">\${app.name}</td>
                            <td class="px-6 py-4 text-sm text-gray-600">\${app.company}</td>
                            <td class="px-6 py-4 text-sm text-gray-600">\${app.position}</td>
                            <td class="px-6 py-4 text-sm text-gray-600">\${leaderTypeLabels[app.leader_type] || app.leader_type}</td>
                            <td class="px-6 py-4 text-sm text-gray-600">\${registrationTypeLabels[app.registration_type] || app.registration_type}</td>
                            <td class="px-6 py-4 text-sm">\${statusLabels[app.status] || app.status}</td>
                            <td class="px-6 py-4 text-sm text-gray-600">\${new Date(app.created_at).toLocaleDateString('ko-KR')}</td>
                            <td class="px-6 py-4 text-sm">
                                <div class="flex gap-2">
                                    <button onclick="viewDetail(\${app.id})" class="text-purple-600 hover:text-purple-800 font-medium">
                                        <i class="fas fa-eye mr-1"></i>상세
                                    </button>
                                    <button onclick="deleteApplicant(\${app.id}, '\${app.name}')" class="text-red-600 hover:text-red-800 font-medium">
                                        <i class="fas fa-trash mr-1"></i>삭제
                                    </button>
                                </div>
                            </td>
                        </tr>
                    \`).join('');
                } catch (error) {
                    console.error('Error loading applications:', error);
                    console.error('Error details:', error.response);
                    const table = document.getElementById('applicationsTable');
                    table.innerHTML = \`
                        <tr>
                            <td colspan="9" class="px-6 py-8 text-center">
                                <i class="fas fa-exclamation-triangle text-red-600 text-3xl mb-2"></i>
                                <p class="text-red-800 font-bold">지원자 목록 로드 실패</p>
                                <p class="text-red-600 text-sm mt-2">\${error.message}</p>
                                <button onclick="loadApplications()" class="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">
                                    다시 시도
                                </button>
                            </td>
                        </tr>
                    \`;
                }
            }
            
            // 상세 보기
            async function viewDetail(id) {
                try {
                    const response = await axios.get(\`/api/applications/\${id}\`);
                    const app = response.data;
                    
                    const modalContent = document.getElementById('modalContent');
                    modalContent.innerHTML = \`
                        <div class="space-y-6">
                            <div class="grid md:grid-cols-2 gap-6">
                                <div>
                                    <h4 class="text-sm font-bold text-gray-500 mb-2">기본 정보</h4>
                                    <dl class="space-y-2">
                                        <div><dt class="text-xs text-gray-500">이름</dt><dd class="font-medium">\${app.name}</dd></div>
                                        <div><dt class="text-xs text-gray-500">이메일</dt><dd class="font-medium">\${app.email}</dd></div>
                                        <div><dt class="text-xs text-gray-500">연락처</dt><dd class="font-medium">\${app.phone}</dd></div>
                                        <div><dt class="text-xs text-gray-500">회사</dt><dd class="font-medium">\${app.company}</dd></div>
                                        <div><dt class="text-xs text-gray-500">직책</dt><dd class="font-medium">\${app.position}</dd></div>
                                    </dl>
                                </div>
                                
                                <div>
                                    <h4 class="text-sm font-bold text-gray-500 mb-2">조직 정보</h4>
                                    <dl class="space-y-2">
                                        <div><dt class="text-xs text-gray-500">매출 규모</dt><dd class="font-medium">\${app.revenue_scale || '-'}</dd></div>
                                        <div><dt class="text-xs text-gray-500">직원 수</dt><dd class="font-medium">\${app.employee_count || '-'}</dd></div>
                                        <div><dt class="text-xs text-gray-500">업종</dt><dd class="font-medium">\${app.industry || '-'}</dd></div>
                                    </dl>
                                </div>
                            </div>
                            
                            <div>
                                <h4 class="text-sm font-bold text-gray-500 mb-2">AI 도입 현황</h4>
                                <dl class="space-y-2">
                                    <div><dt class="text-xs text-gray-500">도입 단계</dt><dd class="font-medium">\${app.ai_adoption_stage}</dd></div>
                                    <div><dt class="text-xs text-gray-500">사용 도구</dt><dd class="font-medium">\${app.ai_tools_used ? JSON.parse(app.ai_tools_used).join(', ') : '-'}</dd></div>
                                    <div><dt class="text-xs text-gray-500">기술 수준</dt><dd class="font-medium">\${app.technical_level || '-'}</dd></div>
                                </dl>
                            </div>
                            
                            <div>
                                <h4 class="text-sm font-bold text-gray-500 mb-2">참여 동기</h4>
                                <div class="bg-gray-50 p-4 rounded-lg space-y-3">
                                    <div>
                                        <dt class="text-xs text-gray-500 mb-1">참여 목적</dt>
                                        <dd class="text-sm">\${app.participation_purpose}</dd>
                                    </div>
                                    <div>
                                        <dt class="text-xs text-gray-500 mb-1">기대 결과</dt>
                                        <dd class="text-sm">\${app.expected_outcome}</dd>
                                    </div>
                                    \${app.specific_challenges ? \`
                                    <div>
                                        <dt class="text-xs text-gray-500 mb-1">현재 과제</dt>
                                        <dd class="text-sm">\${app.specific_challenges}</dd>
                                    </div>
                                    \` : ''}
                                </div>
                            </div>
                            
                            <div class="grid md:grid-cols-2 gap-6">
                                <div>
                                    <h4 class="text-sm font-bold text-gray-500 mb-2">등록 정보</h4>
                                    <dl class="space-y-2">
                                        <div><dt class="text-xs text-gray-500">등록 유형</dt><dd class="font-medium">\${app.registration_type}</dd></div>
                                        <div><dt class="text-xs text-gray-500">결제 금액</dt><dd class="font-medium">\${app.payment_amount.toLocaleString()}원</dd></div>
                                        <div><dt class="text-xs text-gray-500">결제 상태</dt><dd class="font-medium">\${app.payment_status}</dd></div>
                                    </dl>
                                </div>
                                
                                <div>
                                    <h4 class="text-sm font-bold text-gray-500 mb-2">메타 정보</h4>
                                    <dl class="space-y-2">
                                        <div><dt class="text-xs text-gray-500">상태</dt><dd class="font-medium">\${app.status}</dd></div>
                                        <div><dt class="text-xs text-gray-500">CRM 단계</dt><dd class="font-medium">\${app.crm_stage}</dd></div>
                                        <div><dt class="text-xs text-gray-500">지원일</dt><dd class="font-medium">\${new Date(app.created_at).toLocaleString('ko-KR')}</dd></div>
                                    </dl>
                                </div>
                            </div>
                        </div>
                    \`;
                    
                    document.getElementById('detailModal').classList.remove('hidden');
                } catch (error) {
                    console.error('Error loading detail:', error);
                }
            }
            
            function closeModal() {
                document.getElementById('detailModal').classList.add('hidden');
            }
            
            // 개별 지원자 삭제
            async function deleteApplicant(id, name) {
                if (!confirm('정말로 "' + name + '" 지원자를 삭제하시겠습니까?\\n이 작업은 되돌릴 수 없습니다.')) {
                    return;
                }
                
                try {
                    const response = await axios.delete('/api/applications/' + id);
                    
                    if (response.data.success) {
                        alert('지원자가 삭제되었습니다.');
                        loadStats();
                        loadApplications();
                    } else {
                        alert('삭제에 실패했습니다: ' + response.data.message);
                    }
                } catch (error) {
                    console.error('Error deleting applicant:', error);
                    alert('삭제 중 오류가 발생했습니다.');
                }
            }
            
            // 전체 지원자 삭제
            document.getElementById('deleteAllBtn').addEventListener('click', async () => {
                const confirmed = confirm('경고: 모든 지원자 데이터를 삭제하시겠습니까?\\n\\n이 작업은 되돌릴 수 없으며, 모든 지원자 정보가 영구적으로 삭제됩니다.\\n\\n계속하려면 "확인"을 클릭하세요.');
                
                if (!confirmed) return;
                
                const doubleConfirm = confirm('정말로 진행하시겠습니까?\\n마지막 확인입니다.');
                
                if (!doubleConfirm) return;
                
                try {
                    const response = await axios.delete('/api/applications');
                    
                    if (response.data.success) {
                        alert('모든 지원자가 삭제되었습니다.');
                        loadStats();
                        loadApplications();
                    } else {
                        alert('삭제에 실패했습니다: ' + response.data.message);
                    }
                } catch (error) {
                    console.error('Error deleting all applicants:', error);
                    alert('삭제 중 오류가 발생했습니다.');
                }
            });
            
            // CSV 내보내기
            document.getElementById('exportCSV').addEventListener('click', () => {
                window.location.href = '/api/applications/export/csv';
            });
            
            // 전역 함수로 노출
            window.deleteApplicant = deleteApplicant;
            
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
  `)
})

export default adminRoutes
