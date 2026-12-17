# AhnOrch

대구 · 경북 · 부산 · 경남 지역에서 활동하는 교향악단의 공연 일정을 **KOPIS Open API**와 **웹 크롤링**으로 수집해 한 페이지에서 보여주는 정적 웹앱입니다.

## 아키텍처 (Option B: GitHub Actions + 정적 JSON + GitHub Pages)

1. **매일 오전 7:40 KST** (`22:40 UTC`)에 `.github/workflows/update-concerts.yml`이 실행됩니다.
2. `collector/run.ts`가 KOPIS Open API + 활성화된 악단별 크롤러 + `data/manual-concerts.json`을 병합·중복 제거해 `data/concerts.json`을 갱신하고 커밋합니다.
3. 수집 워크플로우가 완료되면 `.github/workflows/deploy-pages.yml`이 정적 사이트를 빌드해 **GitHub Pages**로 자동 배포합니다.

## 초기 설정 방법 (GitHub)

1. GitHub 저장소(`AhnOrch`)를 생성하고 `main` 브랜치로 푸시합니다.
2. **KOPIS API 키 등록:**
   - GitHub Repository → `Settings` → `Secrets and variables` → `Actions` → `New repository secret`
   - Name: `KOPIS_API_KEY`, Value: 발급받은 KOPIS 인증키
3. **GitHub Pages 활성화:**
   - GitHub Repository → `Settings` → `Pages` → Source를 **GitHub Actions**로 선택합니다.
4. `Actions` 탭에서 `Update Concerts` 워크플로우를 수동 실행(`Run workflow`)하면 즉시 첫 데이터를 수집하고 배포합니다.

## 로컬 실행

```bash
npm install
npm run dev       # 로컬 개발 서버
npm run collect   # 데이터 수집 스크립트 실행 (KOPIS_API_KEY 환경변수 사용)
npm run build     # 타입 체크 및 정적 빌드 (dist/)
```

## 크롤러 / 악단 추가 방법

1. `data/orchestras.json`에 악단 정보와 매칭 별칭(`aliases`)을 추가합니다.
2. KOPIS에 등록되지 않는 악단은 `collector/crawlers/template.ts`를 복사해 크롤러를 작성한 뒤 `collector/crawlers/index.ts`에 등록합니다.
3. 크롤링이 어려운 소규모 공연은 `data/manual-concerts.json`에 직접 추가하면 다음 빌드 시 자동 반영됩니다.
