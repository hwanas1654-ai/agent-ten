# Agent Ten 0.1.0 · 실험용 로컬 도구 10종

Node.js 24에서 압축을 풀고 해당 폴더에서 실행하세요. npm 설치나 API 키가 필요 없습니다.

    node test.mjs
    node agent.mjs demo
    node agent.mjs list
    node agent.mjs agent_cost input.json

list는 각 도구의 JSON 형식과 샘플을 표시합니다. CLI는 UTF-8 JSON 파일 또는 표준입력을 받습니다.
MCP stdio 연결 시 command는 node, args는 agent.mjs의 절대 경로 한 개입니다.
Codex 설정 예시 (경로 수정 후 사용)

    [mcp_servers.agent_ten]
    command = "node"
    args = ["C:/Tools/agent-ten/agent.mjs"]

Claude Desktop 설정 예시

    {"mcpServers":{"agent_ten":{"command":"node","args":["C:/Tools/agent-ten/agent.mjs"]}}}

## Limits / 사용 범위
- agent_proof: JSON 행 수와 ID 중복, 필수 필드의 공백 검사. 파일이나 외부 작업의 실제 완료까지 검증하지 않습니다.
- agent_cost: 입력과 출력 토큰, 백만 토큰당 USD 단가, 추가비용과 매출을 직접 입력합니다. 세무용이 아닙니다.
- listing_check: 동일 통화 기준 SKU, 가격, 단위, 이미지 주소 문법 검사. 링크 접속은 하지 않습니다.
- agent_replay: 시간순 기록과 계획 비교. 반복 단계가 항상 오류인 것은 아닙니다. 명령을 재실행하지 않습니다.
- content_check: SRT 겹침, 시간, 글자 수와 초당 문자 수만 검사합니다. 영상과 음성은 분석하지 않습니다.
- tool_bench: 도구별 동일 과제 ID를 한 번씩 입력합니다. 외부 프로그램을 실행하거나 직접 재지 않습니다.
- agent_pack: 서버명과 허용된 실행기만 이전합니다. 경로, 인자와 환경변수는 제거합니다. 비활성 TOML 초안만 생성합니다.
- source_check: 제공한 발췌문에서 정규화한 부분 문자열을 찾습니다. 문맥과 숫자 경계를 직접 확인하세요. 사실 판정이 아닙니다.
- trend_gap: 같은 기준으로 정규화한 0~100 점수를 입력합니다. 양의 격차 × 양의 증가폭 ÷ 100. 예측이나 실시간 수집이 아닙니다.
- agent_cache: 동일 프로세스 안에서만 프로젝트·키·버전별 텍스트 보관. 128개, 최대 하루. CLI 종료나 창 새로고침으로 초기화됩니다.

본인 소유의 작은 비민감 자료로만 사용하세요. 프로젝트 구분은 접근통제가 아닙니다.
공유 서버로 열지 마세요. 연결한 AI 서비스에는 입력과 결과가 전달될 수 있습니다.
No third-party runtime packages. Run node test.mjs before use. For trusted local input only.
