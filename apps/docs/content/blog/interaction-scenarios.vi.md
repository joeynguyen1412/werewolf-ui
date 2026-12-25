---
title: "Danh sách kịch bản tìm ra lỗi, không cần tới state machine"
description: "Mình định viết một state machine dùng chung cho React, Vue và Svelte. Thứ giúp được lại là ghi ra người dùng làm gì, sau đó điều gì phải đúng, rồi chạy danh sách đó trên mọi bản."
date: 2026-12-26
author: Joey Nguyen
tags: testing, components, AI agents
draft: true
---

<!--
Bản tiếng Việt. Giữ khớp với interaction-scenarios.en.md: cùng số liệu, cùng các phần. Số liệu lấy từ docs/evidence/
và apps/docs/test/*-scenarios.json, đếm ngày 25/12/2026.
Trước khi đăng: đoạn nói về bản 0.2.3 chỉ đúng cho đến lần phát hành tiếp theo.
-->

Kế hoạch ban đầu là một state machine dùng chung cho những component có tương tác khó nhất, để bản React, Vue và Svelte hoạt động giống nhau. State machine là đoạn code gọi tên từng trạng thái của component và điều gì đưa nó từ trạng thái này sang trạng thái khác. Đợt thử đầu tiên làm đúng như vậy.

Thứ tìm ra vấn đề thì đơn giản hơn nhiều: một danh sách kịch bản. Người dùng làm gì, app thay đổi gì ở giữa chừng, và sau đó điều gì phải đúng. Một danh sách, chạy trên mọi bản framework. Danh sách tìm ra lỗi, rồi gần như lỗi nào cũng được sửa ngay tại chỗ, code ít đi hoặc chỉ nhiều thêm một chút, không state machine, không thêm dependency nào.

Phần làm là do các AI coding agent thực hiện theo chỉ đạo của mình: viết danh sách, sửa lỗi, ghi chép. Còn những câu hỏi về sản phẩm thì quay lại cho mình quyết.

<!-- Joey: lúc đầu vì sao bạn muốn một state machine dùng chung? Một hai câu của bạn ở đây sẽ giải thích điểm xuất phát rõ hơn. -->

## Một kịch bản trông ra sao

Hình dung một ô nhập số có nút cộng. App của bạn giới hạn giá trị ở 2. Người dùng nhấn giữ nút.

```json
{
  "name": "a capped app is asked for one past its cap during a hold",
  "props": { "cap": 2 },
  "steps": [
    ["press"],
    ["wait", 900],
    ["release"],
    ["expect", 1, 2, 3, 3, 3],
    ["shows", "input", "2"]
  ],
  "on": "increase"
}
```

Đọc ra là: nhấn nút cộng, giữ 900 mili giây, thả tay. Ô nhập chờ 450 mili giây rồi cứ 100 mili giây tăng một bước, nên app được hỏi năm lần: 1, 2, 3, 3, 3. Ô hiển thị 2. Mỗi bước tính từ giá trị app đang giữ, nên bước bị giới hạn thì lần sau hỏi lại đúng số đó, không cộng dồn.

Trước đây, bản Vue và Svelte hỏi 1, 2, 3, 4, 5. Mỗi bản tự giữ một con số đang đếm, còn câu trả lời của app bị bỏ qua.

Cùng một file được unit test của React, Vue và Svelte chạy, rồi chạy lại trong Chromium bằng chuột và bàn phím của trình duyệt. Angular chạy phần áp dụng được, chỉ trong unit test.

## Đợt thử: state machine thua

Đợt đầu làm thao tác nhấn giữ nút tăng giảm của NumberInput. Bản state machine sửa được một trường hợp mà code cũ làm sai, rồi thêm một lỗi mới cho cả ba framework: đang giữ mà rê ra khỏi nút, rê lại rồi thả, giá trị nhảy thêm một bước. Bảng trường hợp dùng để dựng nó đã sót đúng tình huống này. Logic dùng chung thì sai cũng sai chung, nên kịch bản phải có trước.

Sau đó một state machine đã sửa và một hàm helper bình thường cùng chạy bộ kịch bản. Cả hai đều qua. Helper dài 47 dòng so với 56, và làm mỗi framework nặng thêm 86 đến 134 byte sau khi gzip, so với 206 đến 235. Mình giữ helper.

## Danh sách tìm ra gì

Vài lỗi dưới đây chắc bạn từng gặp với tư cách người dùng.

- **Tab đi ngang qua ô nhập số mà giá trị đổi.** 1234.5678 thành 1235, dù chưa ai gõ gì.
- **Bấm Enter khi bộ gõ còn đang ghép chữ.** Ai gõ tiếng Việt cũng biết khoảnh khắc này. Combobox chọn luôn mục đang được đánh dấu.
- **Đang kéo một dòng trong danh sách nằm trong Dialog thì bấm Escape.** Dòng vẫn đang bị kéo, còn Dialog thì đóng.
- **App thay toàn bộ các dòng của một danh sách Svelte cùng lúc.** Danh sách trống trơn.
- **Tay cầm kéo đã bị disabled.** Trên trình duyệt thật vẫn kéo được. Bộ kịch bản chỉ bắt được khi chạy trên trình duyệt.

Danh sách còn lôi ra những câu hỏi mà spec chưa trả lời. Gõ "da" có nên tìm ra "Đà Nẵng" không? Mình chọn là có. Giờ tìm kiếm trên web bỏ qua dấu của chữ Latin và đọc "đ" như "d".

<!-- Joey: bạn đã tự gặp lỗi nào trong số này khi dùng một sản phẩm khác chưa? Nếu có, thêm một câu ở đây. Nếu không thì xóa ghi chú này. -->

## Những câu chỉ con người trả lời được

Muốn ghi "sau đó điều gì phải đúng" thì phải có câu trả lời. Có lúc chưa ai trả lời cả. Ba câu trong số mình phải quyết:

- **App đổi các dòng trong lúc người dùng đang kéo một dòng.** Thao tác kéo dừng lại, dòng về chỗ cũ, app không bị hỏi gì, và trình đọc màn hình được báo "Move canceled".
- **Kéo để đổi số trên NumberInput, trong một app giới hạn ở 2.** Thao tác kéo tự đếm riêng: kéo ra thì hỏi từ 1 đến 5, kéo về thì đếm lùi, nên đoạn đầu lúc kéo về trông như không có gì xảy ra. Mình giữ nguyên, vì cách còn lại sẽ làm thao tác kéo bị kẹt ở những app lưu giá trị chậm. App truyền giới hạn qua `max` thì không gặp chuyện này.
- **Bấm Enter trong Combobox khi danh sách đang mở mà chưa mục nào được đánh dấu.** Trước đây form bị gửi đi luôn. Giờ phím Enter ở lại trong ô.

Với người dùng, phần thay đổi phần lớn nhỏ và chẳng có gì đáng khoe, mà đúng ra phải vậy. Tab vào Combobox đã chọn sẵn một mục, gõ là thay luôn. Trong Dialog, Escape đầu tiên khi đang di chuyển một dòng chỉ đưa dòng về chỗ cũ, Escape tiếp theo mới đóng Dialog. Combobox đang disabled thì không gửi giá trị nào.

## Con số

Đợt đầu của mỗi danh sách, chạy trong Chromium. Cột giữa là số kịch bản code cũ qua được. Sau khi sửa thì qua hết.

| Đợt đầu | Kịch bản | Code cũ qua được (React / Vue / Svelte) | Dung lượng thay đổi, byte sau gzip |
| --- | --- | --- | --- |
| NumberInput: giữ nút | 20 | 10 / 10 / 10 | +86 / +134 / +112 |
| NumberInput: gõ số | 42 | 19 / 17 / 17 | -113 / -143 / -120 |
| NumberInput: kéo đổi số | 69 | 55 / 55 / 55 | +69 / +75 / +74 |
| SortableList | 81 | 59 / 59 / 58 | +264 / +299 / +289 |
| Combobox | 76 | 63 / 64 / 58 | +67 / +121 / +172 |

Chỉ đợt đầu cần một file logic dùng chung mới. Các đợt sau sửa ngay tại chỗ, thường là vài dòng nằm cạnh đúng phần state liên quan. Riêng phần gõ số của NumberInput còn nhẹ đi, vì cách sửa là bỏ bớt state.

Các đợt bổ sung thêm kịch bản và thêm cả hành vi mới, nên cũng tốn thêm byte. Tính từ đầu đến cuối, file của SortableList tăng 372 đến 710 byte, Combobox tăng 448 đến 569 byte.

Đếm ngày 25/12/2026, React, Vue và Svelte mỗi bản chạy 326 kịch bản: 131 cho NumberInput, 92 cho SortableList và 103 cho Combobox. Angular chạy 290 trong số đó.

## Những chỗ không suôn sẻ

Có những lần sửa lỗi lại sinh ra lỗi mới, và lại phải đi bắt tiếp.

- Bản sửa đầu của SortableList trả focus về dòng và kéo luôn trang cuộn tới danh sách. Nó trượt 8 trong 18 phép kiểm tra cuộn ở Vue và Svelte.
- Một bản sau ở Svelte kéo focus về tay cầm sau bất kỳ phím nào, làm phím tắt chuyển focus của app không còn chạy.
- Thay đổi đầu tiên cho Combobox khiến Escape không đóng được danh sách ở Svelte khi app có lớp bọc chặn sự kiện phím. Ở React, app không còn được báo khi nó mở một ô đang disabled.
- Bản sửa đầu cho Escape trong Dialog ở Angular nuốt mất phím Escape bấm nhanh sau khi thả dòng. Phải chạy trên app thật mới lộ.

Danh sách cũng có thể sai. Danh sách đầu tiên của Combobox có vài bước hiểu sai việc người dùng làm, và được sửa lại trước khi đụng vào component. Một danh sách về thao tác kéo từng bỏ lọt lỗi mất chữ đã gõ, vì một bước nhấn vào icon của ô trong khi phải nhấn vào giá trị. Danh sách chỉ kiểm tra đúng những gì bạn ghi ra, theo đúng cách bạn ghi.

## Những gì chưa được kiểm thử

- Mới có ba component: NumberInput, SortableList và Combobox.
- Safari và Firefox.
- Trình đọc màn hình.
- Thiết bị cảm ứng thật. Thao tác chạm chỉ được giả lập.
- Bộ gõ thật. Quá trình ghép chữ chỉ được giả lập.
- Kịch bản của Angular chỉ chạy trong unit test.
- SwiftUI và Jetpack Compose.
- Lượt chạy Chromium phải bấm chạy bằng tay. Unit test thì chạy ở mọi pull request.

Vẫn còn chỗ khác nhau hoặc còn lỗi. Ở Svelte, nếu truyền `value` một chiều, không dùng `bind:`, các bước bị từ chối vẫn cộng dồn. Danh sách quốc gia của PhoneInput chưa dùng được bên trong Dialog của React. App từ chối thứ tự mới thì trình đọc màn hình vẫn được báo là dòng đã chuyển. Cả ba được ghi nhận ngày 25/12/2026.

Thêm một điều nếu bạn muốn dùng ngay: các bản sửa này chưa có trong bản npm 0.2.3. Chúng đã có trên registry của trang, và trang [Xử lý sự cố](/docs/troubleshooting) chỉ cách cài component đã cập nhật từ đó.

<!-- Joey: lúc bạn đăng bài thì đã có bản phát hành chứa các bản sửa này chưa? Nếu có, thay đoạn trên bằng số phiên bản. -->

## Thử trên dự án của bạn

Trang [Kiểm thử tương tác](/docs/interaction-testing) cho xem phạm vi đã kiểm thử và chỗ các framework khác nhau. [Các danh sách kịch bản nằm trên GitHub](https://github.com/joeynguyen1412/werewolf-ui/tree/main/apps/docs/test), là những file có đuôi `-scenarios.json`, kèm [cách viết một kịch bản](https://github.com/joeynguyen1412/werewolf-ui/blob/main/.claude/skills/verify/interaction-scenarios.md) và [ghi chép những gì đã tìm thấy](https://github.com/joeynguyen1412/werewolf-ui/tree/main/docs/evidence).

Bạn không cần dùng dòng code nào của mình. Chọn một component hay bị người dùng "hành" nhất. Ghi ra vài việc người ta làm với nó, kể cả những thao tác khó chịu: nhấn giữ, hủy giữa chừng, bấm Escape, đổi dữ liệu khi đang thao tác. Bên cạnh mỗi việc, ghi điều phải đúng sau đó. Chạy danh sách trước khi sửa bất cứ thứ gì.
