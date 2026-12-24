---
title: "AI dựng giao diện khác gì khi có Werewolf UI?"
description: "Mình cho 3 AI agent dựng đi dựng lại 4 màn hình để xem Werewolf UI có giúp chúng dùng màu sắc và khoảng cách nhất quán hơn không."
date: 2026-12-15
updated: 2026-12-24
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

Sau 108 lần chạy, mình nhận được ba con số giống hệt nhau. Chỉ dùng Tailwind, AXIS chấm 96/100. Cài thêm Werewolf UI, vẫn 96. Thêm cả skill và MCP, cũng 96.

Nếu chỉ nhìn điểm, chắc mình đã nghĩ cài Werewolf cũng chẳng khác gì. Nhưng đọc code thì lại là chuyện khác.

Trong 36 lần chỉ dùng Tailwind, ba agent ghi thẳng mã màu vào code 718 lần, dùng 2.502 class màu của Tailwind và 924 giá trị tùy ý. Linter của Werewolf báo tổng cộng 5.690 lỗi.

Khi mình cài Werewolf, thêm skill và MCP rồi yêu cầu agent tự sửa lỗi trước khi hoàn tất, cả bốn con số đều về 0. Với Antigravity, số dòng code còn giảm tới 43%. Đổi lại, cả ba agent đều mất nhiều thời gian hơn và chi phí chạy Claude Code tăng hơn gấp đôi.

## Vì sao mình đo

Mình là product designer. Có một dạo, cứ nhờ AI dựng thêm màn hình là mình lại phải đi chỉnh cho khớp với màn hình trước. Vẫn là màu xám mà sang trang này lại đậm hơn một chút. Hai cái thẻ cũng cách nhau xa hơn. Có khi đến cỡ chữ cũng khác.

Đó là lý do mình làm Werewolf UI. Trên trang chủ, mình đặt hai phiên bản của cùng một màn hình danh bạ cạnh nhau để minh họa.

```demo home-compare
Cùng một prompt, AI dựng hai phiên bản màn hình danh bạ. Ở bản đầu, mỗi thẻ dùng một mã màu riêng, có cả gradient, hiệu ứng phát sáng và emoji, nhưng lại thiếu chế độ tối. Ở bản có Werewolf, mọi màu sắc đều lấy từ token nên tự đổi theo theme, kể cả khi bạn chuyển sang chế độ tối. Đây là ví dụ minh họa trên trang chủ, không phải kết quả đo được.
```

Nhưng đó mới là một màn hình, lại do mình chọn. Nếu đổi cả màn hình lẫn agent rồi thử đi thử lại, kết quả sẽ ra sao?

## Mình đo thế nào

Để thử, mình dùng AXIS (Agent Experience Index Score). Đây là bộ công cụ mã nguồn mở của Netlify giúp đo xem agent sử dụng một công cụ cụ thể hiệu quả đến đâu. Mình tự viết kịch bản và cấu hình cho Werewolf, rồi chạy thử vào ngày 12/12/2026 với AXIS 1.21.0 và Werewolf UI 0.1.0-beta.9.

Mình nhờ Claude Code, Antigravity và Codex dựng cùng 4 màn hình gồm form đăng nhập, bảng có bộ lọc, trang cài đặt và dashboard dạng thẻ. Với từng cấu hình dưới đây, mỗi agent dựng mỗi màn hình 3 lần.

- **A.** Chỉ dùng Tailwind.
- **B.** Cài thêm Werewolf UI (token, CSS và CLI), chưa có skill, MCP hay `AGENTS.md`.
- **C.** Giữ nguyên cấu hình B, thêm skill `werewolf-design` và MCP server của Werewolf. Trong prompt, mình dặn agent chạy `npx werewolf-ui lint --fix` trước khi hoàn tất.

Ở cả ba cấu hình, Claude Code dùng `claude-sonnet-5-5`, Antigravity dùng `gemini-4-hydrogen-medium`, còn Codex dùng `gpt-6.2-sol`. Mình đặt mức effort là `medium` cho cả ba, dù mỗi CLI định nghĩa mức này hơi khác nhau.

Tổng cộng có 108 lượt chạy. Mình cho chạy song song 4 lượt, mỗi lượt tối đa 10 phút và 3 triệu token. Có 107 lượt hoàn thành. Lần duy nhất hết giờ là khi Codex dựng dashboard ở cấu hình C.

AXIS tính điểm tổng dựa trên kết quả chấm chéo. Antigravity chấm bài của Claude Code và Codex, còn Claude Code chấm bài của Antigravity.

Để kiểm tra xem code có tuân thủ các quy tắc của design system không, mình viết một script dùng linter của Werewolf. Phần này không tốn token của mô hình ngôn ngữ. Điểm cần lưu ý là mình vừa làm ra Werewolf, vừa dùng linter của nó để chấm. Bạn có thể xem cách mình tính trong [thư mục axis](https://github.com/joeynguyen1412/werewolf-ui/tree/main/axis).

Chỉ ở cấu hình C mình mới yêu cầu agent chạy `lint --fix`, vì đó là cách mình dùng Werewolf trong thực tế. Con số 0 ở cột lỗi lint cho biết sau bước này không còn lỗi nào. Có thể lúc mới viết xong, code vẫn có lỗi.

## Kết quả chung

| Cấu hình | Điểm AXIS | Mã màu ghi trực tiếp | Class màu của Tailwind | Giá trị tùy ý | Inline style | Lỗi lint | Số lượt hoàn thành |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A. Chỉ dùng Tailwind | 96 | 718 | 2.502 | 924 | 13 | 5.690 | 36 |
| B. Werewolf, chưa có skill và MCP | 96 | 29 | 0 | 38 | 7 | 199 | 36 |
| C. Werewolf, có skill, MCP và `lint --fix` | 96 | 0 | 0 | 0 | 2 | 0 | 35 |

Mình tách riêng hai cách dùng màu. Viết thẳng mã hex hay hàm `rgb()` vào code thì tính là ghi trực tiếp mã màu. Dùng `bg-slate-100` thì tính là dùng class màu của Tailwind vì màu lấy từ bảng màu có sẵn của Tailwind. Một class như `p-[13px]` là ví dụ về giá trị tùy ý. Cột inline style đếm số lần agent dùng thuộc tính `style={{...}}`.

Vậy vì sao từ 5.690 lỗi lint xuống 0 mà điểm AXIS vẫn là 96?

## Điểm AXIS theo từng agent

Theo [cách tính điểm của AXIS](https://axis.run/scoring), Goal Achievement chiếm 40% tổng điểm. Ba phần còn lại là Environment, Service và Agent, mỗi phần chiếm 20%.

Ở phần Goal Achievement, AXIS xem màn hình có đủ chức năng, đúng bố cục và đáp ứng yêu cầu về khả năng tiếp cận hay không. Việc agent lấy màu từ token của Werewolf hay ghi thẳng mã màu vào code không ảnh hưởng trực tiếp đến điểm này.

Đây là điểm trung bình của từng agent trên 4 màn hình.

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

Ở cả ba cấu hình, Claude Code đều có điểm AXIS cao nhất, Antigravity thấp nhất. Nhìn chung, điểm giữa các agent chênh nhau nhiều hơn giữa các cấu hình.

Nếu xét riêng Goal Achievement, Antigravity tăng từ 88,3 điểm ở A lên 91,5 ở C. Codex tăng từ 96,0 ở A lên 100 ở cả B và C. Claude Code thì ngay từ đầu đã gần đạt điểm tối đa, chỉ dao động từ 99,3 đến 99,5.

Riêng điểm Service của Claude Code và Codex lại giảm ở C, lần lượt còn 95,5 và 95,8. Mình chưa rõ vì sao. Với 3 lần chạy cho mỗi màn hình, mình cũng chưa dám kết luận gì từ những chênh lệch nhỏ như vậy.

## Điểm trung vị theo từng màn hình

Mình xếp điểm của 3 lần chạy từ thấp đến cao rồi lấy điểm ở giữa, tức là trung vị. Hai số trong ngoặc là điểm thấp nhất và cao nhất. Riêng dashboard của Codex ở C chỉ có 2 lần chạy xong, cả hai đều được 96 điểm.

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

Hầu hết các lần chạy chỉ chênh nhau vài điểm. Riêng khi dựng bảng có bộ lọc ở A, Codex được 95 và 96 điểm trong hai lần, còn một lần chỉ được 76. Sang B và C, điểm của Codex trên từng màn hình chỉ dao động trong khoảng 3 điểm trở lại.

## Mỗi agent viết code theo cách nào?

| Cấu hình | Agent | Mã màu ghi trực tiếp | Class màu của Tailwind | Giá trị tùy ý | Inline style | Lỗi lint |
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

Khi chỉ dùng Tailwind, mỗi agent có một thói quen riêng. Trong 718 lần ghi thẳng mã màu vào code, riêng Codex đã chiếm 676 lần. Codex cũng dùng tới 912 giá trị tùy ý. Antigravity lại chuộng bảng màu của Tailwind nhất, với 1.640 class màu. Claude Code có ít lỗi lint nhất, dù vẫn còn 1.156 lỗi và 650 class màu.

Sang cấu hình B, cả ba agent đều ngừng dùng class màu của Tailwind. Điều mình để ý là cả 199 lỗi lint còn lại đều nằm trong code của Codex. Agent này cũng ghi trực tiếp mã màu 17 lần và dùng 35 giá trị tùy ý.

Đến cấu hình C thì chỉ còn 2 chỗ dùng inline style, cùng nằm trong một bản dashboard do Codex dựng.

Ngoài việc đếm từng loại lỗi, mình còn chấm code theo thang 100 điểm. Chạy `tsc --noEmit` thành công được 25 điểm, chạy `vite build` thành công được thêm 25 điểm. Phần style chiếm 50 điểm còn lại, cứ gặp lỗi thì trừ dần. Cả 107 lượt hoàn thành đều qua được hai bước đầu, nên điểm chỉ khác nhau ở phần style.

Bảng dưới đây cho biết trung bình mỗi lượt chạy, agent được bao nhiêu điểm, dùng bao nhiêu component của Werewolf và viết bao nhiêu dòng code.

| Cấu hình | Agent | Điểm kiểm tra code | Số component Werewolf | Số dòng code |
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

Tính chung cả ba agent, điểm kiểm tra code tăng từ 50,0 ở A lên 92,4 ở B và 99,8 ở C. Trong 35 lượt hoàn thành ở C, có tới 34 lượt đạt trọn 100 điểm.

Mỗi lần chạy ở B, một agent dùng trung bình 7,4 component của Werewolf. Sang C, con số này tăng lên 8,6.

So với lúc chỉ dùng Tailwind, ở C cả ba agent đều viết ít code hơn. Antigravity giảm nhiều nhất, từ 840 xuống 479 dòng (43%). Claude Code giảm từ 312 xuống 211 dòng (32%), còn Codex từ 374 xuống 314 dòng (16%).

Mình đoán code ngắn đi phần lớn là nhờ agent dùng lại component có sẵn. Nhưng mình chưa kiểm chứng riêng giả thuyết này. Ở B, Codex cũng dùng component của Werewolf mà vẫn viết tới 440 dòng, nhiều hơn cả khi chỉ dùng Tailwind.

## Mất thêm bao nhiêu thời gian và chi phí?

Chạy hết các bài ở A mất khoảng 23 phút. Sang B, mình mất 30 phút, còn C mất 33 phút. Cả ba agent đều chạy lâu hơn khi có Werewolf. Dưới đây là thời gian trung bình mỗi lượt, chỉ tính những lượt chạy xong.

| Agent | A | B | C |
| --- | --- | --- | --- |
| Claude Code | 35,9 giây | 66,9 giây | 56,8 giây |
| Antigravity | 54,3 giây | 91,7 giây | 90,7 giây |
| Codex | 259,4 giây | 289,1 giây | 307,9 giây |

Với Claude Code, 12 lượt chạy ở A tốn 1,62 USD. Cũng 12 lượt như vậy, mình tốn 2,81 USD ở B và 3,45 USD ở C. Như vậy, từ A sang C, chi phí đã tăng hơn gấp đôi.

Với Antigravity và Codex, mình đăng nhập bằng tài khoản nên AXIS không ghi nhận được chi phí. Muốn biết hai agent này tốn bao nhiêu, mình phải chạy lại bằng API key.

Mình đoán phần lớn thời gian và chi phí phát sinh là do agent phải đọc thêm hướng dẫn trong skill và dữ liệu từ MCP. Mình chưa đo riêng từng phần nên chưa biết chúng chiếm bao nhiêu.

## Những câu hỏi còn bỏ ngỏ

Mỗi bài mình chỉ chạy 3 lần nên mới thấy được xu hướng. Chẳng hạn, nếu chạy thêm vài chục lần nữa, liệu Codex có còn lần nào chỉ được 76 điểm khi dựng bảng có bộ lọc?

Còn 199 lỗi lint của Codex ở B, liệu có cần đến skill để sửa hết không? Ở C, mình thêm cả skill, MCP lẫn yêu cầu chạy `lint --fix` cùng lúc nên chưa biết riêng từng thứ giúp được bao nhiêu.

Mình cũng mới dùng linter và script để kiểm tra code, chưa nhờ một agent đọc và đánh giá toàn bộ. Bài này còn thiếu số token của từng lượt chạy và chi phí của Antigravity và Codex. Kết quả trên là của bản 0.1.0-beta.9. Mình chưa chạy lại với bản 0.1.0 ra mắt sau đó.

Còn một việc khác mình muốn thử. Khi đã có giao diện, agent có thể tự bấm nút, điền form và đọc trạng thái trên màn hình qua Agent Bridge tốt đến đâu? Mình sẽ viết riêng về phần này khi có số liệu.

## Nếu bạn muốn tự chạy lại

Mình để sẵn kịch bản và cấu hình trong [thư mục axis](https://github.com/joeynguyen1412/werewolf-ui/tree/main/axis). Bạn có thể tìm hiểu thêm về AXIS tại [axis.run](https://axis.run).

Có ba chuyện làm mình mất khá nhiều thời gian khi chạy thử. Mình ghi lại ở đây để bạn đỡ gặp phải.

- **Khi đổi phiên bản Werewolf**, nhớ xóa `axis/.axis/npm-cache` trước khi chạy. Lần mình đổi phiên bản, npm cứ báo không tìm thấy bản mới vì vẫn dùng cache cũ.
- **Nếu dùng Claude Code**, bạn nên đăng nhập lại ngay trước khi chạy. Nếu phiên đăng nhập đã hết hạn, lượt đầu sẽ dùng mất refresh token. Token này chỉ dùng được một lần nên các lượt sau không đăng nhập được. Dùng API key thì tránh được lỗi này.
- **Để ý hạn mức 5 giờ của Claude Pro và ChatGPT.** Mình chạy liền một mạch và hết hạn mức của cả hai gói khi đến cấu hình C. Mình phải chờ sang khung 5 giờ tiếp theo mới chạy tiếp được.

Bạn có thể tải [tệp số liệu results.json](/blog/axis-benchmark/results.json) hoặc đọc [nhật ký chạy benchmark](https://github.com/joeynguyen1412/werewolf-ui/blob/main/docs/axis/2026-12-12-baseline-beta9.md), trong đó mình ghi cả những lần gặp lỗi. Báo cáo gốc của từng lượt chỉ lưu trên máy mình dùng để chạy benchmark. Nếu bạn chạy ra kết quả khác, mình rất muốn biết.

Nếu dự án của bạn đang dùng React 19 và Tailwind CSS v4, bạn có thể thử Werewolf bằng lệnh `npx werewolf-ui init`. Lệnh này hiện cài luôn cả skill `werewolf-design`.
