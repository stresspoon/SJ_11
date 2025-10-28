# 1:1 미팅 스케줄러

간편한 1:1 미팅 예약 시스템입니다. 관리자가 미팅 프로젝트를 만들고 시간 슬롯을 설정하면, 고객이 공유 링크로 접속하여 예약할 수 있습니다.

## 주요 기능

### 관리자
- 🔐 Google 로그인
- ➕ 미팅 프로젝트 생성
- ⏰ 시간/분 단위로 예약 불가 시간 설정
- 🔗 공유 가능한 예약 링크 생성
- 📊 실시간 예약 현황 모니터링
- 🔄 프로젝트 활성화/비활성화

### 고객
- 🔐 Google 로그인
- 📅 예약 가능한 시간 슬롯 확인
- ✅ 원클릭 예약
- 📧 예약 확인 이메일 수신

### 시스템
- ⚡ 동시 예약 방지 (Firestore 트랜잭션)
- 🔔 실시간 알림 (고객 + 관리자)
- 🚫 먼저 예약한 사람만 성공, 늦은 사람은 "이미 예약됨" 알림
- 🔄 실시간 데이터 동기화

## 기술 스택

- **Frontend**: Next.js 16 + React 19 + TypeScript
- **Styling**: Tailwind CSS 4
- **Authentication**: Firebase Auth (Google OAuth)
- **Database**: Firestore (실시간 동기화 + 트랜잭션)
- **Email**: Nodemailer (SMTP)

## 설치 및 실행

### 1. 프로젝트 클론 및 의존성 설치

\`\`\`bash
cd SJ_11
npm install
\`\`\`

### 2. Firebase 프로젝트 설정

1. [Firebase Console](https://console.firebase.google.com/)에서 새 프로젝트 생성
2. Authentication > Sign-in method에서 Google 활성화
3. Firestore Database 생성 (테스트 모드로 시작)
4. 프로젝트 설정에서 웹 앱 추가 및 구성 정보 복사

### 3. 환경 변수 설정

`.env.local` 파일을 생성하고 아래 내용을 입력:

\`\`\`env
# Firebase 설정 (Firebase Console에서 복사)
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# 이메일 설정 (Gmail SMTP 사용 예시)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
EMAIL_FROM=your_email@gmail.com
\`\`\`

### 4. Gmail SMTP 설정 (선택사항)

Gmail을 사용하는 경우:
1. Google 계정 보안 설정으로 이동
2. 2단계 인증 활성화
3. 앱 비밀번호 생성
4. 생성된 비밀번호를 `EMAIL_PASS`에 입력

### 5. Firestore 보안 규칙 설정

Firebase Console > Firestore Database > 규칙에서 아래 규칙 적용:

\`\`\`javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /meetingProjects/{projectId} {
      // 모든 사람이 읽을 수 있음 (공유 링크 접근)
      allow read: if true;
      
      // 인증된 사용자만 생성 가능
      allow create: if request.auth != null && 
                       request.resource.data.adminUid == request.auth.uid;
      
      // 관리자만 수정 가능
      allow update: if request.auth != null && 
                       resource.data.adminUid == request.auth.uid;
      
      // 관리자만 삭제 가능
      allow delete: if request.auth != null && 
                       resource.data.adminUid == request.auth.uid;
    }
  }
}
\`\`\`

### 6. 개발 서버 실행

\`\`\`bash
npm run dev
\`\`\`

브라우저에서 http://localhost:3000 접속

### 7. 프로덕션 빌드

\`\`\`bash
npm run build
npm start
\`\`\`

## 사용 방법

### 관리자

1. 홈페이지에서 Google 로그인
2. "관리자 페이지" 클릭
3. "+ 새 미팅 프로젝트 만들기" 클릭
4. 프로젝트 정보 입력:
   - 제목 및 설명
   - 날짜 및 시간 범위
   - 슬롯 간격 (15분/30분/1시간)
   - 예약 불가능한 시간 선택 (빨간색으로 표시)
5. "프로젝트 생성" 클릭
6. "링크 복사" 버튼으로 공유 링크 복사
7. 고객에게 링크 전달

### 고객

1. 관리자가 공유한 링크로 접속
2. Google 로그인
3. 예약 가능한 시간 슬롯 확인 (녹색)
4. 원하는 시간 클릭하여 예약
5. 이메일로 예약 확인서 수신

## 동시성 제어

Firestore 트랜잭션을 사용하여 동시 예약을 방지합니다:

- 두 명이 동시에 같은 시간을 클릭하면
- 먼저 트랜잭션이 완료된 사람만 예약 성공
- 늦은 사람은 "다른 사용자가 먼저 예약했습니다" 알림
- 자동으로 최신 데이터로 새로고침

## 프로젝트 구조

\`\`\`
SJ_11/
├── app/
│   ├── page.tsx              # 홈페이지
│   ├── layout.tsx            # 레이아웃
│   ├── globals.css           # 전역 스타일
│   ├── admin/
│   │   └── page.tsx          # 관리자 페이지
│   ├── meeting/
│   │   └── [id]/
│   │       └── page.tsx      # 고객 예약 페이지
│   └── api/
│       └── send-email/
│           └── route.ts      # 이메일 발송 API
├── lib/
│   └── firebase.ts           # Firebase 설정
├── types/
│   └── index.ts              # TypeScript 타입 정의
├── .env.local                # 환경 변수 (gitignore됨)
└── package.json
\`\`\`

## 문제 해결

### Firebase 인증 오류
- Firebase Console에서 Google 로그인이 활성화되어 있는지 확인
- 승인된 도메인에 localhost 추가 (개발용)

### 이메일 발송 실패
- Gmail 앱 비밀번호가 올바른지 확인
- 2단계 인증이 활성화되어 있는지 확인
- 방화벽에서 SMTP 포트(587) 허용

### 동시 예약 테스트
- 브라우저 시크릿 모드와 일반 모드로 동시 접속
- 두 창에서 동시에 같은 시간 클릭
- 한 명만 성공하고 다른 한 명은 "이미 예약됨" 알림 확인

## 라이선스

ISC

## 개발자

심플하고 효율적인 1:1 미팅 스케줄러

