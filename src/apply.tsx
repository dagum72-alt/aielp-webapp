import { Hono } from 'hono'

type Bindings = {
  DB: D1Database;
}

const applyRoutes = new Hono<{ Bindings: Bindings }>()

// 지원서 페이지
applyRoutes.get('/', (c) => {
  const registrationType = c.req.query('type') || 'regular'
  
  // 등록 유형별 가격 설정
  const prices: Record<string, number> = {
    early_bird: 2200000,
    regular: 2800000,
    corporate: 2520000,
    alumni_referral: 2520000
  }
  
  const priceLabels: Record<string, string> = {
    early_bird: '얼리 전략 리더 등록 (220만원)',
    regular: '일반 등록 (280만원)',
    corporate: '법인 2인 이상 등록 (252만원/인)',
    alumni_referral: '동문 추천 등록 (252만원)'
  }
  
  return c.html(`
    <!DOCTYPE html>
    <html lang="ko">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>AIELP 지원서 작성 - AI Executive Leadership Program</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;700;900&display=swap');
          body { font-family: 'Noto Sans KR', sans-serif; }
          .gradient-bg { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
        </style>
    </head>
    <body class="bg-gray-50">
        <!-- Header -->
        <div class="gradient-bg py-12">
            <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <div class="text-center text-white">
                    <h1 class="text-4xl font-black mb-4">
                        <i class="fas fa-edit mr-2"></i>AIELP 전략 리더 지원서
                    </h1>
                    <p class="text-xl">
                        AI Executive Leadership Program 지원을 환영합니다
                    </p>
                    <div class="mt-4 text-sm text-purple-200">
                        <i class="fas fa-clock mr-2"></i>작성 예상 시간: 약 10분
                    </div>
                </div>
            </div>
        </div>

        <!-- Form -->
        <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div class="bg-white rounded-2xl shadow-xl p-8 md:p-12">
                <form id="applicationForm" class="space-y-10">
                    
                    <!-- 섹션 1: 기본 정보 -->
                    <div>
                        <div class="flex items-center gap-3 mb-6">
                            <div class="w-10 h-10 bg-purple-600 text-white rounded-full flex items-center justify-center font-bold">1</div>
                            <h2 class="text-2xl font-bold text-gray-900">기본 정보</h2>
                        </div>
                        
                        <div class="space-y-6">
                            <div>
                                <label class="block text-sm font-bold text-gray-700 mb-2">성명 <span class="text-red-500">*</span></label>
                                <input type="text" name="name" required class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent" placeholder="홍길동">
                            </div>
                            
                            <div>
                                <label class="block text-sm font-bold text-gray-700 mb-2">이메일 <span class="text-red-500">*</span></label>
                                <input type="email" name="email" required class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent" placeholder="email@company.com">
                            </div>
                            
                            <div>
                                <label class="block text-sm font-bold text-gray-700 mb-2">연락처 <span class="text-red-500">*</span></label>
                                <input type="tel" name="phone" required class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent" placeholder="010-0000-0000">
                            </div>
                            
                            <div>
                                <label class="block text-sm font-bold text-gray-700 mb-2">회사명 <span class="text-red-500">*</span></label>
                                <input type="text" name="company" required class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent" placeholder="주식회사 ○○○">
                            </div>
                            
                            <div>
                                <label class="block text-sm font-bold text-gray-700 mb-2">직함/직책 <span class="text-red-500">*</span></label>
                                <input type="text" name="position" required class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent" placeholder="CEO, CTO, 전무이사 등">
                            </div>
                        </div>
                    </div>

                    <!-- 섹션 2: 조직 정보 -->
                    <div>
                        <div class="flex items-center gap-3 mb-6">
                            <div class="w-10 h-10 bg-purple-600 text-white rounded-full flex items-center justify-center font-bold">2</div>
                            <h2 class="text-2xl font-bold text-gray-900">조직 정보</h2>
                        </div>
                        
                        <div class="space-y-6">
                            <div>
                                <label class="block text-sm font-bold text-gray-700 mb-2">매출 규모</label>
                                <select name="revenue_scale" class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent">
                                    <option value="">선택하세요</option>
                                    <option value="1억 미만">1억 미만</option>
                                    <option value="1-10억">1-10억</option>
                                    <option value="10-50억">10-50억</option>
                                    <option value="50-100억">50-100억</option>
                                    <option value="100억 이상">100억 이상</option>
                                </select>
                            </div>
                            
                            <div>
                                <label class="block text-sm font-bold text-gray-700 mb-2">직원 수</label>
                                <select name="employee_count" class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent">
                                    <option value="">선택하세요</option>
                                    <option value="10명 미만">10명 미만</option>
                                    <option value="10-50명">10-50명</option>
                                    <option value="50-100명">50-100명</option>
                                    <option value="100-500명">100-500명</option>
                                    <option value="500명 이상">500명 이상</option>
                                </select>
                            </div>
                            
                            <div>
                                <label class="block text-sm font-bold text-gray-700 mb-2">업종</label>
                                <input type="text" name="industry" class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent" placeholder="예: IT/소프트웨어, 제조업, 컨설팅 등">
                            </div>
                        </div>
                    </div>

                    <!-- 섹션 3: AI 도입 현황 -->
                    <div>
                        <div class="flex items-center gap-3 mb-6">
                            <div class="w-10 h-10 bg-indigo-600 text-white rounded-full flex items-center justify-center font-bold">3</div>
                            <h2 class="text-2xl font-bold text-gray-900">AI 도입 현황</h2>
                        </div>
                        
                        <div class="space-y-6">
                            <div>
                                <label class="block text-sm font-bold text-gray-700 mb-3">우리 조직의 AI 도입 단계는? <span class="text-red-500">*</span></label>
                                <div class="space-y-3">
                                    <label class="flex items-start gap-3 p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-purple-500 hover:bg-purple-50 transition">
                                        <input type="radio" name="ai_adoption_stage" value="not_started" required class="mt-1">
                                        <div>
                                            <div class="font-bold text-gray-900">아직 시작 전</div>
                                            <div class="text-sm text-gray-600">AI 도입을 검토 중이거나 준비 단계</div>
                                        </div>
                                    </label>
                                    <label class="flex items-start gap-3 p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-purple-500 hover:bg-purple-50 transition">
                                        <input type="radio" name="ai_adoption_stage" value="partial_use" required class="mt-1">
                                        <div>
                                            <div class="font-bold text-gray-900">일부 사용 중</div>
                                            <div class="text-sm text-gray-600">ChatGPT 등 일부 도구를 개별적으로 활용</div>
                                        </div>
                                    </label>
                                    <label class="flex items-start gap-3 p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-purple-500 hover:bg-purple-50 transition">
                                        <input type="radio" name="ai_adoption_stage" value="experiment" required class="mt-1">
                                        <div>
                                            <div class="font-bold text-gray-900">실험 단계</div>
                                            <div class="text-sm text-gray-600">다양한 AI 도구를 테스트하고 효과 검증 중</div>
                                        </div>
                                    </label>
                                    <label class="flex items-start gap-3 p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-purple-500 hover:bg-purple-50 transition">
                                        <input type="radio" name="ai_adoption_stage" value="internal_team" required class="mt-1">
                                        <div>
                                            <div class="font-bold text-gray-900">내부 개발팀 보유</div>
                                            <div class="text-sm text-gray-600">AI 개발 전담 팀이 있고 자체 개발 진행 중</div>
                                        </div>
                                    </label>
                                </div>
                            </div>
                            
                            <div>
                                <label class="block text-sm font-bold text-gray-700 mb-2">현재 활용 중인 AI 도구 (복수 선택 가능)</label>
                                <div class="space-y-2">
                                    <label class="flex items-center gap-2">
                                        <input type="checkbox" name="ai_tools" value="ChatGPT" class="rounded">
                                        <span>ChatGPT</span>
                                    </label>
                                    <label class="flex items-center gap-2">
                                        <input type="checkbox" name="ai_tools" value="Claude" class="rounded">
                                        <span>Claude</span>
                                    </label>
                                    <label class="flex items-center gap-2">
                                        <input type="checkbox" name="ai_tools" value="Notion AI" class="rounded">
                                        <span>Notion AI</span>
                                    </label>
                                    <label class="flex items-center gap-2">
                                        <input type="checkbox" name="ai_tools" value="Midjourney" class="rounded">
                                        <span>Midjourney / Stable Diffusion</span>
                                    </label>
                                    <label class="flex items-center gap-2">
                                        <input type="checkbox" name="ai_tools" value="기타" class="rounded">
                                        <span>기타</span>
                                    </label>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- 섹션 4: 리더 유형 진단 -->
                    <div>
                        <div class="flex items-center gap-3 mb-6">
                            <div class="w-10 h-10 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">4</div>
                            <h2 class="text-2xl font-bold text-gray-900">리더 유형 진단</h2>
                        </div>
                        
                        <div class="space-y-6">
                            <div>
                                <label class="block text-sm font-bold text-gray-700 mb-3">본인의 리더 유형은? <span class="text-red-500">*</span></label>
                                <div class="space-y-3">
                                    <label class="flex items-start gap-3 p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition">
                                        <input type="radio" name="leader_type" value="direct_execution" required class="mt-1">
                                        <div>
                                            <div class="font-bold text-gray-900">직접 실행형 리더</div>
                                            <div class="text-sm text-gray-600">AI 도구를 직접 사용하고, 프롬프트 설계까지 직접 수행</div>
                                        </div>
                                    </label>
                                    <label class="flex items-start gap-3 p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition">
                                        <input type="radio" name="leader_type" value="strategic_outsource" required class="mt-1">
                                        <div>
                                            <div class="font-bold text-gray-900">전략 수립 + 외주 관리형</div>
                                            <div class="text-sm text-gray-600">전략을 수립하고 외주/대행사를 통해 실행 관리</div>
                                        </div>
                                    </label>
                                    <label class="flex items-start gap-3 p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition">
                                        <input type="radio" name="leader_type" value="team_collaboration" required class="mt-1">
                                        <div>
                                            <div class="font-bold text-gray-900">팀 협업형 리더</div>
                                            <div class="text-sm text-gray-600">내부 개발자, 전문가 팀과 협업하며 의사결정 주도</div>
                                        </div>
                                    </label>
                                </div>
                            </div>
                            
                            <div>
                                <label class="block text-sm font-bold text-gray-700 mb-3">주요 역할은? <span class="text-red-500">*</span></label>
                                <select name="role_focus" required class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                                    <option value="">선택하세요</option>
                                    <option value="strategy">전략 수립</option>
                                    <option value="execution">실행 총괄</option>
                                    <option value="development">개발 협의</option>
                                    <option value="outsource">외주 관리</option>
                                </select>
                            </div>
                            
                            <div>
                                <label class="block text-sm font-bold text-gray-700 mb-2">기술 수준</label>
                                <select name="technical_level" class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                                    <option value="">선택하세요</option>
                                    <option value="beginner">초급 (AI 도구 사용 경험 적음)</option>
                                    <option value="intermediate">중급 (AI 도구를 업무에 활용 중)</option>
                                    <option value="advanced">고급 (API 활용, 코딩 가능)</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <!-- 섹션 5: 참여 동기 -->
                    <div>
                        <div class="flex items-center gap-3 mb-6">
                            <div class="w-10 h-10 bg-green-600 text-white rounded-full flex items-center justify-center font-bold">5</div>
                            <h2 class="text-2xl font-bold text-gray-900">참여 동기 및 목표</h2>
                        </div>
                        
                        <div class="space-y-6">
                            <div>
                                <label class="block text-sm font-bold text-gray-700 mb-2">AIELP 참여 목적 <span class="text-red-500">*</span></label>
                                <textarea name="participation_purpose" required rows="4" class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent" placeholder="예: AI를 활용한 사업 전략 수립 및 실행 역량 강화"></textarea>
                            </div>
                            
                            <div>
                                <label class="block text-sm font-bold text-gray-700 mb-2">기대하는 결과물 <span class="text-red-500">*</span></label>
                                <textarea name="expected_outcome" required rows="4" class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent" placeholder="예: 우리 회사 AI 도입 로드맵 완성, AI 기반 신사업 모델 발굴 등"></textarea>
                            </div>
                            
                            <div>
                                <label class="block text-sm font-bold text-gray-700 mb-2">현재 직면한 과제 또는 어려움</label>
                                <textarea name="specific_challenges" rows="4" class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent" placeholder="예: AI 도입 방향성 부재, 외주 업체 선정 기준 불명확, 내부 개발자와 소통 어려움 등"></textarea>
                            </div>
                            
                            <div>
                                <label class="block text-sm font-bold text-gray-700 mb-2">학습 목표 (복수 선택 가능)</label>
                                <div class="space-y-2">
                                    <label class="flex items-center gap-2">
                                        <input type="checkbox" name="learning_goals" value="AI 전략 설계" class="rounded">
                                        <span>AI 전략 설계</span>
                                    </label>
                                    <label class="flex items-center gap-2">
                                        <input type="checkbox" name="learning_goals" value="개발자 협업" class="rounded">
                                        <span>개발자 협업</span>
                                    </label>
                                    <label class="flex items-center gap-2">
                                        <input type="checkbox" name="learning_goals" value="비즈니스 모델 발굴" class="rounded">
                                        <span>비즈니스 모델 발굴</span>
                                    </label>
                                    <label class="flex items-center gap-2">
                                        <input type="checkbox" name="learning_goals" value="조직 전환" class="rounded">
                                        <span>조직 AI 전환</span>
                                    </label>
                                    <label class="flex items-center gap-2">
                                        <input type="checkbox" name="learning_goals" value="실무 적용" class="rounded">
                                        <span>즉시 실무 적용</span>
                                    </label>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- 섹션 6: 등록 정보 -->
                    <div>
                        <div class="flex items-center gap-3 mb-6">
                            <div class="w-10 h-10 bg-yellow-600 text-white rounded-full flex items-center justify-center font-bold">6</div>
                            <h2 class="text-2xl font-bold text-gray-900">등록 정보</h2>
                        </div>
                        
                        <div class="space-y-6">
                            <div>
                                <label class="block text-sm font-bold text-gray-700 mb-2">등록 유형 <span class="text-red-500">*</span></label>
                                <select name="registration_type" id="registrationType" required class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent">
                                    <option value="early_bird" ${registrationType === 'early_bird' ? 'selected' : ''}>얼리 전략 리더 등록 (220만원)</option>
                                    <option value="regular" ${registrationType === 'regular' ? 'selected' : ''}>일반 등록 (280만원)</option>
                                    <option value="corporate" ${registrationType === 'corporate' ? 'selected' : ''}>법인 2인 이상 등록 (252만원/인)</option>
                                    <option value="alumni_referral" ${registrationType === 'alumni_referral' ? 'selected' : ''}>동문 추천 등록 (252만원)</option>
                                </select>
                                <input type="hidden" name="payment_amount" id="paymentAmount" value="${prices[registrationType]}">
                            </div>
                            
                            <div id="referrerFields" class="hidden space-y-4">
                                <div>
                                    <label class="block text-sm font-bold text-gray-700 mb-2">동문 추천인 이름</label>
                                    <input type="text" name="referrer_name" class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent">
                                </div>
                                <div>
                                    <label class="block text-sm font-bold text-gray-700 mb-2">동문 추천인 이메일</label>
                                    <input type="email" name="referrer_email" class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent">
                                </div>
                            </div>
                            
                            <div class="space-y-4">
                                <div>
                                    <label class="block text-sm font-bold text-gray-700 mb-2">
                                        추천인 이름 <span class="text-gray-400 text-xs">(선택사항)</span>
                                    </label>
                                    <input type="text" name="general_referrer_name" placeholder="AIELP를 추천해 주신 분이 있다면 입력해주세요" class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent">
                                    <p class="text-xs text-gray-500 mt-1">지인, 동료, 업체 관계자 등 추천인이 있다면 입력해주세요</p>
                                </div>
                            </div>
                            
                            <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
                                <div class="flex items-start gap-3">
                                    <i class="fas fa-info-circle text-yellow-600 text-xl mt-1"></i>
                                    <div>
                                        <h3 class="font-bold text-gray-900 mb-2">결제 안내</h3>
                                        <p class="text-sm text-gray-700 mb-2">지원서 제출 후, 담당자가 결제 안내를 드립니다.</p>
                                        <ul class="text-sm text-gray-600 space-y-1">
                                            <li>• 카드 결제, 계좌 이체, 세금계산서 발행 가능</li>
                                            <li>• 법인 등록 시 별도 안내 제공</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- 제출 -->
                    <div class="pt-6 border-t">
                        <div class="flex items-start gap-3 mb-6">
                            <input type="checkbox" id="agreeTerms" required class="mt-1 rounded">
                            <label for="agreeTerms" class="text-sm text-gray-600">
                                제출하신 정보는 AIELP 수강 관리 및 안내 목적으로만 사용됩니다. 
                                개인정보 수집 및 이용에 동의합니다. <span class="text-red-500">*</span>
                            </label>
                        </div>
                        
                        <button type="submit" class="w-full py-5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-black text-xl rounded-lg hover:from-purple-700 hover:to-indigo-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-[1.02]">
                            <i class="fas fa-paper-plane mr-2"></i>전략 리더 지원서 제출하기
                        </button>
                        
                        <div class="mt-4 text-center">
                            <a href="/" class="text-purple-600 hover:text-purple-800 text-sm">
                                <i class="fas fa-arrow-left mr-1"></i>메인 페이지로 돌아가기
                            </a>
                        </div>
                    </div>
                </form>
            </div>
        </div>

        <script src="https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js"></script>
        <script>
            // 등록 유형에 따른 추천인 필드 표시
            const registrationTypeSelect = document.getElementById('registrationType');
            const referrerFields = document.getElementById('referrerFields');
            const paymentAmountInput = document.getElementById('paymentAmount');
            
            const prices = {
                early_bird: 2200000,
                regular: 2800000,
                corporate: 2520000,
                alumni_referral: 2520000
            };
            
            registrationTypeSelect.addEventListener('change', (e) => {
                const value = e.target.value;
                paymentAmountInput.value = prices[value];
                
                if (value === 'alumni_referral') {
                    referrerFields.classList.remove('hidden');
                } else {
                    referrerFields.classList.add('hidden');
                }
            });
            
            // 초기 상태 설정
            if (registrationTypeSelect.value === 'alumni_referral') {
                referrerFields.classList.remove('hidden');
            }
            
            // 폼 제출
            document.getElementById('applicationForm').addEventListener('submit', async (e) => {
                e.preventDefault();
                
                const formData = new FormData(e.target);
                const data = {};
                
                // 기본 필드
                for (let [key, value] of formData.entries()) {
                    if (key !== 'ai_tools' && key !== 'learning_goals') {
                        data[key] = value;
                    }
                }
                
                // 체크박스 배열 처리
                data.ai_tools_used = Array.from(document.querySelectorAll('input[name="ai_tools"]:checked')).map(el => el.value);
                data.learning_goals = Array.from(document.querySelectorAll('input[name="learning_goals"]:checked')).map(el => el.value);
                data.ai_use_cases = []; // 추후 확장 가능
                
                // payment_amount를 숫자로 변환
                data.payment_amount = parseInt(data.payment_amount);
                
                try {
                    const response = await axios.post('/api/apply', data);
                    
                    if (response.data.success) {
                        alert('지원서가 성공적으로 제출되었습니다!\\n\\n담당자가 영업일 기준 1-2일 내에 연락드리겠습니다.');
                        window.location.href = '/';
                    }
                } catch (error) {
                    console.error('Error:', error);
                    alert('지원서 제출 중 오류가 발생했습니다.\\n\\n' + (error.response?.data?.error || '다시 시도해주세요.'));
                }
            });
        </script>
    </body>
    </html>
  `)
})

export default applyRoutes
