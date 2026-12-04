# 진우시스템 홈페이지

㈜진우시스템(커튼월·알루미늄 창호 제작·시공) 회사 홈페이지. 빌드해서 나온 `dist/` 폴더를 Cloudflare Pages가 배포한다.

## 폴더

| 위치 | 내용 |
|---|---|
| `src/data/company.mjs` | 회사 정보, 연혁, 인증, 설비, 사업분야 문구, 자주 묻는 질문. **도메인은 `SITE.url` 한 줄** |
| `src/data/projects.mjs` | 시공실적 106건(지명원 기준). 배포 뒤에는 관리자 화면에서 추가·수정 |
| `src/data/posts.mjs` | 기술자료 기본 글 7편. 배포 뒤에는 관리자 화면에서 작성 |
| `src/pages.mjs` | 홈·회사소개·사업분야·생산설비·인증·질문·문의·개인정보 페이지 |
| `src/lib/` | 공통 틀(layout), 실적·글 화면(render) — 빌드와 Worker가 같이 씀 |
| `src/worker/worker.mjs` | 문의 접수, 관리자 API, 방문 통계, 실적·글 서버 렌더링, 검색 인증 태그 |
| `src/admin/` | 관리자 화면(`/admin/`) |
| `src/images/` | 사진(webp), 인증서, 아이콘. `tools/images.py`, `tools/icons.py`로 만듦 |
| `mailer/` | 문의 알림 메일 Worker(선택) |

## 빌드

```
npm install
npm run build      # dist/ (배포용)
npm run preview    # dist-preview/ (서버 없이 열어 보는 미리보기)
npm run dev        # 로컬에서 Worker·D1까지 함께 실행 (http://127.0.0.1:8788)
```

css·js를 고치면 `src/lib/layout.mjs`의 `V`를 올린다.

## 저장소와 배포 방식

- 이 저장소에는 소스(`src/`, `build.mjs`)와 빌드 결과(`dist/`)를 함께 올린다.
- Cloudflare Pages는 빌드 명령 없이 `dist/` 폴더를 그대로 배포한다(프레임워크 없음, 빌드 명령 비움, 출력 디렉터리 `dist`).
- 고칠 때: 소스를 고친다 → `npm run build`로 `dist/`를 다시 만든다 → 둘 다 커밋해 `main`에 올린다 → Cloudflare가 자동으로 다시 배포한다.

## Cloudflare 설정

1. Pages 프로젝트 `jinwoosystem`: GitHub `naadaa87/jinwoosystem`의 `main` 브랜치 연결, 출력 디렉터리 `dist`.
2. D1 데이터베이스 `jinwoosystem`을 Pages 프로젝트 **Settings > Bindings**에 이름 `DB`로 연결한다(Production). 표는 처음 접속할 때 자동으로 만들어지고 실적 106건·글 7편이 들어간다.
3. `/admin/`에 들어가 관리자 비밀번호를 정한다(처음 한 번, 10자 이상). 먼저 들어온 사람이 정하게 되므로 배포 직후 바로 한다. 변수 `ADMIN_SETUP_KEY`를 넣어 두면 그 키를 아는 사람만 정할 수 있다.
4. 도메인을 연결하면 `src/data/company.mjs`의 `SITE.url`을 그 주소로 바꿔 다시 빌드·커밋한다. 표준 주소(canonical), 사이트맵, 구조화 데이터, llms.txt가 모두 이 값을 쓴다. 지금 값은 `https://jinwoosystem.pages.dev`.
5. 관리자 화면 **검색·설정**에 네이버·구글·빙 인증 코드를 넣고, 각 서비스에 `sitemap.xml`과 `rss.xml`을 제출한다.
6. (선택) 알림 메일: 도메인에 Email Routing을 켜고 `mailer/`를 Worker로 배포한 뒤 Pages에 서비스 바인딩 `MAILER`로 연결한다. 받는 주소는 관리자 화면이나 변수 `NOTIFY_EMAILS`에 넣는다.

D1이 연결되지 않아도 홈페이지는 정적 파일로 열린다(문의 접수·관리자·통계만 멈춤).

## 페이지 구성 (41쪽 + 기술자료)

- 홈, 회사소개, 사업분야 5개, 생산·품질관리, 시공실적, 인증·등록, 자주 묻는 질문, 견적 문의, 개인정보처리방침
- 고객별 안내(`/solutions/`): 건설사 구매·공무팀, 설계사무소·CM, 시행사·건축주, 공공기관·학교 — 내용은 `src/data/extra.mjs`의 `AUDIENCES`
- 지역별 실적(`/regions/`): 광주·전남, 수도권, 충청·세종·대전, 영남 — `REGIONS`, 건수는 실적에서 자동 계산
- 용어사전(`/glossary/`): `GLOSSARY` 40개, 글에 나온 용어는 글 아래에 자동으로 연결
- 기술자료 14편(시공 사례 2편 포함): `src/data/posts.mjs`, `posts2.mjs`. 글마다 핵심 요약(`tldr`)

## 검색 노출 장치

- 페이지별 제목·설명·키워드·표준 주소·공유 이미지(`src/images/og/`, `tools/og.py`로 생성)
- 구조화 데이터: 회사(GeneralContractor), 서비스, 자주 묻는 질문, 기술 문서, 용어집(DefinedTermSet), 실적 목록, 이동 경로
- `sitemap.xml`(사진 포함), `rss.xml`, `robots.txt`(다음 PIN 자동 삽입), `llms.txt`, `llms-full.txt`(글 전문)
- IndexNow: 첫 접속 때 키를 만들고 `/{키}.txt`로 확인 파일을 낸다. 글을 저장하거나 실적을 고치면 자동으로, 관리자 화면에서 단추로 전체 주소를 알린다(운영 주소에서만).
- 기본 글이 늘어나면 `worker.mjs`의 `SEED_REV`를 올린다. 이미 있는 글(관리자가 고친 글)은 덮어쓰지 않고 없는 글만 넣는다.

## 관리자 화면

한눈에 보기 / 문의(거래처 구분·상태·메모·엑셀 저장) / 시공실적(추가·수정·숨김·대표 표시, 도급금액은 비공개) / 기술자료(마크다운 작성, 핵심 요약, 미리보기) / 방문 통계 / 검색·설정(네이버·구글·빙 인증 코드, 다음 PIN, IndexNow, 공지, 알림 메일, 검색 문구 점검, 비밀번호).

시공실적 페이지·기술자료·사이트맵·RSS는 관리자에서 고치면 바로 반영된다. 첫 화면의 실적 수·대표 실적, llms.txt는 빌드할 때 정해지므로 가끔 `projects.mjs`를 맞춰 다시 빌드한다.

## 자료 출처와 처리

- 회사 정보·연혁·설비·실적: 공사지명원(2026). 사업자등록증·인증서 사본에서 번호와 유효기간 확인.
- 실적은 지명원 108행 가운데 같은 공사가 두 번 적힌 95·96번을 뺀 106건. 금액·기간은 원문과 전건 대조함.
- 사진: 회사가 준 공사 사진과 지명원의 공장 사진만 사용. 지명원의 조감도(건설사 저작물)와 등기부·인감·납세증명 등은 쓰지 않음.
- 기술자 이름·등록번호, 조직도의 직원 이름, 신용평가 등급, 견적·계약 단가는 싣지 않음.
