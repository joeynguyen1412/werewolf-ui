# Prompt cho nhóm bot

Bốn prompt cho việc agent của Werewolf. Làm prompt 1 trước. Prompt 2 chờ bảng lỗi của prompt 1. Prompt 3 làm ở repo Pro, song song với prompt 1 được. Prompt 4 chỉ chạy khi đã có finding lặp lại.

Mỗi prompt dán nguyên một khối. Bot nào cũng phải tuân các luật này: làm trong worktree mới từ `origin/main`, nhánh `<type>/<topic>`, commit local, không push. Chữ trong repo viết tiếng Anh, không dấu gạch ngang dài. File prompt này là ngoại lệ: các khối prompt để Joey dán cho bot, nên file viết bằng tiếng Việt; mọi file bot viết vẫn bằng tiếng Anh. Không đưa mã Pro vào repo này. Không thêm agent điều phối, không thêm bước model tự lập kế hoạch.

## 1. Phân loại lỗi agent

```
Bạn làm trên werewolf-ui. Chỉ đọc và viết một báo cáo. Không sửa skill, không sửa MCP, không sửa component.

Mục tiêu: với mỗi lần agent làm UI sai, chỉ ra khâu nào gãy. Khâu nằm trong danh sách đóng: search, get_component, không đọc đúng file skill, thiếu token nên bịa giá trị, không chạy lint hoặc check_page, viết sai component hoặc size. Một lỗi một khâu. Khâu là nơi đáng sửa, không phải nơi lỗi lộ ra cuối cùng.

Nguồn, theo thứ tự:
- docs/vibe-test/2026-11-06-skill-baseline.md và docs/vibe-test/2026-11-07-skill-routed.md
- skills/werewolf-design/evals/cases.json
- kết quả judge trong packages/vibe-test/runs/ chỉ khi máy của chính bot đã có sẵn; thư mục này bị gitignore và không có trong repo, đừng đi tìm
- 12 intent cố định, chạy search cục bộ nếu MCP hoặc harness có sẵn: billing page, settings form, empty chart, sign in, delete confirm, data table, chat thread, onboarding checklist, file upload in a side panel, first load of a card, command palette, invoice list

Với mỗi intent ghi: kết quả đầu tiên search trả về, file skill mà SKILL.md bảo phải đọc, component và size mà bảng "Start from the closest example" đã chỉ. Không chấm UI. Không gọi model viết màn hình.

Viết docs/vibe-test/2026-11-18-agent-error-steps.md bằng tiếng Anh, không dấu gạch ngang dài. Một bảng: khâu, số lần, ví dụ case id. Một đoạn nói khâu nào chiếm nhiều nhất. Nếu search chiếm nhiều nhất, việc kế tiếp là sửa mô tả tool và index. Nếu skill chiếm nhiều nhất, việc kế tiếp là sửa router. Không đề xuất luật mới trong báo cáo này.

Xong thì trả: đường dẫn báo cáo, tổng số lỗi đã gán khâu, khâu đứng đầu và số lần, intent nào search không ra đúng nhóm component.
```

## 2. Thêm case vào bộ eval đang có

```
Bạn làm trên werewolf-ui. Chỉ thêm case vào skills/werewolf-design/evals/cases.json. Không tạo harness mới. Không sửa SKILL.md. Không sửa registry.

Đọc skills/werewolf-design/evals/README.md và cases.json trước. Đã có 12 case chấm luật 1 đến 31. Giữ nguyên chúng.

Thêm case mức màn hình cho các intent mà báo cáo docs/vibe-test/2026-11-18-agent-error-steps.md cho thấy agent hay đi sai. Nếu báo cáo chưa có, dừng và nói thiếu báo cáo. Không thêm quá 8 case trong lượt này.

Mỗi case dùng đúng field sẵn có: id, prompt, rules, failure (một trong Crowded, Boxed, Flat, Invented, Frozen), narrow, references, machine.lint, machine.render, judge. Prompt viết như người dùng gõ, tiếng Anh. Judge là câu yes/no. Yes nghĩa là bài làm đi đúng luật. narrow chỉ lấy component hoặc review khi case là một thay đổi; case mức màn hình thì bỏ field narrow, vì đó là case rộng.

Mỗi case phải khóa được bốn điều trong bài làm: tên component lấy từ bảng "Start from the closest example" của SKILL.md, một size, không có mã màu hex, không có class spacing dạng số (p-4, gap-1.5). machine.lint ghi mã lint tương ứng nếu WOLF_LINT đã bắt được việc đó.

Case mới không được trùng settings-form hay case hẹp đang có. Một case một bẫy.

Chạy, từ gốc repo, không cần API key:

node packages/vibe-test/src/cli.mjs skill --out packages/vibe-test/runs/skill-dry --cases <id1>,<id2> --variants skill-router,skill-routed --judges 1

Lệnh này chỉ ghi kit khi thiếu VIBE_API_BASE. Không gọi model trả phí. runs/ bị gitignore, đừng commit thư mục đó.

Commit một commit: test(skill): add screen intent cases. Không push.

Xong thì trả: id case mới, luật mỗi case, lệnh đã chạy và kit có được ghi không, case nào bạn định thêm rồi bỏ vì trùng.
```

## 3. Một đường cho màn Pro

```
Bạn làm trên werewolf-pro, không phải werewolf-ui. Nếu máy không có checkout werewolf-pro, dừng và nói đường dẫn bạn cần. Không copy mã màn hình sang werewolf-ui.

Mục tiêu: mỗi màn Pro đi một đường cố định. Recipe là kế hoạch. Agent không tự xếp thứ tự bước, không có agent manager, không có researcher, designer, writer riêng.

Đường đó là:
1. Nhận intent người dùng viết.
2. search theo intent. Chọn màn có useWhen khớp. Nếu avoidWhen chỉ sang màn khác, chuyển sang màn đó và dừng tìm.
3. Đọc recipe JSON và guide Markdown của đúng màn đó.
4. Sửa đúng các fill point. Không sửa file ngoài danh sách fill.
5. Chạy npx werewolf-ui lint trên màn đó.
6. Chạy check trên preview local, desktop và 390px, dark và light.
7. Dừng. Ghi Started from, Changed, Checked, Not checked, Missing.

Đối chiếu components/screen-recipe.schema.json bên werewolf-ui và docs/proposals/pro-screen-gate.md. Guide của từng màn là chỗ starter prompt sống. Recipe không lặp lại đoạn prompt.

Việc của bạn: sửa starter prompt trong guide của các màn đã có recipe, cho cùng một đường trên. Giữ nguyên shell, region, fill, data. Nếu một màn chưa có recipe, liệt kê và dừng màn đó, không bịa recipe.

Không thêm tool mới. Không thêm agent thứ hai. Không đổi schema.

Commit local trên werewolf-pro. Không push.

Xong thì trả: màn đã sửa guide, màn chưa có recipe, một prompt mẫu sau khi sửa, và chỗ nào đường trên không chạy được vì search hoặc recipe thiếu field.
```

## 4. Finding lặp thành một test, Joey duyệt

```
Bạn làm trên werewolf-ui. Chỉ đề xuất. Không sửa DESIGN.md, không sửa recipe, không sửa luật skill, không push.

Nguồn: finding của npx werewolf-ui check và MCP check_page. Tên finding hợp lệ chỉ gồm overflow, small-target, heading-in-picture, hidden-text, near-tangent, page-error. Đọc docs/cli.md mục WW_RENDER.

Vào các lần chạy check còn lưu trong repo hoặc do người dùng đưa. Gom theo tên finding. Một finding thành việc khi nó xuất hiện ở hai trang khác nhau, hoặc hai lần trên cùng một trang.

Với mỗi finding đủ ngưỡng, đề xuất đúng một trong hai:
- một assert trong test đang có, nếu lint hoặc render check đã có mã cho việc đó
- một câu yes/no thêm vào judge của một case trong skills/werewolf-design/evals/cases.json, nếu chưa có mã máy

Không làm cả hai cho cùng một finding. Không viết luật mới trong SKILL.md.

Viết đề xuất vào docs/vibe-test/2026-11-18-check-findings.md bằng tiếng Anh, không dấu gạch ngang dài. Mỗi dòng: tên finding, số lần, trang, file test hoặc case id bạn muốn sửa, câu assert hoặc câu judge nguyên văn, vì sao một dòng này đủ.

Commit bản báo cáo đó. Không sửa file khác. Không push. Joey đọc báo cáo rồi mới cho phép sửa test hoặc case.

Xong thì trả: số finding đã thấy, số finding đủ ngưỡng, và với mỗi finding đủ ngưỡng thì một dòng đề xuất.
```
