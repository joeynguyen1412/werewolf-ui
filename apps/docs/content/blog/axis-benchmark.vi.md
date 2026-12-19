---
title: "Benchmark 108 lần với 3 coding agent: Werewolf UI tác động thế nào đến cách agents viết UI"
description: "Điểm AXIS đứng yên ở 96, nhưng khi có Werewolf UI cùng skill và MCP, agent không để lại mã màu viết cứng, class màu Tailwind hay giá trị tùy ý nào, và code ngắn hơn tới 43%."
date: 2026-12-15
updated: 2026-12-19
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

Điểm tổng thì không đổi. Cả ba cách mình thử đều được 96/100. Cái thay đổi là code. Với Tailwind thường, 36 lần chạy để lại 718 mã màu viết cứng, 2.502 class màu của Tailwind, 924 giá trị tùy ý và 5.690 lỗi lint. Khi có Werewolf UI cùng skill và MCP, cả bốn con số đều về 0, và code ngắn hơn tới 43%. Đổi lại, agent chạy lâu hơn và với Claude Code thì tốn gấp đôi tiền.

Đây là nghiên cứu của mình về việc đo thế nào, ra kết quả gì, và những gì lần đo này chưa trả lời được.

## Vì sao mình đo

Mình là product designer. Werewolf UI ra đời vì mình chán cảnh nhờ agent dựng thêm một màn hình là nó tự chọn một màu xám mới, một khoảng cách mới, một cỡ chữ mới.

Phần so sánh trên trang chủ cho thấy chuyện đó trông ra sao. Đó là ví dụ minh họa; lần đo này là để xem nó có đúng khi đếm bằng số không.

```demo home-compare
Cùng một prompt, khác hẳn kết quả: một màn danh bạ AI tự làm, đặt cạnh cùng màn đó khi có cài Werewolf. Bản AI tự làm có gradient, glow và emoji khắp nơi, mỗi thẻ một mã hex, không có dark mode. Bản có Werewolf dùng token cho mọi màu, nên theo theme và dark mode của bạn. Đây là ví dụ minh họa trên trang chủ, không phải kết quả đo được.
```

## Mình đo thế nào

AXIS (Agent Experience Index Score) là framework mã nguồn mở của Netlify để đo agent làm việc với một công cụ tốt đến đâu. Mình viết bộ kịch bản và cấu hình cho Werewolf để chạy trên AXIS 1.21.0. Lần chạy ngày 12/12/2026 dùng Werewolf UI 0.1.0-beta.9 và gồm:

- **3 agent:** Claude Code chạy `claude-sonnet-5-5`, Antigravity chạy `gemini-4-hydrogen-medium`, Codex chạy `gpt-6.2-sol`. Cả ba đều để effort ở medium, nhưng mỗi CLI có thang effort riêng, nên ba mức này gần nhau chứ không bằng hẳn.
- **4 màn hình:** form đăng nhập, bảng có bộ lọc, trang cài đặt và dashboard dạng thẻ. Mỗi màn hình chạy 3 lần cho mỗi agent.
- **Giới hạn mỗi lần chạy:** 10 phút và 3 triệu token, chạy song song 4 lần một lúc.
- **3 cấu hình**, cả ba dùng đúng các model và mức effort ở trên, chỉ khác phần Werewolf:
  - **A:** Tailwind thường, không có Werewolf.
  - **B:** có Werewolf UI (token, CSS và CLI) nhưng không có skill, MCP hay AGENTS.md.
  - **C:** như B, thêm skill werewolf-design, MCP server, và prompt dặn agent chạy `werewolf-ui lint --fix` trước khi xong.

Tổng cộng 108 lần chạy. 107 lần chạy xong; một lần của Codex ở cấu hình C, màn dashboard, chạy quá 10 phút nên bị dừng.

Luật là: điểm tổng do AXIS chấm, và agent không được chấm bài của chính nó. Antigravity chấm Claude Code và Codex, còn Claude Code chấm Antigravity. Phần độ bám design system thì do script đo mình viết đếm bằng chính linter của Werewolf, không dùng token LLM nào. Phần đó là người làm sản phẩm tự chấm bằng công cụ của mình; toàn bộ mã đo nằm trong [thư mục axis của repo](https://github.com/joeynguyen1412/werewolf-ui/tree/main/axis).

Cấu hình C dặn agent tự chạy `lint --fix`, nên các con số 0 bên dưới có được là vì agent được bảo tự sửa. Mình thấy vậy vẫn công bằng, vì đó đúng là cách Werewolf được dùng, nhưng bạn nên biết trước khi đọc bảng.

## Kết quả tổng

| Cấu hình | Điểm AXIS | Màu viết cứng | Class màu Tailwind | Giá trị tùy ý | Inline style | Lỗi lint | Số lần chạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A: Tailwind thường | 96 | 718 | 2.502 | 924 | 13 | 5.690 | 36 |
| B: Werewolf, không skill và MCP | 96 | 29 | 0 | 38 | 7 | 199 | 36 |
| C: Werewolf, có skill và MCP | 96 | 0 | 0 | 0 | 2 | 0 | 35 |

Màu viết cứng là mã hex hoặc hàm màu như `rgb()` viết thẳng vào code. Class màu Tailwind là class kiểu `bg-slate-100`, lấy màu từ bảng màu của Tailwind thay vì từ token. Giá trị tùy ý là class kiểu `p-[13px]`. Inline style là thuộc tính `style={{...}}`.

Điểm tổng bằng nhau ở cả ba. Nghĩa là Werewolf không làm agent dựng màn hình đạt hơn theo cách AXIS chấm. Khác biệt nằm hết ở chỗ code có bám design system hay không.

## Điểm AXIS theo từng agent

Điểm tổng của AXIS gộp bốn phần: Goal Achievement chiếm 40%, còn Environment, Service và Agent mỗi phần 20%. Netlify giải thích chi tiết ở [trang cách AXIS chấm điểm](https://axis.run/scoring). Phần Goal Achievement chấm màn hình có đủ chức năng, có đạt accessibility và đúng bố cục yêu cầu không, chứ không chấm việc có dùng token của Werewolf hay không.

Điểm trung bình của 4 màn hình, mỗi agent:

| Cấu hình | Agent | AXIS | Goal | Environment | Service | Agent |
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

Có vài điểm đáng để ý, dù với 3 lần chạy mỗi màn hình thì chưa nên đọc quá nhiều:

- Goal Achievement của Antigravity tăng từ 88,3 ở A lên 91,5 ở C. Của Codex tăng từ 96,0 lên 100 ở cả B và C. Claude Code thì gần như chạm trần từ đầu, khoảng 99,3 đến 99,5.
- Service của Claude Code và Codex giảm ở cấu hình C, còn 95,5 và 95,8. Mình chưa tìm hiểu vì sao.
- Chênh lệch giữa các agent lớn hơn chênh lệch giữa các cấu hình. Claude Code luôn cao nhất, Antigravity luôn thấp nhất.

## Median của từng màn hình

Mỗi ô là median của 3 lần chạy, trong ngoặc là thấp nhất và cao nhất:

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

Hầu hết các ô chỉ dao động vài điểm. Ngoại lệ là bảng có bộ lọc của Codex ở cấu hình A: một lần chỉ được 76, hai lần kia 95 và 96. Ở cấu hình B và C, điểm của Codex trên mỗi màn hình dao động không quá 3 điểm.

## Độ bám design system theo từng agent

| Cấu hình | Agent | Màu viết cứng | Class màu Tailwind | Giá trị tùy ý | Inline style | Lỗi lint |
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

Mỗi agent "trượt" theo một kiểu riêng khi không có design system. Codex viết cứng mã màu nhiều nhất: 676 trong tổng 718 mã ở cấu hình A, kèm 912 giá trị tùy ý. Antigravity thì dùng class màu của Tailwind nhiều nhất, 1.640 class. Claude Code ít lỗi nhất nhưng vẫn để lại 650 class màu và 1.156 lỗi lint.

Chỉ cần cài Werewolf, class màu Tailwind về 0 ở cả ba agent. Nhưng thiếu skill thì Codex vẫn để lại 17 mã màu, 35 giá trị tùy ý và toàn bộ 199 lỗi lint của cấu hình B. Có đủ skill và MCP thì chỉ còn 2 inline style, cả hai trong cùng một lần chạy dashboard của Codex.

Mình gộp các con số trên thành một điểm "vệ sinh code" từ 0 đến 100: 25 điểm nếu qua `tsc --noEmit`, 25 điểm nếu qua `vite build`, và 50 điểm cho phần style, trừ dần theo số lỗi đếm được. Mọi lần chạy có code đều qua cả `tsc` và `vite build`, nên khác biệt chỉ nằm ở phần style.

| Cấu hình | Agent | Điểm vệ sinh code | Component Werewolf mỗi lần chạy | Số dòng code mỗi lần chạy |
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

Tính chung, điểm vệ sinh code trung bình là 50,0 ở A, 92,4 ở B và 99,8 ở C. Ở cấu hình C, 34 trên 35 lần chạy được 100 điểm.

Khi có skill và MCP, agent dùng nhiều component của Werewolf hơn: trung bình 7,4 component mỗi lần chạy ở B, lên 8,6 ở C. Code cũng ngắn hơn so với Tailwind thường: Claude Code viết 211 dòng thay vì 312, ít hơn 32%. Antigravity 479 thay vì 840, ít hơn 43%. Codex 314 thay vì 374, ít hơn 16%. Mình đoán phần lớn là vì agent dùng component có sẵn thay vì tự dựng lại từ đầu, nhưng mình chưa tách riêng để kiểm. Riêng ở cấu hình B, khi chưa có skill, Codex lại viết dài hơn cả Tailwind thường: 440 dòng.

## Đánh đổi là gì?

Bám design system thì chậm hơn và tốn hơn.

| Agent | Thời gian trung bình mỗi lần chạy, A | B | C |
| --- | --- | --- | --- |
| Claude Code | 35,9 giây | 66,9 giây | 56,8 giây |
| Antigravity | 54,3 giây | 91,7 giây | 90,7 giây |
| Codex | 259,4 giây | 289,1 giây | 307,9 giây |

Với Claude Code, 12 lần chạy ở cấu hình A tốn 1,62 USD, cấu hình B 2,81 USD, cấu hình C 3,45 USD, tức hơn gấp đôi. Antigravity và Codex mình chạy bằng tài khoản đăng nhập nên AXIS không ghi được chi phí; muốn có số đó thì phải chạy lại bằng API key.

Mình nghĩ phần lớn thời gian và chi phí thêm đến từ skill và dữ liệu MCP gửi cho agent. Cả bộ chạy của một cấu hình mất khoảng 23 phút ở A, 30 phút ở B và 33 phút ở C.

## Lần đo này chưa nói được gì

Mỗi cặp agent và cấu hình chỉ chạy 3 lần cho mỗi màn hình. Đủ để thấy hướng, chưa đủ để chắc chắn.

Mình mới chấm code bằng linter và script đếm, chưa cho một agent đọc và chấm toàn bộ code.

Mình chưa có số token của từng lần chạy trong bài này, và chưa có chi phí của Antigravity và Codex.

Mình chưa đo phần agent thao tác giao diện, tức là agent bấm, điền, đọc trạng thái màn hình qua agent bridge. Đó là nửa còn lại của agent experience, và mình sẽ viết riêng khi có số.

Lần đo dùng bản 0.1.0-beta.9. Bản 0.1.0 ra sau đó, mình chưa đo lại.

Thiếu skill thì Codex vẫn để lại lỗi. Người cài component mà bỏ qua phần skill sẽ mất phần lớn lợi ích ở trên. Mình sẽ sửa để `init` tự cài luôn skill trong một bản cập nhật tới.

## Tự chạy lại

Mọi thứ để chạy lại nằm trong [thư mục axis của repo](https://github.com/joeynguyen1412/werewolf-ui/tree/main/axis), còn bản thân AXIS ở [axis.run](https://axis.run). Nếu bạn chạy ra số khác, mình rất muốn biết.

Ba chuyện mình gặp lúc chạy, để bạn đỡ mất thời gian:

- **Đổi phiên bản Werewolf:** xóa `axis/.axis/npm-cache` trước khi chạy, không thì npm báo không tìm thấy phiên bản mới.
- **Đăng nhập Claude Code:** đăng nhập lại ngay trước khi chạy. Nếu phiên đăng nhập đã hết hạn từ trước, lần chạy đầu tiên dùng hết token làm mới và các lần sau báo lỗi đăng nhập. Chạy bằng API key thì không gặp.
- **Hạn mức 5 giờ:** chạy liền cả ba cấu hình thì hết hạn mức 5 giờ của gói Claude Pro và ChatGPT. Mình phải chờ hạn mức làm mới rồi mới chạy cấu hình C.

Số liệu của lần đo này nằm trong [results.json](/blog/axis-benchmark/results.json). Bản ghi đầy đủ, kể cả những trục trặc lúc chạy, ở [docs/axis trong repo](https://github.com/joeynguyen1412/werewolf-ui/blob/main/docs/axis/2026-12-12-baseline-beta9.md). Report gốc của từng lần chạy chỉ nằm trên máy chạy benchmark, nên không có trong repo.

Còn nếu muốn thử Werewolf trên dự án của bạn: `npx werewolf-ui init`. Cần React 19 và Tailwind CSS v4.
