import type { Lang } from "@/lib/i18n"
import { ANGULAR_SCENARIOS, SAMPLE_SCENARIO, SCENARIO_COVERAGE, WEB_SCENARIOS } from "@/lib/interaction-scenarios"
import type { Doc, Translated } from "./types"

const REPO = "https://github.com/joeynguyen1412/werewolf-ui/blob/main"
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

const LEFT_OUT = WEB_SCENARIOS - ANGULAR_SCENARIOS

const en = {
  title: "Interaction testing",
  description: "The same lists of presses, keys and drags, played by the React, Vue, Svelte and Angular versions of three components.",
  intro:
    "The same behavior in every framework, tested. Today this covers three components: NumberInput, SortableList and Combobox. Their React, Vue, Svelte and Angular versions play the same lists of interactions, and Angular plays the part that applies to it.",
  how: {
    title: "How it works",
    text: [
      "A list holds short scenarios. Each one says what a person does (press, type, drag, press Escape), sometimes what the app changes in between, and what is true afterwards.",
      "Unit tests play the lists against each framework version on every pull request. A second run plays them in Chromium in CI, with the browser's pointer and keyboard input, for React, Vue and Svelte, when related files change.",
      "Writing the lists turned up defects that earlier tests missed, and they were fixed in the components. This is one scenario from the NumberInput list:",
    ],
    meaning:
      "In words: the field is empty, and an input method is still composing \"12\". Enter is pressed, and the app is asked for nothing. The composition ends, Enter is pressed again, and the app is asked for 12.",
  },
  covered: {
    title: "What is covered",
    text: "The number of scenarios each version plays.",
    head: ["Component", "React", "Vue", "Svelte", "Angular"],
    total: "Total",
    where: ["Runs in", "Unit tests, Chromium", "Unit tests, Chromium", "Unit tests, Chromium", "Unit tests"],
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
      "Physical touch devices. Touch is simulated.",
      "Real input methods. Composition is simulated.",
      "Angular in a browser. Its scenarios run in unit tests only.",
      "SwiftUI and Jetpack Compose.",
      "Every other component. A list also checks only what it describes.",
    ],
  },
  check: {
    title: "Check it yourself",
    text: `The lists, the records of what was found, and [how a scenario is written](${REPO}/.claude/skills/verify/interaction-scenarios.md) are in the repository.`,
    head: ["Component", "Scenario lists", "Records"],
  },
}

const vi: typeof en = {
  title: "Kiểm thử tương tác",
  description: "Cùng những danh sách thao tác nhấn, gõ phím và kéo, chạy trên bản React, Vue, Svelte và Angular của ba component.",
  intro:
    "Cùng một component, framework nào cũng hoạt động như nhau, và điều đó được kiểm thử. Hiện mới áp dụng cho ba component: NumberInput, SortableList và Combobox. Bản React, Vue, Svelte và Angular của chúng cùng chạy một bộ danh sách tương tác, riêng Angular chạy phần áp dụng được.",
  how: {
    title: "Cách hoạt động",
    text: [
      "Mỗi danh sách gồm các kịch bản ngắn. Mỗi kịch bản ghi người dùng làm gì (nhấn, gõ, kéo, bấm Escape), đôi khi app thay đổi gì ở giữa chừng, và sau đó điều gì phải đúng.",
      "Unit test chạy các danh sách trên từng bản framework ở mọi pull request. Một lượt chạy thứ hai trên CI chạy lại chúng trong Chromium, bằng thao tác chuột và bàn phím của trình duyệt, cho React, Vue và Svelte, khi các tệp liên quan thay đổi.",
      "Trong lúc viết các danh sách, chúng tôi phát hiện những lỗi mà test cũ bỏ sót, và đã sửa trong component. Đây là một kịch bản trong danh sách của NumberInput:",
    ],
    meaning:
      "Nghĩa là: ô đang trống, bộ gõ còn đang ghép \"12\". Người dùng bấm Enter, app chưa nhận yêu cầu nào. Bộ gõ ghép xong, bấm Enter lần nữa, app được yêu cầu nhận giá trị 12.",
  },
  covered: {
    title: "Phạm vi đã kiểm thử",
    text: "Số kịch bản mỗi bản chạy.",
    head: ["Component", "React", "Vue", "Svelte", "Angular"],
    total: "Tổng",
    where: ["Chạy ở", "Unit test, Chromium", "Unit test, Chromium", "Unit test, Chromium", "Unit test"],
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
      "Thiết bị cảm ứng thật. Thao tác chạm chỉ được giả lập.",
      "Bộ gõ thật. Quá trình ghép chữ chỉ được giả lập.",
      "Angular trên trình duyệt. Kịch bản của Angular chỉ chạy trong unit test.",
      "SwiftUI và Jetpack Compose.",
      "Mọi component còn lại. Mỗi danh sách cũng chỉ kiểm tra đúng những gì nó mô tả.",
    ],
  },
  check: {
    title: "Tự kiểm chứng",
    text: `Các danh sách, ghi chép về những gì đã tìm thấy và [cách viết một kịch bản](${REPO}/.claude/skills/verify/interaction-scenarios.md) đều nằm trong repository.`,
    head: ["Component", "Danh sách kịch bản", "Ghi chép"],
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
      ] },
      { id: "coverage", title: c.covered.title, blocks: [
        { type: "p", text: c.covered.text },
        { type: "table", head: c.covered.head, rows },
        { type: "p", text: c.covered.angular },
      ] },
      { id: "checked", title: c.samples.title, blocks: [{ type: "list", items: c.samples.items }] },
      { id: "differences", title: c.differ.title, blocks: [{ type: "list", items: c.differ.items }] },
      { id: "not-tested", title: c.untested.title, blocks: [{ type: "list", items: c.untested.items }] },
      { id: "check-it", title: c.check.title, blocks: [
        { type: "p", text: c.check.text },
        { type: "table", head: c.check.head, rows: SCENARIO_COVERAGE.map((row) => [row.component, lists(row.lists), records(row.evidence)]) },
      ] },
    ],
  }
}
