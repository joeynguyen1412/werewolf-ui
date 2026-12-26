---
title: "AI dựng giao diện khác gì khi có Werewolf UI?"
description: "Mình cho 3 coding agent dựng đi dựng lại 4 màn hình, tổng cộng 108 lần, để xem có Werewolf UI thì code chúng viết ra khác đi chỗ nào."
date: 2026-12-15
updated: 2026-12-26
author: Joey Nguyen
tags: AXIS, benchmark, Agent Experience
cover: /blog/axis-benchmark/cover.webp
image: /blog/axis-benchmark/og.png
draft: false
---

<!--
Text from the Claude Doc "Bài blog AXIS viết lại có số liệu (preview)". Keep axis-benchmark.en.md in step: same
numbers, same sections. The numbers come from docs/axis/2026-12-12-baseline-beta9.md.
-->

Mình cho 3 coding agent dựng giao diện tổng cộng 108 lần, có Werewolf UI và không có, rồi chấm bằng AXIS. Cả ba cấu hình đều được 96/100.

Nếu chỉ nhìn điểm thì cài Werewolf hay không cũng như nhau. Khác là ở code. Với Tailwind thường, sau 36 lần chạy mình đếm được 718 chỗ hardcode màu, 2.502 class màu của Tailwind, 924 giá trị tùy ý và 5.690 lỗi lint. Khi có Werewolf kèm skill, MCP và một câu dặn agent tự chạy lint trước khi xong, cả bốn con số này về 0. Code của Antigravity còn ngắn đi 43%.

Đổi lại, agent nào cũng chạy lâu hơn, và chi phí chạy Claude Code tăng hơn gấp đôi.

## Vì sao mình đo

Mình là product designer, đợt này mình dùng AI agent để dựng giao diện nhiều hơn. Trước đây mình hay dùng các bộ UI library có sẵn (Radix, Ant Design, shadcn,...) để dựng UI trên Figma. Nhưng giờ workflow của mình thay đổi, mình dựng giao diện trực tiếp và ship code. AI agent làm rất nhanh, bám design system (về mặt thị giác) nhưng về mặt principle và consistency thì rất kém, khiến mình phải ngồi chỉnh lại cho khớp. Đó là lý do mình làm Werewolf UI.

Trên trang chủ mình có để một ví dụ, cùng một màn danh bạ mà một bên có Werewolf, một bên không:

```demo home-compare
Cùng một prompt, bên này là màn danh bạ AI tự làm, bên kia là màn đó khi có cài Werewolf. Bản AI tự làm thì gradient, glow và emoji khắp nơi, mỗi thẻ một mã hex, không có dark mode. Bản có Werewolf lấy hết màu từ token, nên bạn đổi theme hay bật dark mode là màu đổi theo. Đây là ví dụ minh họa trên trang chủ, không phải kết quả đo được.
```

Ví dụ này do mình tự chọn nên chưa nói lên được gì nhiều. Mình muốn thử trên nhiều màn hình, nhiều agent, chạy đi chạy lại rồi đếm xem có đúng vậy không.

## Mình đo thế nào

Mình dùng AXIS (Agent Experience Index Score), framework mã nguồn mở của Netlify để đo xem agent làm việc với một công cụ tốt đến đâu. Mình tự viết kịch bản và cấu hình cho Werewolf. Số liệu trong bài lấy từ lần đo ngày 12/12/2026, dùng AXIS 1.21.0 và Werewolf UI 0.1.0-beta.9.

Ba agent là Claude Code (`claude-sonnet-5-5`), Antigravity (`gemini-4-hydrogen-medium`) và Codex (`gpt-6.2-sol`), đều để effort ở `medium`. Mỗi CLI có thang effort riêng nên ba mức này chỉ gần bằng nhau thôi.

Mỗi agent phải dựng 4 màn hình: form đăng nhập, bảng có bộ lọc, trang cài đặt và dashboard dạng thẻ. Mỗi màn hình dựng 3 lần cho từng cấu hình dưới đây.

- **A:** Tailwind thường, không có Werewolf.
- **B:** cài Werewolf UI (token, CSS và CLI), không có skill, MCP hay `AGENTS.md`.
- **C:** như B, thêm skill `werewolf-design`, MCP server của Werewolf và một câu trong prompt dặn agent chạy `npx werewolf-ui lint --fix` trước khi xong.

Cộng lại là 108 lần. Mình cho chạy song song 4 lần một lúc, mỗi lần tối đa 10 phút và 3 triệu token. 107 lần chạy xong, còn một lần Codex dựng dashboard ở C thì quá giờ nên bị dừng.

Điểm AXIS là do các agent chấm chéo, không agent nào được chấm bài của chính nó. Antigravity chấm Claude Code và Codex, Claude Code chấm Antigravity.

Còn code có bám design system hay không thì mình viết script để đếm, dùng luôn linter của Werewolf, không tốn token LLM nào. Tức là phần này mình tự chấm sản phẩm của mình, bằng công cụ cũng của mình. Script nằm trong [thư mục axis](https://github.com/joeynguyen1412/werewolf-ui/tree/main/axis), bạn vào xem được mình đếm kiểu gì.

Chỉ ở C agent mới được dặn chạy `lint --fix`, vì bình thường mình dùng Werewolf như vậy. Nên số 0 ở cột lỗi lint là sau khi agent đã tự sửa, lúc mới viết xong có thể vẫn còn lỗi.

## Kết quả chung

| Cấu hình | Điểm AXIS | Màu hardcode | Class màu của Tailwind | Giá trị tùy ý | Inline style | Lỗi lint | Số lần chạy xong |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A. Tailwind thường | 96 | 718 | 2.502 | 924 | 13 | 5.690 | 36 |
| B. Werewolf, không có skill và MCP | 96 | 29 | 0 | 38 | 7 | 199 | 36 |
| C. Werewolf, có skill, MCP và `lint --fix` | 96 | 0 | 0 | 0 | 2 | 0 | 35 |

Màu hardcode là mã hex hoặc hàm màu như `rgb()` viết thẳng vào code. Class màu của Tailwind là kiểu `bg-slate-100`, lấy màu từ bảng màu có sẵn của Tailwind. Giá trị tùy ý là kiểu `p-[13px]`, còn inline style là `style={{...}}`.

Lỗi lint từ 5.690 xuống 0 mà điểm AXIS vẫn đứng yên, vì AXIS không chấm chuyện đó.

## Điểm AXIS theo từng agent

[AXIS chấm bốn phần](https://axis.run/scoring): Goal Achievement chiếm 40%, còn Environment, Service và Agent mỗi phần 20%. Goal Achievement xem màn hình có đủ chức năng, đúng bố cục và đạt yêu cầu accessibility không. Màu lấy từ token hay hardcode thì không ảnh hưởng trực tiếp tới điểm này.

Đây là điểm trung bình của từng agent trên 4 màn hình:

| Cấu hình | Công cụ | AXIS | Goal | Environment | Service | Agent |
| --- | --- | --- | --- | --- | --- | --- |
| A | Claude Code | 97,8 | 99,3 | 95,3 | 100,0 | 96,0 |
| A | Antigravity | 94,3 | 88,3 | 100,0 | 100,0 | 94,5 |
| A | Codex | 94,8 | 96,0 | 90,8 | 98,8 | 92,8 |
| B | Claude Code | 97,5 | 99,3 | 93,5 | 100,0 | 94,5 |
| B | Antigravity | 93,5 | 89,0 | 100,0 | 96,3 | 92,8 |
| B | Codex | 97,0 | 100,0 | 92,5 | 100,0 | 93,0 |
| C | Claude Code | 96,8 | 99,5 | 93,5 | 95,5 | 95,0 |
| C | Antigravity | 94,3 | 91,5 | 100,0 | 97,0 | 91,3 |
| C | Codex | 96,0 | 100,0 | 91,8 | 95,8 | 93,0 |

Ở cấu hình nào Claude Code cũng cao nhất và Antigravity thấp nhất. Nhìn chung, đổi agent làm điểm lệch nhiều hơn đổi cấu hình.

Về Goal Achievement, Antigravity tăng từ 88,3 ở A lên 91,5 ở C, Codex từ 96,0 ở A lên 100 ở cả B và C. Claude Code gần kịch điểm ngay từ đầu, ở đâu cũng từ 99,3 đến 99,5.

Service thì ngược lại, ở C điểm của Claude Code giảm còn 95,5 và Codex còn 95,8. Mình chưa rõ vì sao. Mỗi màn hình mới chạy 3 lần nên với mấy chênh lệch nhỏ như vậy, mình chưa dám kết luận gì.

## Điểm trung vị theo từng màn hình

Mỗi ô là điểm nằm giữa trong 3 lần chạy (trung vị), trong ngoặc là điểm thấp nhất và cao nhất. Riêng dashboard của Codex ở C chỉ có 2 lần chạy xong, cả hai đều được 96.

| Màn hình | Agent | A | B | C |
| --- | --- | --- | --- | --- |
| Dashboard dạng thẻ | Claude Code | 98 (97-98) | 98 (97-98) | 96 (96-97) |
| Dashboard dạng thẻ | Antigravity | 94 (94-96) | 94 (92-95) | 94 (93-95) |
| Dashboard dạng thẻ | Codex | 96 (96-97) | 97 (94-97) | 96 (96-96), 2/3 lần |
| Bảng có bộ lọc | Claude Code | 98 (98-98) | 98 (97-98) | 97 (96-97) |
| Bảng có bộ lọc | Antigravity | 95 (95-96) | 94 (93-95) | 94 (94-96) |
| Bảng có bộ lọc | Codex | 95 (76-96) | 97 (97-97) | 96 (95-96) |
| Form đăng nhập | Claude Code | 98 (98-98) | 96 (96-97) | 97 (96-98) |
| Form đăng nhập | Antigravity | 96 (95-96) | 93 (92-96) | 96 (94-96) |
| Form đăng nhập | Codex | 94 (93-95) | 97 (97-97) | 96 (96-97) |
| Trang cài đặt | Claude Code | 97 (97-97) | 98 (98-98) | 97 (97-98) |
| Trang cài đặt | Antigravity | 92 (91-95) | 93 (93-94) | 93 (93-93) |
| Trang cài đặt | Codex | 94 (92-95) | 97 (97-97) | 96 (96-97) |

Đa số chỉ chênh nhau vài điểm. Lệch nhất là lúc Codex dựng bảng có bộ lọc ở A, hai lần được 95 và 96, lần còn lại tụt xuống 76. Sang B và C, điểm của Codex trên mỗi màn hình chỉ xê dịch tối đa 3 điểm.

## Code của từng agent

| Cấu hình | Agent | Màu hardcode | Class màu của Tailwind | Giá trị tùy ý | Inline style | Lỗi lint |
| --- | --- | --- | --- | --- | --- | --- |
| A | Claude Code | 12 | 650 | 3 | 3 | 1.156 |
| A | Antigravity | 30 | 1.640 | 9 | 0 | 2.831 |
| A | Codex | 676 | 212 | 912 | 10 | 1.703 |
| B | Claude Code | 0 | 0 | 2 | 1 | 0 |
| B | Antigravity | 12 | 0 | 1 | 0 | 0 |
| B | Codex | 17 | 0 | 35 | 6 | 199 |
| C | Claude Code | 0 | 0 | 0 | 0 | 0 |
| C | Antigravity | 0 | 0 | 0 | 0 | 0 |
| C | Codex | 0 | 0 | 0 | 2 | 0 |

Ở A, mỗi agent có một tật riêng. Codex hay hardcode màu, chiếm 676 trong 718 chỗ, kèm 912 giá trị tùy ý. Antigravity dùng class màu của Tailwind nhiều nhất, tới 1.640 lần. Claude Code ít lỗi lint nhất mà vẫn còn 1.156 lỗi và 650 class màu.

Sang B, mới cài Werewolf thôi mà cả ba đã không dùng class màu của Tailwind nữa. Nhưng Codex vẫn để lại 17 chỗ hardcode màu, 35 giá trị tùy ý, và cả 199 lỗi lint ở B đều là của nó. Đến C chỉ còn 2 inline style, nằm trong cùng một bản dashboard của Codex.

Mình gộp mấy con số trên thành một điểm code sạch, thang 100. Qua được `tsc --noEmit` là 25 điểm, qua được `vite build` là 25 điểm, còn 50 điểm cho phần style, cứ có lỗi là trừ dần. Cả 107 lần chạy xong đều qua `tsc` và `vite build`, nên điểm chỉ khác nhau ở phần style.

Bảng này là trung bình mỗi lần chạy:

| Cấu hình | Agent | Điểm code sạch | Số component Werewolf | Số dòng code |
| --- | --- | --- | --- | --- |
| A | Claude Code | 50,0 | 0 | 312 |
| A | Antigravity | 50,0 | 0 | 840 |
| A | Codex | 50,0 | 0 | 374 |
| B | Claude Code | 99,6 | 6,8 | 252 |
| B | Antigravity | 96,9 | 8,8 | 577 |
| B | Codex | 80,7 | 6,6 | 440 |
| C | Claude Code | 100,0 | 8,2 | 211 |
| C | Antigravity | 100,0 | 8,8 | 479 |
| C | Codex | 99,5 | 8,9 | 314 |

Tính chung cả ba agent, điểm code sạch là 50,0 ở A, 92,4 ở B và 99,8 ở C. Ở C có 34 trong 35 lần được tròn 100. Số component Werewolf mỗi lần chạy cũng tăng, từ trung bình 7,4 ở B lên 8,6 ở C.

So A với C thì agent nào cũng viết ít code hơn. Antigravity từ 840 dòng còn 479 (giảm 43%), Claude Code từ 312 còn 211 (giảm 32%), Codex từ 374 còn 314 (giảm 16%).

Mình đoán phần lớn là nhờ agent lấy component có sẵn ra dùng thay vì tự viết lại từ đầu, nhưng mình chưa tách riêng để kiểm. Ở B, Codex cũng dùng component của Werewolf mà viết tới 440 dòng, dài hơn cả lúc dùng Tailwind thường.

## Chậm hơn và tốn kém hơn

Có Werewolf thì agent nào cũng chạy lâu hơn. Đây là thời gian trung bình của những lần chạy xong:

| Agent | A | B | C |
| --- | --- | --- | --- |
| Claude Code | 35,9 giây | 66,9 giây | 56,8 giây |
| Antigravity | 54,3 giây | 91,7 giây | 90,7 giây |
| Codex | 259,4 giây | 289,1 giây | 307,9 giây |

Chạy hết cả bộ thì A mất khoảng 23 phút, B 30 phút và C 33 phút.

Về chi phí, 12 lần chạy Claude Code tốn 1,62 USD ở A, 2,81 USD ở B và 3,45 USD ở C, tức là C hơn gấp đôi A. Antigravity và Codex thì mình đăng nhập bằng tài khoản nên AXIS không ghi được chi phí, muốn biết phải chạy lại bằng API key.

Mình chưa đo riêng nên chưa biết phần tăng thêm đến từ đâu. Việc agent phải đọc skill và dữ liệu MCP chắc có góp vào, nhưng ở B chưa có hai thứ này mà agent đã chậm và tốn hơn A rồi.

## Những gì mình chưa đo được

Mỗi màn hình mình chỉ chạy 3 lần, đủ để thấy xu hướng chứ chưa chắc chắn được. Ví dụ lần Codex tụt xuống 76 điểm, phải chạy thêm vài chục lần nữa mới biết là xui hay nó hay bị vậy.

Ở C mình thêm skill, MCP và câu dặn chạy `lint --fix` cùng một lúc, nên không biết riêng từng thứ giúp được bao nhiêu. Có khi chỉ cần `lint --fix` là 199 lỗi của Codex ở B đã hết, không cần tới skill.

Phần code mình mới chấm bằng linter và script, chưa nhờ agent nào đọc hết rồi đánh giá. Bài này cũng chưa có số token của từng lần chạy và chi phí của Antigravity với Codex. Còn Werewolf thì mình đo trên bản 0.1.0-beta.9, chưa chạy lại với bản mới nhất.

Mình cũng chưa đo phần agent tự thao tác trên giao diện, tức là bấm nút, điền form, đọc trạng thái màn hình qua Agent Bridge. Khi nào có số mình sẽ viết bài riêng.

## Nếu bạn muốn tự kiểm chứng

Kịch bản và cấu hình có sẵn trong [thư mục axis](https://github.com/joeynguyen1412/werewolf-ui/tree/main/axis), còn AXIS thì bạn xem ở [axis.run](https://axis.run). Lúc chạy mình vướng ba chỗ khá mất thời gian, ghi lại đây để bạn khỏi gặp:

- **Đổi phiên bản Werewolf:** nhớ xóa `axis/.axis/npm-cache` trước khi chạy, không thì npm vẫn dùng cache cũ rồi báo không tìm thấy bản mới.
- **Đăng nhập Claude Code:** đăng nhập lại ngay trước khi chạy. Nếu phiên cũ đã hết hạn, lần chạy đầu sẽ dùng mất refresh token, mà token này chỉ dùng được một lần nên các lần sau không đăng nhập được nữa. Chạy bằng API key thì không bị.
- **Hạn mức 5 giờ:** mình chạy liền một mạch nên đến C thì hết hạn mức của cả Claude Pro lẫn ChatGPT, phải chờ sang khung 5 giờ tiếp theo mới chạy tiếp được.

Số liệu có trong [results.json](/blog/axis-benchmark/results.json). [Nhật ký chạy benchmark](https://github.com/joeynguyen1412/werewolf-ui/blob/main/docs/axis/2026-12-12-baseline-beta9.md) thì ghi kỹ hơn, có cả những lần gặp lỗi. Báo cáo gốc của từng lần chạy chỉ nằm trên máy mình. Nếu bạn chạy ra số khác, mình rất muốn biết.

Nếu dự án của bạn đang dùng React 19 và Tailwind CSS v4 thì chạy `npx werewolf-ui init` là thử được Werewolf. Lệnh này cài luôn cả skill `werewolf-design`.
