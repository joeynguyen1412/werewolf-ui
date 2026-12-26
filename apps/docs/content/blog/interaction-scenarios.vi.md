---
title: "Trước khi nhờ AI sửa component, hãy viết ra người dùng sẽ làm gì với nó"
description: "Mình muốn cùng một component chạy giống nhau ở React, Vue và Svelte. Thứ giúp được nhiều nhất lại là một danh sách rất đơn giản."
date: 2026-12-26
author: Joey Nguyen
tags: testing, components, AI agents
draft: true
---

<!--
Bản tiếng Việt. Giữ khớp với interaction-scenarios.en.md: cùng số liệu, cùng các phần. Số liệu lấy từ docs/evidence/
và apps/docs/test/*-scenarios.json, đếm ngày 26/12/2026.
Trước khi đăng: câu nói về bản npm 0.2.3 chỉ đúng cho đến lần phát hành tiếp theo.
-->

Bạn bấm Tab để đi qua một ô nhập số. Chưa gõ gì cả, vậy mà 1234,5678 trong ô đã thành 1235.

Rồi bạn sang ô chọn thành phố và gõ tiếng Việt. Bạn bấm Enter để chốt chữ đang gõ, nhưng danh sách lại chọn luôn một mục bạn chưa hề muốn.

Cả hai lỗi này từng nằm trong Werewolf UI, ở cả bản React, Vue lẫn Svelte. Không test nào lúc đó phát hiện ra.

Mình sẽ kể lại cách tìm ra những lỗi như vậy, vì sao ý tưởng đầu tiên không đi tới đâu, và cách bạn có thể làm tương tự với dự án của mình.

## Mình muốn giải quyết chuyện gì?

Werewolf có 85 component cho web, và mỗi framework có một bản viết riêng. Đặt cạnh nhau thì trông giống hệt. Nhưng khi người dùng nhấn giữ, kéo thả hay bấm Escape giữa chừng, mỗi bản có thể phản ứng một kiểu.

Lấy ví dụ một app chỉ cho mua tối đa 2 vé. Người dùng nhấn giữ nút cộng. Bản React xin tăng lên 3, app không cho, thì lần sau nó vẫn xin 3. Bản Vue và Svelte thì không để ý app đã từ chối, cứ xin tiếp 4 rồi 5.

Mình muốn dù bạn dùng framework nào, người dùng cũng nhận được cùng một kết quả. Mình bắt đầu với ba component có nhiều thao tác phức tạp: ô nhập số (NumberInput), danh sách kéo thả (SortableList) và ô chọn có tìm kiếm (Combobox).

## Ý tưởng đầu tiên nghe rất hợp lý

Ba bản chạy khác nhau vì được viết ba lần. Vậy thì viết phần xử lý thao tác một lần thôi, rồi cho cả ba dùng chung.

Mình chọn state machine. Hiểu đơn giản, đó là cách viết code trong đó bạn liệt kê mọi trạng thái của component, như đang chờ, đang nhấn giữ hay đã thả, rồi quy định khi nào thì chuyển từ trạng thái này sang trạng thái khác.

Bản thử đầu tiên dành cho nút tăng giảm của ô nhập số. Nó sửa được một lỗi cũ, rồi thêm một lỗi mới. Khi đang nhấn giữ, nếu bạn rê chuột ra ngoài, rê vào lại rồi thả tay, con số sẽ nhảy thêm một bước. Vì dùng chung code nên cả ba framework cùng bị.

State machine đã làm đúng theo bảng các trường hợp được giao. Chỉ là bảng đó thiếu mất tình huống này.

Sau khi bổ sung đủ trường hợp, mình so state machine đã sửa với một hàm bình thường. Cả hai đều chạy đúng. Hàm bình thường ngắn hơn, và dung lượng tăng thêm chỉ bằng khoảng một nửa. Mình giữ lại hàm đó.

Đến đây thì mình thấy phần đáng giá nhất là bảng các trường hợp. Có nó rồi, viết code theo cách nào cũng kiểm tra được.

## Bắt đầu lại từ một danh sách

Với những phần còn lại, việc đầu tiên là viết danh sách. Mỗi dòng ghi người dùng làm gì và sau đó phải ra sao.

| Người dùng làm gì | Sau đó phải ra sao |
| --- | --- |
| Bấm Tab đi qua ô nhập số, không gõ gì | Con số giữ nguyên |
| Bấm Enter khi bộ gõ còn đang ghép chữ | Chưa chọn mục nào |
| Đang kéo một dòng trong Dialog thì bấm Escape | Dòng về chỗ cũ, Dialog vẫn mở |
| Gõ "da" vào ô chọn thành phố | Tìm thấy "Đà Nẵng" |

Có danh sách rồi thì làm theo bốn bước:

1. Chạy danh sách trên code cũ, khi chưa sửa gì.
2. Xem từng chỗ không đạt. Có khi code sai, cũng có khi danh sách viết sai.
3. Sửa đúng chỗ có lỗi, thêm càng ít code càng tốt.
4. Chạy lại toàn bộ trên cả React, Vue và Svelte, trong unit test và trong trình duyệt Chromium.

AI agent viết danh sách, sửa code và ghi lại kết quả. Phần của mình là trả lời những câu mà đọc code không ra được. Gõ "da" có nên tìm thấy "Đà Nẵng" không? Đang kéo một dòng mà dữ liệu thay đổi thì nên kéo tiếp hay dừng lại?

Trước đó chưa ai quyết những chuyện này, nên component cứ chạy theo cách code tình cờ được viết. Khi phải điền vào cột "sau đó phải ra sao", mình mới thấy còn thiếu câu trả lời.

## Kết quả

Mỗi dòng trong danh sách là một kịch bản. Đây là số kịch bản mà code cũ không đạt khi chạy trên Chromium, trước khi mình sửa gì.

| Component | Số kịch bản | React | Vue | Svelte |
| --- | --- | --- | --- | --- |
| NumberInput | 131 | 47 | 49 | 49 |
| SortableList | 81 | 22 | 22 | 23 |
| Combobox | 76 | 13 | 12 | 18 |
| Tổng | 288 | 82 | 83 | 90 |

Cứ mười kịch bản thì có khoảng ba cái không đạt. Nhiều kịch bản cùng vướng một lỗi, nên con số này không phải là số lỗi. Dù vậy, nó vẫn nhiều hơn hẳn những gì các test cũ cho thấy.

Sau khi sửa, cả 288 kịch bản đều đạt ở cả ba framework. Danh sách sau đó còn dài thêm, đến ngày 26/12/2026 là 327 kịch bản.

Rốt cuộc không component nào cần đến state machine. Mình cũng không phải cài thêm thư viện, và mỗi component chỉ nặng thêm chưa tới 1 KB sau khi nén.

Người dùng có lẽ sẽ không nhận ra điều gì mới. Họ chỉ không còn gặp cảnh con số tự đổi, Enter chọn nhầm hay Escape đóng mất cả Dialog.

## Mình rút ra được gì?

**Biết kết quả mình muốn trước, rồi hãy chọn cách làm.** Mình đã chọn state machine khi chưa viết hết các trường hợp. Có đủ danh sách rồi mới thấy một hàm đơn giản là đủ.

**Chạy thử trên code cũ trước khi sửa.** Nhờ vậy bạn biết lỗi nào có thật và khi nào thì sửa xong. Nếu lần đầu mọi thứ đều đạt, có thể danh sách còn quá dễ.

**Dùng chung code thì cũng dùng chung lỗi.** Mình chuyển sang dùng chung danh sách kiểm tra. Mỗi bản vẫn được viết theo cách của framework đó, miễn là cho ra cùng một kết quả.

**Unit test đạt chưa có nghĩa là chạy đúng.** Có một tay cầm kéo đã bị tắt mà người dùng vẫn kéo được. Unit test của cả ba bản không thấy, chỉ khi chạy trong Chromium mới lộ ra.

**Sửa xong vẫn phải xem lại.** Bản sửa đầu tiên của danh sách kéo thả làm trang tự cuộn về chỗ danh sách ở Vue và Svelte. Danh sách kịch bản không có dòng nào về chuyện cuộn trang nên không báo gì. Phải đến lúc review mới thấy. Danh sách chỉ kiểm tra được những gì bạn đã nghĩ tới.

## Thử với dự án của bạn

Bạn không cần dùng Werewolf để làm theo cách này. Hãy chọn component hay bị báo lỗi nhất, rồi gửi cho AI agent một prompt như sau. Mình tóm lại từ quy trình ở trên, bạn cứ sửa cho hợp với dự án.

```text
Component: [tên component]

Khoan sửa code.

1. Liệt kê những gì người dùng có thể làm với component này. Tính cả những lúc làm dở: nhấn giữ, hủy giữa chừng, bấm Escape, gõ tiếng Việt, dữ liệu thay đổi khi đang thao tác.
2. Với mỗi thao tác, ghi kết quả phải có. Chỗ nào chưa rõ thì hỏi tôi, đừng đoán.
3. Viết thành test, chạy trên code hiện tại và cho tôi xem những test không đạt.
4. Đợi tôi duyệt rồi mới sửa. Sửa xong thì chạy lại tất cả.
```

Bước 2 là bước nên dành nhiều thời gian nhất. Những câu agent hỏi lại bạn thường là những chỗ sản phẩm chưa có câu trả lời.

Nếu muốn xem một danh sách hoàn chỉnh, bạn có thể mở [các file kịch bản của Werewolf](https://github.com/joeynguyen1412/werewolf-ui/tree/main/apps/docs/test) (tên kết thúc bằng `-scenarios.json`) hoặc đọc [hướng dẫn viết kịch bản](https://github.com/joeynguyen1412/werewolf-ui/blob/main/.claude/skills/verify/interaction-scenarios.md). [Ghi chép của từng đợt](https://github.com/joeynguyen1412/werewolf-ui/tree/main/docs/evidence) cũng có sẵn, kể cả những lần sửa sai.

## Những gì mình chưa kiểm tra

Mình mới làm với 3 trên 85 component. Bản Angular chỉ chạy một phần danh sách, trong unit test.

Mình cũng chưa thử trên Safari, Firefox, trình đọc màn hình hay điện thoại thật. Thao tác chạm và gõ tiếng Việt mới được giả lập trong Chromium. Trang [Kiểm thử tương tác](/docs/interaction-testing) ghi rõ phần nào đã kiểm tra và những chỗ các framework vẫn còn khác nhau.

Nếu bạn đang dùng Werewolf, các bản sửa này chưa có trong bản npm 0.2.3. Bạn có thể lấy component mới từ registry theo hướng dẫn ở trang [Xử lý sự cố](/docs/troubleshooting).
