---
title: "Jev 살펴보기: 글을 생성하는 대신 판단하는 AI"
description: "Jev의 질문 방식과 실제 호출 결과를 그림과 예제로 살펴봅니다."
publishedAt: 2026-12-08
category: "ai"
tags: ["ai", "jev", "openrouter", "api"]
draft: false
---

## 핵심 요약

Jev는 입력을 읽고 미리 정의한 질문에 대해 선택지, 확률, 점수 같은 구조화된 판단을 반환하는 모델입니다. 사용자는 평소처럼 텍스트를 입력하고, 프로그램이 질문 형식을 만들어 Jev에 전달합니다.[^typesafe]

## Jev는 어디에서 동작할까요?

![사용자 문의와 질문을 Jev에 전달하고 선택과 확률을 받아 서비스가 후속 처리하는 과정](/images/jev-decision-flow.svg)

*그림의 문의는 예시이며, 숫자는 아래에서 소개하는 실제 호출 결과입니다.*

예를 들어 고객은 **“결제했는데 무료 요금제로 표시됩니다”**라고 입력합니다. 서비스는 이 문장을 미리 정의한 질문과 함께 Jev에 전달하고, 반환된 결과를 이용해 담당 부서를 선택합니다.

| 구분 | 생성형 LLM | Jev |
| --- | --- | --- |
| 주로 얻는 결과 | 답변, 요약, 코드 | 선택, 확률, 점수 |
| 활용 예 | 문의에 대한 답변 작성 | 문의를 담당 팀으로 분류 |

생성형 LLM도 구조화된 출력을 만들 수 있습니다. Jev는 그중 **프로그램에서 사용할 판단**에 초점을 맞춥니다.[^typesafe]

## 질문은 매번 직접 작성해야 할까요?

아닙니다. 개발자가 질문을 한 번 정의하면, 프로그램이 들어오는 데이터를 바꿔 가며 재사용할 수 있습니다. OpenRouter에 보낼 때는 평가 대상인 `state`와 유형을 지정한 `questions`가 필요합니다.[^decisions]

| 질문 유형 | 질문 예 | 결과 |
| --- | --- | --- |
| `choice` | 결제·기술·계정 중 어느 팀이 처리하나요? | 선택지와 선택지별 확률 |
| `noul` | 환불을 요청하는 내용인가요? | 참일 가능성 |
| `score` | 장애가 얼마나 심각한가요? | 정의한 척도에 따른 점수 |
| `box` | 이미지에서 대상은 어디에 있나요? | 사각형 좌표 |

각 질문에 필요한 유형을 선택하면 됩니다. `box`는 이미지를 입력할 때 사용할 수 있습니다.[^typesafe]

### Jev Lab에서는 왜 일반 프롬프트를 입력할까요?

[Jev Lab: Prompt to questions](https://openrouter.ai/labs/jev/compile)는 자연어로 요구사항을 입력하는 예제입니다. 내부에서는 **Claude가 프롬프트를 Jev 질문으로 변환하고, Jev가 그 질문을 데이터에 적용**합니다.[^lab]

> 자연어 요구사항 → Claude가 질문으로 변환 → Jev가 데이터 판단 → 구조화된 결과

사용자는 자연어를 작성할 수 있지만, Jev에 전달되는 것은 변환된 질문입니다. 판단 기준이 고정되어 있다면 변환 단계를 매번 거치지 않고 질문을 재사용할 수 있습니다.

## OpenRouter에서 직접 호출해 보기

터미널에서 OpenRouter API 키가 `OPENROUTER_API_KEY` 환경 변수에 설정되어 있다고 가정합니다. 키는 소스 코드나 Git 저장소에 넣지 않습니다. Jev는 OpenRouter의 **Decisions API**로 호출합니다.[^decisions]

```bash
curl -sS https://openrouter.ai/api/alpha/decisions \
  -H "Authorization: Bearer $OPENROUTER_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "typesafe/jev-1.14",
    "state": "결제는 완료됐는데 관리자 화면에 무료 요금제로 표시됩니다.",
    "questions": {
      "team": {
        "type": "choice",
        "instructions": "어느 팀이 이 문의를 처리해야 하나요?",
        "criteria": {
          "billing": "결제, 청구, 환불 관련 문의",
          "technical": "서비스 오류, 장애, 기능 문제",
          "account": "로그인, 비밀번호, 계정 정보 문제",
          "other": "위 항목에 명확히 속하지 않는 문의"
        }
      }
    }
  }'
```

### 실제 호출 결과

2026년 12월 7일 위 요청을 실제로 호출했습니다. 다음은 응답 중 `answers.team`입니다.

```json
{
  "type": "choice",
  "choice": "billing",
  "probabilities": {
    "billing": 0.79,
    "technical": 0.21,
    "account": 0,
    "other": 0
  },
  "confidence": 0.72
}
```

Jev는 **결제 담당 팀**을 선택하면서 기술 문제일 가능성도 함께 반환했습니다. `confidence`는 선택지별 확률과 별도의 값입니다. 모델은 `typesafe/jev-1.14-20261014`, 사용량은 입력 402토큰·출력 45토큰, 비용은 0.000016884달러로 기록됐습니다. 응답과 가격은 호출 시점과 입력에 따라 달라질 수 있습니다.

## 사용할 때 기억할 점

- Jev의 결과가 항상 정답은 아닙니다. 실제 데이터로 품질을 확인하고, 애매한 결과는 사람이 검토하도록 설계해야 합니다.
- 정해진 규칙으로 계산할 수 있는 일은 일반 코드가 더 적합할 수 있습니다. 답변이나 요약을 작성해야 한다면 생성형 LLM을 함께 사용할 수 있습니다.
- Jev 1.14의 공식 안내는 텍스트와 이미지 입력을 지원하며, 오디오와 영상을 직접 입력하는 용도는 안내하지 않습니다.[^guide]
- 2026년 12월 7일 기준 OpenRouter의 Jev 1.14 가격은 입력 100만 토큰당 $0.042, 출력 $0입니다. 사용 전 [현재 가격](https://openrouter.ai/typesafe/jev-1.14)을 확인하세요.[^pricing]

[^typesafe]: [TypeSafe, Introduction](https://docs.typesafe.ai/introduction)
[^decisions]: [OpenRouter, Decisions API](https://openrouter.ai/docs/guides/features/decisions)
[^lab]: [OpenRouter, Jev Lab: Prompt to questions](https://openrouter.ai/labs/jev/compile)
[^guide]: [OpenRouter, What Is Jev?](https://openrouter.ai/blog/insights/what-is-jev/)
[^pricing]: [OpenRouter, Jev 1.14](https://openrouter.ai/typesafe/jev-1.14)
