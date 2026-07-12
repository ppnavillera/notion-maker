# Notion Maker 프로젝트 발전 로드맵

이 문서는 **Notion Maker (AI Bulk Importer)** 웹 애플리케이션을 더욱 강력하고 완성도 높은 서비스로 발전시키기 위한 주요 개선 아이디어 및 아키텍처 발전 방향을 정리한 로드맵입니다.

---

### 1. 스키마 기반 AI 추출 (Schema-guided Extraction) 🤖

- **현재 방식**: 사용자가 무작위 텍스트를 입력하면 AI가 임의의 키(Key)를 가진 JSON 데이터를 생성한 후, 사용자가 수동으로 Notion 데이터베이스 스키마와 매핑합니다.
- **발전 방향**: **Notion DB의 스키마를 먼저 가져온 뒤, 이를 Gemini 프롬프트에 컨텍스트로 제공**합니다. AI가 애초에 Notion DB 컬럼명과 타입에 딱 맞춘 JSON 객체를 반환하도록 유도하는 것입니다.
- **수정 위치**:
  - [lib/gemini-service.ts](file:///Users/aeonapsychelovelace/Documents/[Notion-Maker]/lib/gemini-service.ts)
  - [app/api/gemini/route.ts](file:///Users/aeonapsychelovelace/Documents/[Notion-Maker]/app/api/gemini/route.ts) (스키마 정보를 입력받아 프롬프트에 주입하도록 변경)
- **기대 효과**: 수동 매핑 단계가 생략되거나 비약적으로 간소화되어 UX가 매우 부드러워집니다.

---

### 2. 편집 가능한 미리보기 테이블 (Editable Preview Table) ✍️

- **현재 방식**: AI가 데이터를 파싱한 결과를 표 형태로 조회할 수만 있고, 잘못 파싱된 정보가 있어도 Notion에 올라가기 전에 수정할 수 없습니다.
- **발전 방향**: 미리보기 테이블 내부의 셀을 사용자가 직접 **더블 클릭하여 수정**하거나, 특정 행을 **삭제 및 수동 추가**할 수 있는 인라인 편집 기능을 추가합니다.
  - `shadcn/ui`의 Input 컴포넌트를 활용하거나 `TanStack Table` 같은 라이브러리를 연동하여 상태를 편집할 수 있게 만듭니다.
- **수정 위치**:
  - [components/preview-table.tsx](file:///Users/aeonapsychelovelace/Documents/[Notion-Maker]/components/preview-table.tsx)

---

### 3. 파일 업로드 및 외부 소스 연동 📁

- **현재 방식**: 텍스트 입력창에 글자를 복사-붙여넣기 해야만 합니다.
- **발전 방향**:
  - **CSV / Excel / PDF / TXT 파일 업로드 기능**: 사용자가 파일을 드래그 앤 드롭하면 텍스트를 추출해 AI에 전달합니다.
  - **웹 스크래핑 기능**: 특정 뉴스 기사 URL이나 블로그 링크를 넣으면 AI가 해당 본문을 읽어서 구조화 데이터로 파싱해 줍니다.

---

### 4. Notion 연동의 강건성(Robustness) 및 고급 타입 지원 🔗

- **현재 방식**: Notion API의 아주 기본적인 타입(Text, Number, Date, Multi-Select 등)만 파싱해서 전송하며, 대량 업로드 중 실패하면 복구가 어렵습니다.
- **발전 방향**:
  - **고급 속성 타입 연동**: 관계형(Relation) 데이터베이스 연결, 상태(Status) 값, 사용자(People) 속성 매핑 기능 등을 추가 지원합니다.
  - **오류 복구 및 재시도(Retry)**: `bulkUploadToNotion`을 실행하는 도중 에러가 나면, 어떤 행에서 에러가 발생했는지 표시하고 해당 행들만 수정한 후 다시 재시도(Retry)할 수 있는 예외 처리 로직을 제공합니다.
- **수정 위치**:
  - [lib/notion-service.ts](file:///Users/aeonapsychelovelace/Documents/[Notion-Maker]/lib/notion-service.ts)

---

### 5. 다중 데이터베이스 및 작업 히스토리 관리 🗂️

- **현재 방식**: 단 하나의 `databaseId`만 저장하고 재사용하며, 이전에 보냈던 데이터들의 내역(History)은 저장되지 않습니다.
- **발전 방향**:
  - 최근 업로드한 Notion 데이터베이스들의 목록(이름, ID)을 히스토리로 기록하여 선택 상자(Select)로 빠르게 오갈 수 있게 만듭니다.
  - 작업 성공 로그와 분석했던 텍스트 히스토리를 로컬 스토리지에 관리하는 기능을 추가합니다.
- **수정 위치**:
  - [lib/store.ts](file:///Users/aeonapsychelovelace/Documents/[Notion-Maker]/lib/store.ts)
  - [components/settings-panel.tsx](file:///Users/aeonapsychelovelace/Documents/[Notion-Maker]/components/settings-panel.tsx)
