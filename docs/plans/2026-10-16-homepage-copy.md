> **Ghi chú:** Đây là nguồn sự thật (source of truth) cho các coding agent khi xây dựng homepage.
> - Dải "Works with / Dùng với" đang chờ kiểm thử với agent thật.
> - Mascot Moon, phần use cases và ô nhập email sẽ làm sau.
> - Hero là ảnh tĩnh do Joey cung cấp.

# Werewolf-UI docs homepage copy (final, 2026-10-16) EN / VI

## Hero
H1: Ship apps that look designed from the first prompt. / Ship app nhìn như có designer, ngay từ prompt đầu tiên.
Sub: Your AI writes the code. Werewolf makes it look right. / AI viết code, Werewolf lo phần đẹp.
Primary CTA: Get Started / Bắt đầu
Secondary: Browse components / Xem components
Copy-prompt box (main way in)
Lead: Paste this into your coding agent. It sets everything up. / Dán đoạn này vào AI agent bạn đang dùng. Nó tự cài phần còn lại.
Button: Copy prompt
Prompt (EN, used for both languages):
Run `npx werewolf-ui@latest init --agent <id> --yes --json`. Use your tool's id: cursor, claude, copilot, windsurf, gemini, cline, or other (Codex and anything else). Don't add --overwrite. If there's a conflict, stop and show me. Then tell me which files were created, updated or unchanged.
Secondary line: Prefer the terminal? `npx werewolf-ui@latest init` / Thích dùng terminal? `npx werewolf-ui@latest init`

## Works with
Works with Cursor, Claude Code, Codex, Copilot, Windsurf, Gemini CLI and Cline / Dùng được với Cursor, Claude Code, Codex, Copilot, Windsurf, Gemini CLI và Cline
[chờ test] None of these tools has been tested inside the agent yet. Cut the list to what Joey actually tests.

## Intro
Same prompt. Different result. / Cùng một prompt, khác hẳn kết quả.
Left is what your AI ships by default. Right is the same prompt with Werewolf installed. Same app, just with real spacing, real contrast and components that match. / Bên trái là UI AI tự làm. Bên phải là cùng prompt đó, có cài Werewolf. Vẫn app đó, chỉ là khoảng cách, độ tương phản và component đã khớp nhau.

## Features: What's in the box / Có gì bên trong
- Tokens: Color, radius and spacing by role, so changing a theme doesn't break anything. / Màu, bo góc, khoảng cách đặt theo vai trò, đổi theme không vỡ.
- Components: React + Tailwind v4, copied into your project. You own the code. / React và Tailwind v4, copy thẳng vào dự án, code là của bạn.
- CLI: One command sets up tokens and agent rules. / Một lệnh là có token và rule cho agent.
- Agent rules: `init` writes rules your coding agent reads before it touches UI. / `init` ghi rule để agent đọc trước khi động vào UI.
- MCP: Your agent looks up the right component instead of guessing. / Agent tra đúng component thay vì đoán.
- Bilingual docs: English and Vietnamese, written so both people and AI can read them. / Docs tiếng Anh và tiếng Việt, người đọc được, AI cũng đọc được.

## Guides: Start here / Bắt đầu từ đây
- Installation: Add Werewolf to a new or existing project. / Cài đặt: Thêm Werewolf vào dự án mới hoặc dự án đang có.
- Foundations: Color, type, radius and the rules behind them. / Nền tảng: Màu, chữ, bo góc và quy tắc đằng sau.
- Components: Every component with live examples. / Components: Toàn bộ component kèm ví dụ chạy thật.

## FAQ
1. What is Werewolf? / Werewolf là gì?
A design system made for building with AI. Tokens, components and rules your coding agent follows. / Một design system làm cho việc build bằng AI. Có token, component và rule để agent làm theo.
2. Which AI tools does it work with? / Dùng với AI tool nào?
`init` creates rules for Cursor, Claude Code, Codex, Copilot, Windsurf, Gemini CLI and Cline. / `init` tạo rule cho Cursor, Claude Code, Codex, Copilot, Windsurf, Gemini CLI và Cline.
3. Why not just prompt "make it look nice"? / Sao không prompt "làm đẹp vào" là xong?
That prompt gives a different look every time. Werewolf gives your agent the same rules every time, so screen 10 matches screen 1. / Prompt đó mỗi lần ra một kiểu. Werewolf đưa agent cùng một bộ rule, nên màn thứ 10 vẫn khớp màn đầu tiên.
4. Do I need to know design? / Có cần biết design không?
No. The design decisions are already in the tokens and rules. / Không. Phần quyết định design đã nằm sẵn trong token và rule.
5. How do I start, and what stack does it need? / Bắt đầu thế nào, cần stack gì?
Easiest way: copy the prompt above into your AI tool and let it run `init`. Components and the CLI need React 19 and Tailwind v4 (Next.js or Vite). Tokens also export to CSS, JSON, SwiftUI and Compose. / Cách dễ nhất: copy prompt ở trên dán vào AI tool, để nó tự chạy `init`. Component và CLI cần React 19 và Tailwind v4 (Next.js hoặc Vite). Token còn xuất được ra CSS, JSON, SwiftUI và Compose.

## Final banner
Title: repeat H1
CTA: Get Started / Bắt đầu
(Email signup: on hold, Joey adds later)

## Moon
Empty: Nothing here yet. Moon's saving energy for your 2am ship. / Chưa có gì ở đây. Moon đang ngủ bù, để dành sức cho lần ship lúc 2 giờ sáng.
404: Moon was half asleep and couldn't find this page either. / Moon đang ngái ngủ, tìm mãi cũng không thấy trang này.
Button: Back to home / Về trang chủ
