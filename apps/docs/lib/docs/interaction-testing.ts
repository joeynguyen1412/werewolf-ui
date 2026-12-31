import type { Lang } from "@/lib/i18n"
import { ANGULAR_CHROMIUM, ANGULAR_SCENARIOS, SAMPLE_SCENARIO, SCENARIO_COVERAGE, WEB_SCENARIOS } from "@/lib/interaction-scenarios"
import type { Doc, Translated } from "./types"

const REPO = "https://github.com/joeynguyen1412/werewolf-ui/blob/main"
const SPHINX = "https://github.com/joeynguyen1412/Sphinx"
const MANUAL = `${REPO}/docs/evidence/sphinx-manual-qa-checklist.md`
const lists = (names: readonly string[]) => names.map((name) => `[${name}](${REPO}/apps/docs/test/${name}-scenarios.json)`).join(", ")
const records = (names: readonly string[]) => names.map((name) => `[${name}](${REPO}/docs/evidence/${name}.md)`).join(", ")

const step = (value: unknown) => JSON.stringify(value).replaceAll(",", ", ")
const SAMPLE = `{
  "name": ${step(SAMPLE_SCENARIO.scenario.name)},
  "props": { "value": null },
  "steps": [
${SAMPLE_SCENARIO.scenario.steps.map((value) => `    ${step(value)}`).join(",\n")}
  ]
}`

const COMPONENTS = SCENARIO_COVERAGE.length
const LEFT_OUT = WEB_SCENARIOS - ANGULAR_SCENARIOS
const inChromium = (and: string) => {
  const names = ANGULAR_CHROMIUM.lists.map((name) => `\`${name}\``)
  return `${names.slice(0, -1).join(", ")} ${and} ${names.at(-1)}`
}

const en = {
  title: "Interaction testing",
  description: `The same lists of presses, keys and drags, played by the React, Vue, Svelte and Angular versions of ${COMPONENTS} components.`,
  intro: `A component should behave the same in every framework, and these tests check that it does. Today ${COMPONENTS} components have shared lists of interactions. Their React, Vue, Svelte and Angular versions play the same lists, and Angular plays the part that applies to it. To test your own components this way, see [Sphinx](#sphinx).`,
  how: {
    title: "How it works",
    text: [
      "A list holds short scenarios. Each one says what a person does (press, type, drag, press Escape), sometimes what the app changes in between, and what is true afterwards.",
      `Unit tests play the lists against each framework version on every pull request. When related files change, CI plays them again in Chromium, with the browser's pointer and keyboard input. React, Vue and Svelte play every list there. Angular plays three so far, ${inChromium("and")}, which make ${ANGULAR_CHROMIUM.scenarios} scenarios.`,
      "This is one scenario from the NumberInput list:",
    ],
    meaning:
      "In words: the field is empty, and an input method is still composing \"12\". Enter is pressed, and the app is asked for nothing. The composition ends, Enter is pressed again, and the app is asked for 12.",
    fixes:
      "Writing the lists turned up defects that earlier tests missed, and they were fixed in the components. Those fixes are in version 0.2.5 and later. The components are files in your own app, so run `npx werewolf-ui@latest update` to see which of yours are behind. The [CLI](/docs/cli) page explains the command.",
  },
  covered: {
    title: "What is covered",
    text: "The number of scenarios each version plays.",
    head: ["Component", "React", "Vue", "Svelte", "Angular"],
    total: "Total",
    where: ["Runs in", "Unit tests, Chromium", "Unit tests, Chromium", "Unit tests, Chromium", "Unit tests, three lists in Chromium"],
    angular: `Angular leaves out ${LEFT_OUT} scenarios. In all but one, the app refuses or caps a change, and an Angular two-way binding keeps what the person picked until the app's value changes. In the other one, the person picks the picked option again, which an Angular model does not report.`,
  },
  samples: {
    title: "Some of what is checked",
    items: [
      "In a Combobox, typing \"da\" finds \"Đà Nẵng\".",
      "While a word is being composed with an input method, as many people do to type Vietnamese, the keys stay with the input method. The Enter that ends the word picks nothing in a Combobox and commits nothing in a NumberInput.",
      "Escape during a drag in a SortableList puts the row back. Inside a Dialog, the Dialog stays open. A separate Chromium check covers the Dialog.",
      "If the app reorders the rows during a drag, the drag ends and the app's order stays.",
      "While a NumberInput step button is held, each step starts from the value the app holds. An app that refuses a step is asked for the same value again. Angular's list leaves this out.",
      "Tab into a Combobox that has a picked option selects its text, so typing replaces it.",
      "With a Dialog open inside a Sheet, Escape closes only the Dialog. The next Escape closes the Sheet.",
      "On a right-to-left page, the left arrow key in a Calendar moves to the next day.",
      "A second finger on a ResizablePanels handle does not interrupt the drag.",
    ],
  },
  differ: {
    title: "Where the frameworks differ",
    items: [
      "Angular: when the app refuses or caps a change, a two-way binding still holds what the person picked.",
      "Svelte: with a one-way `value`, a NumberInput step the app rejects or caps stays in the field, and the next step builds on it. A function binding, `bind:value={() => held, (next) => save(next)}`, behaves like React and Vue.",
      "Svelte: removing a focused NumberInput that holds typed text commits the text. React and Vue drop it.",
    ],
  },
  untested: {
    title: "What is not tested",
    items: [
      "Safari and Firefox.",
      "Screen readers.",
      "Real phones and tablets. Touch is simulated.",
      "Real input methods. Composition is simulated.",
      "Most Angular lists in a browser. Apart from the three above, they run in unit tests only.",
      "SwiftUI and Jetpack Compose.",
      "Components outside the table. Some of them, such as DropdownMenu, ContextMenu, OtpInput, Tokenizer and RichTextEditor, have Chromium checks of their own, but no shared list.",
      "Anything a list does not describe.",
    ],
    manual: `What has to be tried by hand, with real devices, input methods and screen readers, is written down in a [checklist](${MANUAL}). None of it is recorded as done yet.`,
  },
  check: {
    title: "Check it yourself",
    text: `The lists, the records of what was found, and [how a scenario is written](${REPO}/.claude/skills/verify/interaction-scenarios.md) are in the repository.`,
    head: ["Component", "Scenario lists", "Records"],
  },
  sphinx: {
    title: "Test your own components with Sphinx",
    text: [
      `[Sphinx](${SPHINX}) is an open-source skill for AI coding agents. It gives your agent a list of what a component has to get right, including the cases that are easy to forget: Enter while a Vietnamese word is still being composed, Escape inside nested dialogs, or search results that arrive after the person has typed something else. It works with any UI framework, and you don't need Werewolf to use it.`,
      "It grew out of the tests on this page. The scenarios of the first three components, NumberInput, SortableList and Combobox, were gathered into Sphinx, along with cases based on public test suites and accessibility guidelines. Then it was used on Werewolf itself: the lists of the components that came later started from Sphinx, and they turned up more defects to fix.",
      "On December 31, 2026 it had 927 checks and 36 decisions in 85 topics. A check has one correct result. A decision depends on your product, such as whether typing \"da\" should find \"Đà Nẵng\", so the agent asks you instead of guessing.",
      "Sphinx doesn't run tests itself. Your agent writes them with the test setup your project already has and runs them there. Cases that need a screen reader, a real phone or a real input method are marked, so the agent reports them as not verified instead of passed. Those are yours to try by hand.",
    ],
    install: `Install it in your project with this command. It needs Node.js 22.20 or later. The [README](${SPHINX}#install) also has a command for each agent.`,
    ask: "Then ask your agent for it by name, for example:",
    prompt: "Use Sphinx to review our city picker inside the checkout dialog.\nShow me the open decisions first.\nThen write tests with our existing setup and run them on the current code before you change the component.",
  },
}

const vi: typeof en = {
  title: "Kiểm thử tương tác",
  description: `Cùng những danh sách thao tác nhấn, gõ phím và kéo, chạy trên bản React, Vue, Svelte và Angular của ${COMPONENTS} component.`,
  intro: `Cùng một component thì framework nào cũng phải hoạt động như nhau, và các test ở đây kiểm tra điều đó. Hiện có ${COMPONENTS} component dùng chung danh sách tương tác. Bản React, Vue, Svelte và Angular của chúng cùng chạy một bộ danh sách, riêng Angular chạy phần áp dụng được. Muốn kiểm thử component của bạn theo cách này, xem phần [Sphinx](#sphinx).`,
  how: {
    title: "Cách hoạt động",
    text: [
      "Mỗi danh sách gồm các kịch bản ngắn. Mỗi kịch bản ghi người dùng làm gì (nhấn, gõ, kéo, bấm Escape), đôi khi app thay đổi gì ở giữa chừng, và sau đó điều gì phải đúng.",
      `Unit test chạy các danh sách trên từng bản framework ở mọi pull request. Khi các tệp liên quan thay đổi, CI chạy lại chúng trong Chromium, bằng thao tác chuột và bàn phím của trình duyệt. Ở đó React, Vue và Svelte chạy đủ mọi danh sách. Angular mới chạy ba danh sách là ${inChromium("và")}, tổng cộng ${ANGULAR_CHROMIUM.scenarios} kịch bản.`,
      "Đây là một kịch bản trong danh sách của NumberInput:",
    ],
    meaning:
      "Nghĩa là: ô đang trống, bộ gõ còn đang ghép \"12\". Người dùng bấm Enter, app chưa nhận yêu cầu nào. Bộ gõ ghép xong, bấm Enter lần nữa, app được yêu cầu nhận giá trị 12.",
    fixes:
      "Trong lúc viết các danh sách, chúng tôi phát hiện những lỗi mà test cũ bỏ sót và đã sửa trong component. Các bản sửa này có từ phiên bản 0.2.5. Component là file nằm trong app của bạn, nên bạn chạy `npx werewolf-ui@latest update` để xem component nào đã cũ. Trang [CLI](/docs/cli) giải thích lệnh này.",
  },
  covered: {
    title: "Phạm vi đã kiểm thử",
    text: "Số kịch bản mỗi bản chạy.",
    head: ["Component", "React", "Vue", "Svelte", "Angular"],
    total: "Tổng",
    where: ["Chạy ở", "Unit test, Chromium", "Unit test, Chromium", "Unit test, Chromium", "Unit test, ba danh sách trong Chromium"],
    angular: `Angular bỏ qua ${LEFT_OUT} kịch bản. Trừ một kịch bản, còn lại đều là trường hợp app từ chối hoặc giới hạn thay đổi: binding hai chiều của Angular giữ nguyên lựa chọn của người dùng cho đến khi giá trị phía app đổi. Kịch bản còn lại chọn lại đúng mục đang chọn, và model của Angular không báo việc này.`,
  },
  samples: {
    title: "Một vài điều được kiểm tra",
    items: [
      "Trong Combobox, gõ \"da\" là tìm ra \"Đà Nẵng\".",
      "Khi bộ gõ đang ghép một từ, như lúc gõ tiếng Việt, các phím thuộc về bộ gõ. Phím Enter kết thúc từ không chọn gì trong Combobox và không chốt giá trị nào trong NumberInput.",
      "Bấm Escape khi đang kéo một dòng trong SortableList thì dòng về chỗ cũ. Nếu danh sách nằm trong Dialog, Dialog vẫn mở. Phần Dialog được kiểm tra bằng một script Chromium riêng.",
      "Nếu app đổi thứ tự các dòng trong lúc đang kéo, thao tác kéo dừng lại và thứ tự của app được giữ.",
      "Khi giữ nút tăng giảm của NumberInput, mỗi bước tính từ giá trị app đang giữ. App từ chối một bước thì lần sau được hỏi lại đúng giá trị đó. Danh sách của Angular không có phần này.",
      "Tab vào Combobox đã chọn sẵn một mục thì chữ được bôi đen, gõ là thay luôn.",
      "Khi có Dialog mở bên trong Sheet, bấm Escape chỉ đóng Dialog. Bấm Escape lần nữa mới đóng Sheet.",
      "Trên trang viết từ phải sang trái, phím mũi tên trái trong Calendar chuyển sang ngày kế tiếp.",
      "Đang kéo tay nắm của ResizablePanels mà có ngón tay thứ hai chạm vào thì thao tác kéo không bị ngắt.",
    ],
  },
  differ: {
    title: "Chỗ các framework khác nhau",
    items: [
      "Angular: khi app từ chối hoặc giới hạn thay đổi, binding hai chiều vẫn giữ lựa chọn của người dùng.",
      "Svelte: với `value` một chiều, bước của NumberInput bị app từ chối hoặc giới hạn vẫn nằm lại trong ô, và bước sau cộng dồn lên đó. Dùng function binding, `bind:value={() => held, (next) => save(next)}`, thì hoạt động như React và Vue.",
      "Svelte: gỡ một NumberInput đang focus và còn chữ đã gõ thì chữ đó được chốt. React và Vue bỏ đi.",
    ],
  },
  untested: {
    title: "Những gì chưa được kiểm thử",
    items: [
      "Safari và Firefox.",
      "Trình đọc màn hình.",
      "Điện thoại và máy tính bảng thật. Thao tác chạm chỉ được giả lập.",
      "Bộ gõ thật. Quá trình ghép chữ chỉ được giả lập.",
      "Phần lớn danh sách của Angular trên trình duyệt. Ngoài ba danh sách ở trên, số còn lại chỉ chạy trong unit test.",
      "SwiftUI và Jetpack Compose.",
      "Các component không có trong bảng. Một số như DropdownMenu, ContextMenu, OtpInput, Tokenizer và RichTextEditor có bài kiểm tra riêng trong Chromium, nhưng chưa có danh sách dùng chung.",
      "Những gì danh sách không nhắc tới.",
    ],
    manual: `Những gì phải thử bằng tay, với thiết bị, bộ gõ và trình đọc màn hình thật, được ghi trong một [checklist](${MANUAL}). Chưa mục nào được ghi nhận là đã làm.`,
  },
  check: {
    title: "Tự kiểm chứng",
    text: `Các danh sách, ghi chép về những gì đã tìm thấy và [cách viết một kịch bản](${REPO}/.claude/skills/verify/interaction-scenarios.md) đều nằm trong repository.`,
    head: ["Component", "Danh sách kịch bản", "Ghi chép"],
  },
  sphinx: {
    title: "Kiểm thử component của bạn với Sphinx",
    text: [
      `[Sphinx](${SPHINX}) là một skill mã nguồn mở cho AI agent viết code. Nó cho agent biết một component phải làm đúng những gì, kể cả các trường hợp hay bị quên: bấm Enter khi bộ gõ còn đang ghép chữ tiếng Việt, bấm Escape khi có nhiều dialog lồng nhau, hay kết quả tìm kiếm về chậm lúc người dùng đã gõ sang từ khác. Sphinx dùng được với mọi UI framework, không cần cài Werewolf.`,
      "Sphinx bắt đầu từ chính các test trên trang này. Kịch bản của ba component đầu tiên là NumberInput, SortableList và Combobox được gom lại, cộng thêm những trường hợp dựa trên các bộ test và hướng dẫn accessibility công khai. Sau đó Sphinx được dùng ngược lại cho Werewolf: danh sách của các component làm sau đều bắt đầu từ Sphinx, và nhờ vậy lộ ra thêm nhiều lỗi cần sửa.",
      "Tính đến ngày 31/12/2026, Sphinx có 927 mục kiểm tra và 36 mục cần quyết định, chia theo 85 chủ đề. Mục kiểm tra chỉ có một kết quả đúng. Mục cần quyết định thì tùy sản phẩm, ví dụ gõ \"da\" có nên tìm ra \"Đà Nẵng\" không, nên agent sẽ hỏi bạn thay vì tự đoán.",
      "Sphinx không tự chạy test. Agent viết test bằng bộ công cụ mà dự án của bạn đang có, rồi chạy ngay trong dự án. Những trường hợp cần trình đọc màn hình, điện thoại thật hay bộ gõ thật đều được đánh dấu, để agent báo là chưa kiểm tra chứ không tính là đạt. Phần đó bạn cần thử bằng tay.",
    ],
    install: `Bạn cài vào dự án bằng lệnh dưới đây, máy cần Node.js 22.20 trở lên. [README](${SPHINX}#install) có sẵn lệnh riêng cho từng agent.`,
    ask: "Cài xong, bạn gọi tên Sphinx khi nhắn cho agent, ví dụ:",
    prompt: "Dùng Sphinx xem lại ô chọn thành phố trong dialog thanh toán.\nCho tôi xem những mục cần quyết định trước.\nSau đó viết test bằng bộ công cụ sẵn có và chạy trên code hiện tại, rồi mới sửa component.",
  },
}

const copy: Translated<typeof en> = { en, vi }

export function interactionTestingDoc(lang: Lang): Doc {
  const c = copy[lang]
  const rows = [
    ...SCENARIO_COVERAGE.map((row) => [row.component, `${row.web}`, `${row.web}`, `${row.web}`, `${row.angular}`]),
    [c.covered.total, `${WEB_SCENARIOS}`, `${WEB_SCENARIOS}`, `${WEB_SCENARIOS}`, `${ANGULAR_SCENARIOS}`],
    c.covered.where,
  ]
  return {
    path: "/docs/interaction-testing",
    title: c.title,
    description: c.description,
    intro: c.intro,
    sections: [
      { id: "how-it-works", title: c.how.title, blocks: [
        ...c.how.text.map((text) => ({ type: "p" as const, text })),
        { type: "code", lang: "json", code: SAMPLE },
        { type: "p", text: c.how.meaning },
        { type: "p", text: c.how.fixes },
      ] },
      { id: "coverage", title: c.covered.title, blocks: [
        { type: "p", text: c.covered.text },
        { type: "table", head: c.covered.head, rows },
        { type: "p", text: c.covered.angular },
      ] },
      { id: "checked", title: c.samples.title, blocks: [{ type: "list", items: c.samples.items }] },
      { id: "differences", title: c.differ.title, blocks: [{ type: "list", items: c.differ.items }] },
      { id: "not-tested", title: c.untested.title, blocks: [
        { type: "list", items: c.untested.items },
        { type: "p", text: c.untested.manual },
      ] },
      { id: "check-it", title: c.check.title, blocks: [
        { type: "p", text: c.check.text },
        { type: "table", head: c.check.head, rows: SCENARIO_COVERAGE.map((row) => [row.component, lists(row.lists), records(row.evidence)]) },
      ] },
      { id: "sphinx", title: c.sphinx.title, blocks: [
        ...c.sphinx.text.map((text) => ({ type: "p" as const, text })),
        { type: "p", text: c.sphinx.install },
        { type: "code", lang: "bash", code: "npx skills add joeynguyen1412/Sphinx" },
        { type: "p", text: c.sphinx.ask },
        { type: "code", lang: "text", code: c.sphinx.prompt },
      ] },
    ],
  }
}
