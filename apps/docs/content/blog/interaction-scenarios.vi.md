---
title: "Trước khi nhờ AI sửa component, hãy viết ra các kịch bản người dùng sẽ thao tác gì với nó"
description: "Cách mình tìm ra những lỗi mà test cũ bỏ sót ở ba component: viết ra các kịch bản mà người thật sử dụng như thế nào, kết quả đúng là gì, rồi mới sửa code."
date: 2026-12-29
author: Joey Nguyen
tags: testing, components, AI agents
cover: /blog/interaction-scenarios/cover.webp
image: /blog/interaction-scenarios/og.png
draft: false
---

<!--
Bản tiếng Việt. Giữ khớp với interaction-scenarios.en.md: cùng số liệu, cùng các phần. Số liệu lấy từ docs/evidence/
và apps/docs/test/*-scenarios.json, đếm ngày 26/12/2026.
-->

Một component nhìn đúng thiết kế chưa chắc đã dùng đúng. Ô nhập số của Werewolf UI từng có lỗi thế này: bạn chỉ bấm Tab đi qua, chưa gõ gì, mà số 1234,5678 trong ô tự đổi thành 1235, tức là tự động làm tròn. Test của mình lúc đó không báo lỗi nào.

Lỗi này và nhiều lỗi khác lộ ra khi mình thử một cách khá đơn giản: viết ra kịch bản sử dụng thật với component, ghi kết quả đúng bên cạnh, rồi chạy thử từng dòng. Với ba component đầu tiên, mình có 288 dòng như vậy, và khoảng 30% không đạt.

Cách này dùng được cho dự án nào cũng được, không cần cài Werewolf. Mình kể lại từ lúc bắt đầu, kể cả đoạn đi sai hướng, và để sẵn một prompt ở cuối bài cho bạn thử.

## Vấn đề mình muốn giải quyết

Werewolf UI có 85 component cho web, mỗi component có bản riêng cho React, Vue, và Svelte. Ba bản nhìn giống hệt nhau, nhưng vì code viết riêng nên lúc dùng có thể khác nhau.

Ví dụ một trang bán vé chỉ cho mỗi người mua tối đa 2 vé. Khách nhấn giữ nút cộng, component xin tăng lên 3 và app từ chối. Bản React lần sau vẫn xin 3, vì nó tính từ số vé mà app đang giữ. Bản Vue và Svelte thì tự đếm tiếp, xin luôn 4 rồi 5. Thao tác y như nhau mà app lại ghi nhận được những con số khác nhau.

Mình muốn dù sản phẩm viết bằng framework nào, người dùng làm cùng một thao tác thì nhận cùng một kết quả. Mình chọn ba component có nhiều thao tác phức tạp để làm trước: ô nhập số (NumberInput), danh sách kéo thả (SortableList) và ô chọn có tìm kiếm (Combobox).

## Mình đã làm thế nào

### Lần đầu, mình lo viết code trước

Mình nghĩ ba bản khác nhau vì code được viết ba lần, vậy viết một lần rồi dùng chung là xong. Mình thử với nút tăng giảm của ô nhập số, dùng state machine, tức là quy định sẵn component có những trạng thái nào và khi nào thì chuyển từ trạng thái này sang trạng thái khác.

Bản thử sửa được một lỗi cũ nhưng lại sinh ra một lỗi mới. Khi bạn đang nhấn giữ nút, rê chuột ra ngoài, rê vào lại rồi thả tay, con số nhảy thêm một bước. Vì đã dùng chung code nên cả React, Vue và Svelte đều bị.

Lý do là khi liệt kê các trường hợp, mình để sót chuyện người dùng rê chuột ra rồi quay lại. Bổ sung đủ trường hợp xong, mình thử viết lại bằng một hàm bình thường thì vẫn chạy đúng, mà code còn ngắn hơn. Lúc đó mình mới thấy thứ mình cần là một danh sách trường hợp đầy đủ. Có danh sách rồi, viết code theo cách nào cũng kiểm tra được.

### Lần sau, mình viết danh sách trước

Danh sách chỉ có hai cột, người dùng làm gì và kết quả đúng là gì. Nó viết bằng lời bình thường, nên designer, PM hay QA đều đọc và góp ý được. Đây là vài dòng ví dụ:

| Người dùng làm gì | Kết quả đúng |
| --- | --- |
| Bấm Tab đi qua ô nhập số, không gõ gì | Con số giữ nguyên |
| Gõ tiếng Việt, bấm Enter khi bộ gõ còn đang ghép chữ | Chưa chọn mục nào |
| Đang kéo một dòng thì bấm Escape | Dòng về lại chỗ cũ |
| Gõ "da" vào ô chọn thành phố | Tìm thấy "Đà Nẵng" |

Với mỗi component, mình đi theo bốn bước:

1. **Chạy danh sách trên code cũ**, chưa sửa gì cả, để biết lỗi nào có thật.
2. **Xem lại từng dòng không đạt.** Có lúc code sai, cũng có lúc chính danh sách ghi sai.
3. **Sửa đúng chỗ có lỗi**, thêm càng ít code càng tốt.
4. **Chạy lại toàn bộ** trên cả React, Vue và Svelte, trong unit test và trong trình duyệt Chromium.

AI agent viết danh sách, sửa code và ghi lại kết quả. Phần của mình là quyết định những chuyện mà đọc code không ra được. Ví dụ gõ "da" thì có nên tìm thấy "Đà Nẵng" không, mình chọn có. Hay đang kéo một dòng mà dữ liệu bỗng thay đổi thì sao, mình chọn dừng kéo và trả dòng về chỗ cũ.

Trước đó chưa ai quyết những chuyện này, nên component chạy thế nào là do code tình cờ được viết như vậy.

## Kết quả

Mỗi dòng trong danh sách mình gọi là một kịch bản. Đây là số kịch bản mà code cũ không đạt khi chạy trên Chromium, trước khi sửa:

| Component | Số kịch bản | React | Vue | Svelte |
| --- | --- | --- | --- | --- |
| NumberInput | 131 | 47 | 49 | 49 |
| SortableList | 81 | 22 | 22 | 23 |
| Combobox | 76 | 13 | 12 | 18 |
| Tổng | 288 | 82 | 83 | 90 |

Một lỗi có thể làm hỏng nhiều kịch bản, nên đây không phải là số lỗi, nhưng cũng đủ thấy test cũ bỏ sót khá nhiều.

Sau khi sửa, cả 288 kịch bản đều đạt ở cả ba framework. Với người dùng, đây là những thứ khác đi:

- Con số không tự đổi khi họ chỉ bấm Tab đi qua.
- Gõ tiếng Việt rồi bấm Enter để nhập chữ, danh sách không chọn nhầm mục nữa.
- Đang kéo mà đổi ý, bấm Escape là dòng về chỗ cũ, không đóng luôn cả Dialog đang mở.

Mình không phải cài thêm thư viện nào, và mỗi component chỉ nặng thêm chưa tới 1 KB sau khi nén. Danh sách cũng không bỏ đi sau khi sửa xong. Nó được chạy lại trong unit test ở mỗi pull request, và đến ngày 26/12/2026 đã dài thành 327 kịch bản.

## Mình rút ra được gì

**Thống nhất kết quả đúng trước khi bàn tới code.** Mình mất một vòng với state machine vì chọn cách viết code khi chưa biết hết các trường hợp. Có danh sách rồi thì một hàm đơn giản là đủ.

**Chạy thử trên code cũ trước khi sửa.** Nếu lần đầu đã đạt hết, có thể danh sách còn dễ quá. Bạn thử thêm những lúc người dùng làm dở, đổi ý hoặc bị ngắt giữa chừng.

**Đừng chỉ dựa vào unit test.** SortableList từng có một drag handle đã tắt mà người dùng vẫn kéo được. Unit test của cả ba bản đều không thấy, chạy trong trình duyệt mới lộ ra.

**Đạt hết rồi vẫn nên xem lại một lượt.** Bản sửa đầu tiên của SortableList làm trang tự cuộn về chỗ danh sách ở Vue và Svelte. Không kịch bản nào nói về chuyện cuộn trang nên không có gì báo lỗi, đến lúc review mới thấy. Danh sách chỉ kiểm tra được những gì mình đã nghĩ tới.

**Danh sách viết xong thì nên giữ lại để dùng tiếp.** Một mình thì khó nghĩ ra hết các trường hợp, mà những lỗi như bấm Enter khi đang gõ tiếng Việt hay bấm Escape lúc đang kéo thì dự án nào cũng có thể gặp. Vì vậy sau khi sửa xong ba component, mình gom các kịch bản lại thành [Sphinx](https://github.com/joeynguyen1412/Sphinx), một skill mã nguồn mở cho AI agent, dùng được với mọi UI framework.

Sphinx hiện có 927 kịch bản. Một phần lấy từ 327 kịch bản ở trên, phần còn lại chủ yếu dựa trên các bộ test và hướng dẫn công khai như Zag, ARIA-AT và USWDS. Ngoài ra có 36 chỗ mà mỗi sản phẩm phải tự quyết, như chuyện gõ "da" có tìm thấy "Đà Nẵng" không, và gặp những chỗ đó agent sẽ hỏi bạn. Agent vẫn là bên viết test và chạy trong dự án của bạn. Còn những gì cần trình đọc màn hình, điện thoại thật hay bộ gõ thật thì bạn vẫn phải thử bằng tay.

Bạn cài bằng lệnh dưới đây, máy cần Node.js 22.20 trở lên, rồi nhắn agent "Dùng Sphinx xem lại [tên component]":

```bash
npx skills add joeynguyen1412/Sphinx
```

Chưa muốn cài gì thì bạn dùng prompt ở phần tiếp theo, cách làm vẫn như vậy.

## Làm thử với dự án của bạn

Bạn chọn một component hay bị báo lỗi, rồi gửi cho AI agent prompt dưới đây. Mình rút gọn nó từ bốn bước ở trên, bạn cứ sửa lại cho hợp với dự án.

```text
Component: [tên component]

Khoan sửa code.

1. Liệt kê những gì người dùng có thể làm với component này. Tính cả những lúc làm dở: nhấn giữ, hủy giữa chừng, bấm Escape, gõ tiếng Việt, dữ liệu thay đổi khi đang thao tác.
2. Với mỗi thao tác, ghi kết quả phải có. Chỗ nào chưa rõ thì hỏi tôi, đừng đoán.
3. Viết thành test, chạy trên code hiện tại và cho tôi xem những test không đạt.
4. Đợi tôi duyệt rồi mới sửa. Sửa xong thì chạy lại tất cả.
```

Bước 2 là bước đáng dành thời gian nhất. Chỗ nào agent phải hỏi lại thì thường là chỗ sản phẩm chưa có câu trả lời, bạn có thể mang luôn câu hỏi đó ra bàn với team.

Nếu muốn xem danh sách thật, bạn mở [các file kịch bản của Werewolf](https://github.com/joeynguyen1412/werewolf-ui/tree/main/apps/docs/test) (tên kết thúc bằng `-scenarios.json`). Cách viết từng kịch bản có trong [bài hướng dẫn này](https://github.com/joeynguyen1412/werewolf-ui/blob/main/.claude/skills/verify/interaction-scenarios.md), còn [ghi chép của từng đợt](https://github.com/joeynguyen1412/werewolf-ui/tree/main/docs/evidence) thì có cả những lần sửa sai.

## Những gì mình chưa kiểm tra

Mình mới làm với 3 trong 85 component. Bản Angular chỉ chạy một phần danh sách, và chỉ trong unit test.

Mình chưa thử trên Safari, Firefox, trình đọc màn hình hay điện thoại thật. Thao tác chạm và gõ tiếng Việt mới được giả lập trong Chromium. Trang [Kiểm thử tương tác](/docs/interaction-testing) ghi rõ phần nào đã kiểm tra và các framework còn khác nhau ở đâu.

Nếu bạn đang dùng Werewolf, các bản sửa này đã có từ bản npm 0.2.4. Component nằm trong code của bạn nên bạn cần cập nhật lại, cách làm có ở trang [Xử lý sự cố](/docs/troubleshooting).
