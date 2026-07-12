# Notion Maker 프로젝트 발전 로드맵

이 문서는 **Notion Maker (AI Bulk Importer)** 프로젝트의 확장성과 사용자 경험(UX)을 향상하기 위한 주요 개선 아이디어 및 아키텍처 발전 방향을 정리한 로드맵입니다.

---

## 🚀 주요 개선 아이디어

### 1. 스키마 기반 AI 추출 (Schema-guided Extraction)
* **현재 방식**: 무작위 텍스트 입력 시 AI가 임의의 JSON 키를 만들고, 사용자가 스키마와 수동 매핑함.
* **발전 방향**: Notion DB 스키마를 사전에 조회한 후, 해당 정보를 Gemini 프롬프트 컨텍스트에 포함하여 전송함. AI가 노션 스키마 속성명과 타입에 알맞은 JSON 구조를 곧바로 생성하게 함.
* **관련 파일**:
  - [lib/gemini-service.ts](file:///Users/aeonapsychelovelace/Documents/[Notion-Maker]/lib/gemini-service.ts)
  - [app/api/gemini/route.ts](file:///Users/aeonapsychelovelace/Documents/[Notion-Maker]/app/api/gemini/route.ts)
* **기대 효과**: 수동 매핑 단계의 자동화로 인해 UX가 극대화됨.

### 2. 편집 가능한 미리보기 테이블 (Editable Preview Table)
* **현재 방식**: AI 파싱 결과를 확인하는 조회용 테이블만 존재하며 오분류된 데이터를 수정할 수 없음.
* **발전 방향**: 미리보기 테이블에서 각 셀을 더블 클릭해 수정할 수 있는 인라인 편집 기능 추가. 필요 시 행(Row)을 추가하거나 삭제하는 컨트롤 컴포넌트 연동.
* **관련 파일**:
  - [components/preview-table.tsx](file:///Users/aeonapsychelovelace/Documents/[Notion-Maker]/components/preview-table.tsx)
* **기대 효과**: 데이터가 완벽하게 노션에 반영되기 전에 정제 작업을 거칠 수 있어 데이터 정합성 상승.

### 3. 파일 업로드 및 외부 소스 연동
* **현재 방식**: 단순 텍스트 박스 복사-붙여넣기만 지원.
* **발전 방향**:
  - **문서 파싱**: CSV, Excel, TXT, PDF 파일을 업로드하면 텍스트 내용을 추출해 AI 입력으로 자동 전달.
  - **웹 스크래퍼**: 특정 웹사이트나 블로그 기사 링크(URL)를 입력받아 본문 텍스트를 크롤링하여 구조화 대상으로 활용.

### 4. Notion 연동 견고성(Robustness) 및 고급 타입 지원
* **현재 방식**: 텍스트, 숫자, 선택, 날짜 등의 기본 타입 위주 매핑. 업로드 도중 에러가 나면 복구할 방법이 부족함.
* **발전 방향**:
  - **고급 타입**: 관계형(Relation), 롤업(Rollup), 상태(Status), 담당자(People) 등 연동 범위 확장.
  - **부분 성공 예외 처리**: 벌크 업로드 중 오류가 발생한 특정 행들만 별도 수집하여 UI에 출력하고, 이들만 편집해 다시 재시도(Retry)할 수 있는 안전장치 마련.
* **관련 파일**:
  - [lib/notion-service.ts](file:///Users/aeonapsychelovelace/Documents/[Notion-Maker]/lib/notion-service.ts)

### 5. 다중 데이터베이스 및 작업 히스토리 관리
* **현재 방식**: 단일 `databaseId`와 API 키 정보만 저장 및 사용.
* **발전 방향**:
  - 사용자가 자주 사용하는 Notion 데이터베이스 목록을 저장하여 셀렉트 박스로 신속한 교체가 가능하도록 함.
  - 로컬 스토리지에 작업 성공 이력(History) 및 과거 분석했던 데이터 원본을 히스토리 뷰 형식으로 제공.
* **관련 파일**:
  - [lib/store.ts](file:///Users/aeonapsychelovelace/Documents/[Notion-Maker]/lib/store.ts)
  - [components/settings-panel.tsx](file:///Users/aeonapsychelovelace/Documents/[Notion-Maker]/components/settings-panel.tsx)
