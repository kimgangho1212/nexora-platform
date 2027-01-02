# NEXORA · 한중 B2B 비즈니스 플랫폼

> 중국 비즈니스의 모든 것, NEXORA에서 시작하세요. — *Your Business Partner in China*

중국 기업 검색, 기업 조사, 제품 소싱, OEM·ODM, 무역 대행, 구독, 한중 매칭을 제공하는 B2B 플랫폼입니다.
현재 저장소는 **Phase 1 (고객 확보용 MVP)** 까지 실행 가능한 상태이며, Supabase 연결 정보 없이도 **Demo Mode**로 바로 실행됩니다.

---

## 1. 빠른 시작

```bash
npm install
cp .env.example .env.local      # 비워둬도 Demo Mode로 실행됨
npm run dev                     # http://localhost:3000  (중국어: /zh)
```

Demo Mode 계정 (로그인 화면에도 표시됨, 운영 모드에서는 비활성):

| 역할 | 이메일 | 비밀번호 |
|---|---|---|
| 관리자 | `admin@nexora.demo` | `Demo1234!` |
| 고객 (한국 기업 회원) | `customer@nexora.demo` | `Demo1234!` |

Demo Mode 데이터는 `.demo-data/db.json`에 저장됩니다. 초기화하려면 이 폴더를 지우고 서버를 다시 시작하세요.

### 주요 명령

| 명령 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 |
| `npm run build && npm start` | 프로덕션 빌드·실행 |
| `npm run typecheck` / `npm run lint` | TypeScript / ESLint |
| `npm run test:e2e` | Playwright E2E (빌드 후 실행, 포트 3100) |
| `npm run check:store` | 모든 페이지·액션이 데이터를 먼저 불러오는지 검사 (`lint`에 포함) |
| `npm run db:import` | `.demo-data` 내용을 비어 있는 Supabase로 복사 (`-- --apply`를 붙여야 실제로 복사) |

---

## 2. Demo Mode vs 운영 모드

| | Demo Mode (기본) | 운영 모드 |
|---|---|---|
| 조건 | `NEXT_PUBLIC_APP_MODE` ≠ `production` 또는 Supabase 미설정 | `NEXT_PUBLIC_APP_MODE=production` + Supabase 키 |
| 표시 | 상단 DEMO 배너, 모든 가상 데이터에 `DEMO` 배지 | 관리자 설정에서 데모 데이터 표시 끄기 |
| 세션 비밀값 | 데모 전용 기본값 | `SESSION_SECRET`(32자 이상). 없으면 Supabase 비밀 키에서 만든 값 사용 |
| 검색엔진 | 데모 기업 상세는 `noindex`, sitemap 제외 | 실제 공개 기업만 sitemap 포함 |

저장 위치는 모드와 별개입니다. Supabase 키가 있으면 **항상 Supabase**에, 없으면 `.demo-data/`(Vercel에서는 임시 폴더)에 저장합니다. 연결 방법은 4장을 보세요.

---

## 3. 구현 현황

### ✅ Phase 1 — 구현 완료 (Demo Mode에서 실제 동작)

- **다국어**: 한국어(기본) / 中文, `messages/ko.json`·`zh.json` 분리, URL(`/zh/...`)·쿠키로 언어 유지, hreflang
- **메인 홈**: 헤더(6개 메뉴와 하위 메뉴), 히어로 검색(유형 선택·추천 검색어), 핵심 서비스 8개, 산업 16개, 추천 기업(관리자 지정, 검증 상태 구분), 진행 절차 6단계, 구독 상품, 비즈니스 정보, FAQ, 하단 CTA, 푸터(관리자 입력 정보만 표시)
- **모바일**: 하단 고정 메뉴(홈·기업검색·서비스·상담·마이페이지), 햄버거 메뉴
- **기업 검색 `/companies`**: 한/중/영 기업명·제품·업종·지역 검색(디바운스), 성/시(33개)·산업·유형·OEM/ODM·수출·MOQ·검증 필터, 관련도/최근 등록/최근 업데이트 정렬, 페이지네이션, 결과 없음 → 맞춤 기업 발굴 신청
- **기업 상세 `/companies/[slug]`**: 등록·생산·데이터 정보, 없는 정보는 "확인 필요", 출처·확인일·검증 상태, 관심 저장, 조사/실사/견적/연락 대행/수정 요청/신고
- **서비스·SEO 랜딩 12개**: `/china-factory` `/china-oem` `/china-odm` `/china-sourcing` `/china-trade` `/china-mold` `/company-investigation` `/import-agency` `/trading-company` `/oem` `/odm` `/factory-inspection` — 페이지별 고유 Title/Description/Canonical/OG/H1, 문제·해결·범위·절차·가격·FAQ·CTA·관련 서비스·관련 글, Service/FAQPage/Breadcrumb 구조화 데이터
- **가격 `/pricing`**: 건별 가격, FREE/STARTER/BUSINESS/ENTERPRISE, 포함/별도 비용 구분
- **상담 `/consultation`**: 비회원 가능, 서비스별 추가 항목(조사·소싱·OEM·무역 신청서), 첨부 형식·크기·개수 검증, 허니팟 + 요청 횟수 제한, 접수번호 발급, UTM 유입 경로 저장
- **회원**: 가입(4개 유형, 기업·전문가는 승인 대기), 로그인/로그아웃, 비밀번호 재설정 화면, **관리자 권한은 가입으로 얻을 수 없음(서버 검증)**
- **마이페이지 `/dashboard`**: 내 정보·승인 상태, 관심 기업, 상담 내역 + 진행 타임라인(내부 메모 비노출), 구독(FREE), 보고서·알림 자리
- **관리자 `/admin`** (별도 레이아웃, 서버에서 권한 확인): 대시보드(KPI, 서비스별 상담, 유입 경로, 데모/실데이터 구분), 상담 관리(검색·상태 변경·담당자·내부 메모·이력), 기업 DB(등록·검증 상태·추천·공개·삭제·CSV 내보내기), **CSV 업로드**(미리보기·컬럼 매핑·중복 확인·오류 행·성공/실패 건수·결과 다운로드·템플릿), 콘텐츠(초안/검토/공개, 글 작성·편집, FAQ), 회원(검색·유형 필터·승인/반려·이용 제한), 설정(회사·사업자 정보, 네이버/구글 인증 메타, 데모 데이터 표시, 구독 상품 가격·횟수·할인·VAT·공개, 키워드 조사 데이터), 작업 이력
- **SEO**: `sitemap.xml`, `robots.txt`, canonical, hreflang, Organization/Service/Breadcrumb/Article/FAQPage JSON-LD, 관리자·마이페이지·로그인·필터 조합 페이지 `noindex`
- **보안**: scrypt 비밀번호 해시, HMAC 서명 httpOnly 세션 쿠키, 모든 관리자 액션 서버 재검증, Zod 입력 검증, Server Actions Origin 검사(CSRF), JSON-LD 이스케이프, CSV 수식 주입 방지, 보안 헤더
- **콘텐츠/데이터**: 산업 16, 지역 33, 가상 기업 30, 가상 전문가 10, 테스트 상담 10, FAQ 15, 콘텐츠 20(공개 6 / 검토·초안 14) — 모두 DEMO 표시

### 💳 결제 (Phase 2)

- **흐름:** 가격 안내 → `/checkout` 주문 확인(공급가·부가세·총액) → 결제 → `/checkout/complete`. 건별 서비스는 결제와 함께 접수번호가 발급되고, 구독은 즉시 시작됩니다.
- **금액은 서버가 계산**합니다. 브라우저가 보낸 금액은 쓰지 않고, 실제 PG 승인 시에도 서버 주문 금액과 비교합니다.
- **테스트 결제(기본값):** 실제 돈이 오가지 않습니다. 승인돼도 상태가 `테스트 결제`로만 기록되며, 결제 완료나 매출로 집계되지 않습니다.
- **실제 결제:** `PAYMENT_PROVIDER=toss`와 토스페이먼츠 키 2개를 넣고, 관리자 설정에 판매자 정보(대표자·사업자등록번호·통신판매업 신고번호·주소·연락처)를 모두 입력하면 켜집니다. 판매자 정보가 없으면 실결제는 막힙니다. 카드 정보는 PG 결제창에서만 입력되며 서버에 저장하지 않습니다. 웹훅(`/api/payments/webhook`)은 본문을 믿지 않고 토스 API로 다시 조회해 확인합니다.
- **구독:** 월간/연간(10개월 요금). 기본 조사 이용 횟수는 매월 초기화되고, 기업 조사 신청 시 서버에서 차감합니다. 다 쓰면 건당 39,000원 추가 조사를 살 수 있습니다. 해지는 기간 종료 시점에 적용됩니다.
- **관리자 `/admin/payments`:** 결제 내역 검색, 전액·부분 환불, 계좌이체 입금 확인, 대기 주문 취소, 구독 회원 이용 횟수 조정. 상담 상세에서 맞춤 견적 결제 요청을 보내면 고객 마이페이지에 결제 버튼이 생깁니다. 모든 작업은 이력에 남습니다.

### 🎨 사이트 편집 (관리자 CMS)

관리자 메뉴 **사이트 편집 `/admin/site`** 에서 코드 수정 없이 홈 화면을 바꿉니다. 저장하면 바로 반영됩니다.

- **히어로·슬라이드:** 배경(지구본 애니메이션 / 이미지 / 단색), 어둡게 정도, 검색창 표시. 슬라이드 추가·삭제·순서·숨김, 한/중 문구(`**강조**`), 슬라이드별 버튼 추가·삭제·순서·모양·새 창, 슬라이드별 배경 이미지.
- **배경·색상·섹션:** 사이트 전체 포인트색·어두운 배경색·밝은 배경색, 홈 섹션 8개별 표시/숨김·배경색·배경 이미지.
- **버튼·서비스 카드:** 하단 상담 배너 버튼, 떠 있는 상담 버튼 표시, 핵심 서비스 카드 추가·삭제·순서·사진·아이콘·링크.
- **광고 배너:** 위치 4곳(홈 상단·중간·하단, 기업 검색 목록 위), PC/모바일 이미지, 대체 텍스트, 링크, 게시 기간, 게시/중지, 순서. 기본으로 'AD' 표시.
- **사진 교체 / 미디어 라이브러리:** 홈 기본 사진 교체·되돌리기, 이미지 업로드(여러 장)·삭제. 사용 중인 이미지는 삭제할 수 없습니다.

**보안:** 화면은 `/admin` 레이아웃이, 저장은 모든 서버 액션이 각각 서버에서 관리자 역할을 확인합니다(일반 회원이 액션을 직접 호출해도 거부). 업로드는 4MB 이하 PNG·JPG·WEBP·GIF만, 파일 이름이 아니라 내용(매직 바이트)으로 판별하며 SVG는 받지 않습니다. 링크는 `/경로`나 `http(s)://`만, 색상은 `#RRGGBB`만, 이미지는 미디어 라이브러리 경로만 저장됩니다. HTML·스크립트·임의 CSS는 입력할 수 없습니다.

**저장 위치:** Demo Mode는 `.demo-data/db.json` + `.demo-data/media/` (Vercel에서는 `/tmp`, 재시작 시 초기화). Supabase를 연결하면 DB와 비공개 Storage 버킷에 저장합니다.

### 🧭 2026-12 개편

- **메뉴·소개:** 메뉴 6개 묶음, 고객 유형별 안내 `/solutions/*`, 비즈니스 커뮤니케이션 대행, 회사소개 하위 페이지, 공지사항, 산업별 검색 `/industries`.
- **기업 검증 4단계:** 미검증 / 기본 정보 확인 / 상세 조사 완료 / 현장 실사 완료. 가상 기업은 서버에서 항상 `미검증`으로 고정합니다.
- **요금:** `/admin/pricing` 한 곳에서 수정하면 이용요금, 단가표, 결제, PDF에 함께 반영됩니다. 비어 있는 계약 조건은 "협의 후 확정"으로 표시됩니다.
- **PDF:** 회사소개서와 단가표는 `/api/docs/[brochure|price-list]?lang=`에서 현재 내용으로 만듭니다. 샘플 보고서는 `npm run samples:generate`로 다시 만듭니다(poppler-utils 필요). 글꼴은 `scripts/build_pdf_fonts.py`.
- **상담:** 이름과 연락처(또는 이메일)만 필수. 첨부는 내용까지 검사하고 비공개 폴더에 저장하며 관리자·직원·본인만 내려받습니다. 새 상담은 `/admin/notifications`에 표시되고, `ADMIN_NOTIFY_WEBHOOK`(https, Slack 형식)을 넣으면 접수번호와 서비스 이름만 외부로 보냅니다.
- **박람회:** `/expo`, QR 상담 `/qr/[code]`, `/admin/qr`. 공식 홈페이지로 확인했다고 표시한 행사만 날짜가 나옵니다.
- **운영 모드 `/admin/mode`:** 관리자(owner)만 바꿉니다. 비밀번호 변경과 `SESSION_SECRET`(32자 이상) 또는 Supabase 연결이 있어야 켜집니다. 켜면 데모 자료와 데모 계정이 막히고, 확인된 실제 기업만 보입니다.

### 🟡 다음 단계 (Phase 2·3, 구조만 준비됨)

| 항목 | 현재 상태 | 필요한 것 |
|---|---|---|
| 이메일 인증·비밀번호 재설정 메일 | 화면만 존재 | 메일 발송 서비스 |
| 견적서·고객 승인·프로젝트·공급업체 비교 | 설계안만 있음 (`supabase/drafts/`) | Phase 2 화면 |
| 실제 카드 결제 | 테스트 결제로 동작, 토스페이먼츠 연동 코드 준비 (실결제 미검증) | PG 계약, `TOSS_SECRET_KEY`·`NEXT_PUBLIC_TOSS_CLIENT_KEY`, 판매자 사업자 정보 |
| 구독 자동 결제(정기결제) | 만료 전 연장 결제 방식 | PG 정기결제(빌링키) 계약 |
| 매칭 게시판·제안·메시지, 전문가 등록 | 목록·상담 연결만 | Phase 3 |
| Excel(.xlsx) 업로드 | CSV만 지원 | 필요 시 SheetJS 추가 |
| GA4·네이버 전환 추적 | 미설치 | 정식 ID + 추적 동의 배너 |
| 관리자 화면 문구 | 한국어 고정 | 필요 시 번역 파일로 분리 |

---

## 4. Supabase 연결

1. [supabase.com](https://supabase.com)에서 프로젝트를 만듭니다. 지역은 **Northeast Asia (Seoul)**.
2. **SQL Editor**에 `supabase/migrations/20270102000001_nexora_store.sql` 내용을 붙여 넣고 Run. 여러 번 실행해도 안전합니다.
3. 서버 환경변수 2개를 넣습니다. Vercel은 Settings → Environment Variables, 로컬은 `.env.local`.
   - `NEXT_PUBLIC_SUPABASE_URL`: 프로젝트 URL
   - `SUPABASE_SECRET_KEY`: Settings → API Keys의 secret key(`sb_secret_…`). 예전 방식의 `SUPABASE_SERVICE_ROLE_KEY`도 됩니다. **서버 전용이며 `NEXT_PUBLIC_`을 붙이면 안 됩니다.**
4. 다시 배포하고 사이트를 한 번 엽니다. 비어 있는 DB에 기본 데이터(메뉴, 카테고리, 요금, 데모 기업, 데모 계정)가 자동으로 들어갑니다. 로컬 `.demo-data`를 옮기려면 사이트를 열기 전에 `npm run db:import -- --apply`.
5. `/admin/account`에서 관리자 비밀번호를 바꿉니다. 바꾸는 즉시 비밀번호가 공개된 나머지 데모 계정 로그인이 막힙니다.

키를 빼면 다시 데모 저장소로 돌아갑니다. Supabase에 연결할 수 없을 때는 데모 데이터로 바꿔 보여 주지 않고 오류를 냅니다.
Preview 배포에도 같은 키를 넣으면 실제 데이터를 함께 쓰므로, Vercel에서는 Production에만 넣으세요.

**구조**

- 종류별 표(`companies`, `members`, `consultations`, `payments` …)의 한 줄이 기록 하나입니다. 내용은 `data`(jsonb)에 있고, 이름·상태 같은 값은 읽기 전용 열로 보입니다. 단일 설정은 `site_documents`에 있습니다.
- 코드: `src/lib/demo/store.ts`의 `ready()` → `db()` → `save()`. 모든 페이지와 액션은 `await ready()`로 시작합니다. 새 종류를 추가하면 `src/lib/data/collections.ts`와 마이그레이션에 표를 추가합니다.
- 요청마다 바뀐 표만 다시 읽고, 저장할 때는 바뀐 항목만 한 트랜잭션으로 보냅니다. 두 사람이 같은 항목을 동시에 바꾸면 나중 저장은 거절됩니다(`ConflictError`).
- **RLS:** 모든 표에 켜져 있고 정책이 없습니다. 브라우저용 키로는 아무것도 읽거나 쓸 수 없으며, 권한 확인은 앱 서버가 합니다.
- **파일:** 이미지·로고·상담 첨부는 비공개 버킷 3개에 저장하고 `/api/…`를 거쳐서만 엽니다.
- **백업:** Supabase 무료 요금제에는 자동 백업이 없고, 일주일 동안 사용이 없으면 프로젝트가 멈춥니다.

**데이터베이스 테스트:** 같은 DB에 연결한 서버 2대를 3200, 3201 포트에 띄우고 실행합니다. 테스트용 DB에서만 하세요.
`E2E_NO_SERVER=1 E2E_PORT=3200 E2E_SECOND_URL=http://localhost:3201 npx playwright test`

---

## 5. 관리자 설정 방법

- `/admin/settings`: 회사 소개, 이메일, 전화, 대표자, 사업자등록번호, 통신판매업 번호, 주소 → **입력한 값만** 푸터·고객센터에 표시
- 네이버 서치어드바이저 / 구글 서치콘솔: 발급받은 `content` 값만 입력하면 `<head>`에 인증 메타태그 출력
- 데모 데이터 표시 끄기, 구독 상품 가격·횟수·할인율·VAT·공개 여부 수정
- `/admin/companies`: 추천 기업 지정(홈 노출), 검증 상태 변경(검증일·담당자 자동 기록)

## 6. SEO 설정

- `NEXT_PUBLIC_SITE_URL`을 실제 도메인으로 설정 (canonical, hreflang, sitemap에 사용)
- 배포 후 `https://도메인/sitemap.xml`을 네이버 서치어드바이저·구글 서치콘솔에 제출
- 키워드 초기 조사값(네이버 키워드 도구, 2026-12-02 기준 참고용)은 `/admin/settings`에서 확인

## 7. Vercel 배포 (승인 후 진행)

1. Vercel에서 GitHub 저장소 Import (Framework: Next.js)
2. Environment Variables에 `.env.example` 항목 입력, `NEXT_PUBLIC_APP_MODE=production`, `SESSION_SECRET` 설정
3. Deploy → 도메인 연결 → `NEXT_PUBLIC_SITE_URL` 갱신
> Vercel 서버리스 환경은 파일 쓰기가 유지되지 않으므로 **Demo Mode의 데이터 변경은 인스턴스가 바뀌면 초기화**됩니다. 실제 운영은 Supabase 연결 후 진행하세요.

---

## 8. 테스트 결과 (2026-12-02)

- `tsc --noEmit` 통과, `next lint` 경고·오류 0, `next build` 성공
- Playwright 23개 시나리오 통과. 결제 8개: 구독 테스트 결제→마이페이지 반영, 구독 이용권 서버 차감, 건별 결제→접수번호, 결제 실패·재시도, 별도 견적 상품 직접 결제 차단, 타 회원 주문 열람 차단, 관리자 환불·맞춤 견적 결제 요청→고객 결제→업무 진행, 구독 해지 예약. 기존 (`tests/`): 비회원 검색→상세, 필터·빈 결과, 회원가입→관심 기업 저장, 기업 조사 상담 신청→접수번호, 폼 검증 오류, 관리자 상담 확인·상태 변경→고객 타임라인 반영(내부 메모 비노출), 일반 회원 관리자 접근 차단·내보내기 403, 타 회원 데이터 비노출, 위조된 role로 관리자 가입 시도 차단, CSV 업로드(성공/중복/실패), 한↔중 전환·유지, SEO 랜딩 11개 고유 Title·canonical·hreflang·JSON-LD, noindex, 데스크톱 1280px·모바일 가로 스크롤 없음·하단 메뉴·햄버거 메뉴
- 요구사항 29번 중 7~9(견적·승인·테스트 결제), 11~13(보고서·구독 신청·매칭 등록)은 Phase 2·3 기능이라 아직 테스트 대상이 아닙니다.

## 9. 실제 운영 전 준비사항

- [ ] 이용약관·개인정보처리방침·환불정책 **법률 검토** (현재 초안)
- [ ] 사업자 정보·연락처 입력 (확인된 정보만)
- [ ] Supabase 연결(4장), 관리자 비밀번호 변경, DEMO 데이터 삭제 또는 표시 끄기
- [ ] 이메일 발송(SMTP) 설정, `SESSION_SECRET` 설정
- [ ] 요청 횟수 제한을 공유 저장소(예: Upstash Redis)로 교체 (현재 인스턴스 메모리)
- [ ] 중국 기업 정보 API는 **정식 계약·이용권한 확보 후** 연동 (무단 크롤링·우회 기능 없음)
- [ ] PG 계약 후 결제 연동 (웹훅 서명 검증, 중복 처리 방지, 서버 금액 검증)
- [ ] GA4·네이버 광고 전환 추적은 정식 ID와 추적 동의 정책 적용 후 활성화

## 10. 디렉터리

```
src/
  app/[locale]/(site)/    공개 사이트 (홈, 기업, 서비스 랜딩, 가격, 상담, 회원, 마이페이지, 콘텐츠)
  app/[locale]/admin/     관리자 (별도 레이아웃)
  app/actions/            Server Actions (auth, consultation, company, admin)
  app/api/                CSV 내보내기
  components/             UI 컴포넌트
  i18n/                   next-intl 라우팅
  lib/                    설정, 인증, 저장소, 서비스 콘텐츠, SEO, CSV
  lib/demo/               Demo Mode 데이터와 저장소
messages/                 ko.json, zh.json
supabase/migrations/      DB 표, 함수, 권한(RLS), 파일 보관함
supabase/drafts/          연결 전 설계안 (사용하지 않음)
tests/                    Playwright
```
