---
title: "Benchmark 108 lần với 3 coding agent: Werewolf UI tác động thế nào đến cách agents viết UI"
description: "Điểm AXIS không đổi, nhưng khi có Werewolf UI cùng skill và MCP, agent không hardcode một mã màu nào và viết code ngắn hơn tới 43%."
date: 2026-12-15
author: Joey Nguyen
tags: AXIS, benchmark, Agent Experience
cover: /blog/axis-benchmark/cover.webp
image: /blog/axis-benchmark/og.png
draft: false
---

<!--
Text from the Claude Doc "Bài blog 1: Kết quả AXIS (bản tiếng Việt)". Keep axis-benchmark.en.md in step: same
numbers, same sections.
-->

Điểm tổng thì không đổi. Cả ba cách mình thử đều được 96/100. Cái thay đổi là code: khi có Werewolf UI cùng skill và MCP, agent không hardcode một mã màu nào trong 35/36 lần chạy, và code ngắn hơn tới 43%. Đổi lại, agent suy luận lâu hơn và tốn token hơn.

Đây là nghiên cứu của mình về việc đo thế nào, ra kết quả gì, và những gì lần đo này chưa trả lời được.

## Vì sao mình đo

Mình là product designer. Werewolf UI ra đời vì mình chán cảnh nhờ agent dựng thêm một màn hình là nó tự chọn một màu xám mới, một khoảng cách mới, một cỡ chữ mới.

Phần so sánh trên trang chủ cho thấy chuyện đó trông ra sao. Đó là ví dụ minh họa; lần đo này là để xem nó có đúng khi đếm bằng số không.

```demo home-compare
Cùng một prompt, khác hẳn kết quả: một màn danh bạ AI tự làm, đặt cạnh cùng màn đó khi có cài Werewolf. Bản AI tự làm có gradient, glow và emoji khắp nơi, mỗi thẻ một mã hex, không có dark mode. Bản có Werewolf dùng token cho mọi màu, nên theo theme và dark mode của bạn. Đây là ví dụ minh họa trên trang chủ, không phải kết quả đo được.
```

## Mình đo thế nào

AXIS (Agent Experience Index Score) là framework mã nguồn mở của Netlify để đo agent làm việc với một công cụ tốt đến đâu. Mình viết bộ kịch bản và cấu hình cho Werewolf để chạy trên đó. Lần chạy ngày 12/12/2026 dùng Werewolf UI 0.1.0-beta.9 và gồm:

- **3 agent:** Claude Code chạy `claude-sonnet-5-5`, Antigravity chạy `gemini-4-hydrogen-medium`, Codex chạy `gpt-6.2-sol`. Cả ba đều để effort ở medium, nhưng mỗi CLI có thang effort riêng, nên ba mức này gần nhau chứ không bằng hẳn.
- **4 màn hình:** form đăng nhập, bảng có bộ lọc, trang cài đặt và dashboard dạng thẻ, mỗi màn hình chạy 3 lần cho mỗi agent.
- **3 cấu hình**, cả ba dùng đúng các model và mức effort ở trên, chỉ khác phần Werewolf:

- **A:** Tailwind thường, không có Werewolf.
- **B:** có Werewolf UI nhưng không có skill và MCP.
- **C:** có Werewolf UI, skill, MCP, và prompt dặn agent chạy `werewolf-ui lint --fix` trước khi xong.

Tổng cộng 108 lần chạy. 107 lần chạy xong; một lần của GPT ở cấu hình C chạy quá 10 phút nên bị dừng.

Luật là: điểm tổng do AXIS chấm, và agent chấm không được phép chấm bài của chính nó: Antigravity chấm Claude Code và GPT, còn Claude Code chấm Antigravity. Nhưng màu viết cứng và lỗi lint thì do script đo mình viết đếm bằng chính linter của Werewolf. Phần đó là người làm sản phẩm tự chấm bằng công cụ của mình; toàn bộ mã đo nằm trong [thư mục axis của repo](https://github.com/joeynguyen1412/werewolf-ui/tree/main/axis).

Cấu hình C dặn agent tự chạy `lint --fix`, nên con số 0 bên dưới có được là vì agent được bảo tự sửa. Mình thấy vậy vẫn công bằng, vì đó đúng là cách Werewolf được dùng, nhưng bạn nên biết trước khi đọc bảng.

## Kết quả

| Cấu hình | Điểm tổng AXIS | Màu viết cứng | Lỗi lint | Số lần chạy |
| --- | --- | --- | --- | --- |
| A: Tailwind thường | 96 | 718 | 5.690 | 36 |
| B: Werewolf, không skill và MCP | 96 | 29 | 199 | 36 |
| C: Werewolf, có skill và MCP | 96 | 0 | 0 | 35 |

Điểm tổng bằng nhau ở cả ba. Nghĩa là Werewolf không làm agent dựng màn hình đạt hơn theo cách AXIS chấm. Điểm tổng của AXIS gộp bốn phần: Goal Achievement, Environment, Service và Agent. Goal Achievement chiếm 40% điểm, ba phần còn lại mỗi phần 20%. Netlify giải thích chi tiết ở [trang cách AXIS chấm điểm](https://axis.run/scoring). Phần Goal Achievement chấm màn hình có đủ chức năng, có đạt accessibility và đúng bố cục yêu cầu không, chứ không chấm việc có dùng token của Werewolf hay không. Nếu bạn chỉ cần màn hình chạy được, Tailwind thường cũng làm được.

Khác biệt nằm ở chỗ code có bám design system hay không. Với Tailwind thường, 36 lần chạy để lại 718 mã màu viết cứng và 5.690 lỗi lint. Có Werewolf nhưng thiếu skill, con số còn 29 và 199, và cả 199 lỗi lint đều của GPT. Có đủ skill và MCP thì cả hai về 0, trên cả ba agent.

So với Tailwind thường, code ở cấu hình C cũng ngắn hơn. Trung bình mỗi lần chạy, Claude viết 211 dòng thay vì 312, ít hơn 32%. Gemini 479 thay vì 840, ít hơn 43%. GPT 314 thay vì 374, ít hơn 16%. Mình đoán phần lớn là vì agent dùng component có sẵn thay vì tự dựng lại từ đầu, nhưng mình chưa tách riêng để kiểm. Riêng ở cấu hình B, khi chưa có skill, GPT lại viết dài hơn cả Tailwind thường: 440 dòng.

## Đánh đổi là gì?

Bám design system thì tốn token hơn. Với Claude Code, 12 lần chạy ở cấu hình A tốn 1,62 USD, cấu hình B 2,81 USD, cấu hình C 3,45 USD, tức hơn gấp đôi. Mỗi lần chạy trung bình mất 35,9 giây ở A, 66,9 giây ở B và 56,8 giây ở C. Gemini và GPT mình chạy bằng tài khoản đăng nhập nên AXIS không ghi được chi phí; muốn có số đó thì phải chạy lại bằng API key.

Mình nghĩ phần lớn chi phí thêm đến từ skill và dữ liệu MCP gửi cho agent.

## Lần đo này chưa nói được gì

Mỗi cặp agent và cấu hình chỉ chạy 3 lần cho mỗi màn hình. Đủ để thấy hướng, chưa đủ để chắc chắn.

Mình chưa đo phần agent thao tác giao diện, tức là agent bấm, điền, đọc trạng thái màn hình qua agent bridge. Đó là nửa còn lại của agent experience, và mình sẽ viết riêng khi có số.

Thiếu skill thì GPT vẫn để lại lỗi. Người cài component mà bỏ qua phần skill sẽ mất phần lớn lợi ích ở trên. Mình sẽ sửa để `init` tự cài luôn skill trong một bản cập nhật tới.

## Tự chạy lại

Mọi thứ để chạy lại nằm trong [thư mục axis của repo](https://github.com/joeynguyen1412/werewolf-ui/tree/main/axis), còn bản thân AXIS ở [axis.run](https://axis.run). Nếu bạn chạy ra số khác, mình rất muốn biết.

Số liệu của lần đo này nằm trong [results.json](/blog/axis-benchmark/results.json): điểm và điểm thành phần theo từng agent và cấu hình, số đếm màu viết cứng, lỗi lint, số dòng, và median của từng màn hình. Bản ghi đầy đủ, kể cả những trục trặc lúc chạy, ở [docs/axis trong repo](https://github.com/joeynguyen1412/werewolf-ui/blob/main/docs/axis/2026-12-12-baseline-beta9.md). Report gốc của từng lần chạy chỉ nằm trên máy chạy benchmark, nên không có trong repo.

Còn nếu muốn thử Werewolf trên dự án của bạn: `npx werewolf-ui init`. Cần React 19 và Tailwind CSS v4.
