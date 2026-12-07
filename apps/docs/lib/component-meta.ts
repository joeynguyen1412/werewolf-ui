import type { Lang } from "@/lib/i18n"

// SEO meta descriptions (140-160 chars, NFC) for every registry:ui component page, in registry order.
// Separate from registry.json descriptions and vi-copy card blurbs so component cards and llms.txt stay concise.
export const COMPONENT_META_DESCRIPTIONS: Record<string, Record<Lang, string>> = {
  button: {
    en: "Button triggers an action in React, SwiftUI and Jetpack Compose. Icon-only buttons stay accessible with a required label, and a loading button keeps focus.",
    vi: "Button kích hoạt một hành động trong React, SwiftUI và Jetpack Compose. Nút chỉ có icon vẫn dễ tiếp cận nhờ nhãn bắt buộc, nút đang tải không làm mất tiêu điểm.",
  },
  "button-group": {
    en: "ButtonGroup joins related buttons in React, SwiftUI and Jetpack Compose. Screen readers hear what the group is for, and each button keeps its own name.",
    vi: "ButtonGroup gộp các nút liên quan thành một khối trong React, SwiftUI và Jetpack Compose. Trình đọc màn hình biết nhóm dùng để làm gì, mỗi nút giữ tên riêng.",
  },
  input: {
    en: "Input is a single-line text field in React, SwiftUI and Jetpack Compose. Text stays 16px on touch screens, so iOS Safari does not zoom in when you focus it.",
    vi: "Input là ô nhập văn bản một dòng trong React, SwiftUI và Jetpack Compose. Chữ cỡ 16px trên màn hình cảm ứng nên iOS Safari không tự phóng to khi chọn ô.",
  },
  "number-input": {
    en: "NumberInput is a formatted numeric field in React, SwiftUI and Jetpack Compose. It shows the value in your locale, and screen readers hear that same text.",
    vi: "NumberInput là ô nhập số có định dạng trong React, SwiftUI và Jetpack Compose. Giá trị theo ngôn ngữ người dùng, trình đọc màn hình đọc đúng chuỗi đó.",
  },
  counter: {
    en: "Counter is a compact count for guests, seats and items in React, SwiftUI and Jetpack Compose. Type a value, or use the named plus and minus buttons.",
    vi: "Counter là bộ đếm số nguyên gọn cho khách, chỗ ngồi và món hàng, trong React, SwiftUI và Jetpack Compose. Nhập số trực tiếp hoặc dùng nút cộng và trừ có tên.",
  },
  "otp-input": {
    en: "OtpInput is a one-time code field in React, SwiftUI and Jetpack Compose. It is one real input, so a code from a verification SMS can fill in automatically.",
    vi: "OtpInput là ô nhập mã dùng một lần trong React, SwiftUI và Jetpack Compose. Đây là một ô nhập thật, nên mã từ tin nhắn SMS xác minh có thể tự điền vào.",
  },
  "phone-input": {
    en: "PhoneInput is a telephone field for React with a searchable country dial-code picker. Typing filters countries by name, ISO code or dial code.",
    vi: "PhoneInput là ô nhập số điện thoại cho React, kèm bộ chọn mã quốc gia có tìm kiếm. Khi gõ, danh sách quốc gia được lọc theo tên, mã ISO hoặc mã vùng quay số.",
  },
  select: {
    en: "Select picks one value from a list in React, SwiftUI and Jetpack Compose. The list marks the current value, and each group is announced by its heading.",
    vi: "Select chọn một giá trị từ danh sách trong React, SwiftUI và Jetpack Compose. Danh sách đánh dấu giá trị hiện tại, và mỗi nhóm được đọc kèm tiêu đề của nó.",
  },
  tabs: {
    en: "Tabs switch between panels in place in React, SwiftUI and Jetpack Compose. Choose underline or segmented, and icon-only tabs stay named for screen readers.",
    vi: "Tabs chuyển giữa các panel ngay tại chỗ trong React, SwiftUI và Jetpack Compose. Chọn underline hoặc segmented, tab chỉ có icon vẫn có tên để đọc.",
  },
  calendar: {
    en: "Calendar is a month grid for picking a date or range in React, SwiftUI and Jetpack Compose. Arrow keys move between days, and the month caption is read out.",
    vi: "Calendar là lưới tháng để chọn ngày hoặc khoảng ngày trong React, SwiftUI và Jetpack Compose. Phím mũi tên di chuyển giữa các ngày, tiêu đề tháng được đọc.",
  },
  "date-picker": {
    en: "DatePicker opens a Calendar from a field to pick a date or range in React, SwiftUI and Jetpack Compose. Focus returns to the field once a date is picked.",
    vi: "DatePicker mở Calendar từ một ô nhập để chọn ngày hoặc khoảng ngày trong React, SwiftUI và Jetpack Compose. Chọn xong, tiêu điểm quay về ô nhập.",
  },
  "time-picker": {
    en: "TimePicker picks a time of day from a field in React, SwiftUI and Jetpack Compose. Hours and minutes are two lists, and the value is a 24-hour HH:mm string.",
    vi: "TimePicker chọn giờ trong ngày từ một ô nhập trong React, SwiftUI và Jetpack Compose. Giờ và phút là hai danh sách, giá trị là chuỗi HH:mm theo kiểu 24 giờ.",
  },
  card: {
    en: "Card is a bordered surface that groups related content in React, SwiftUI and Jetpack Compose. Choose the outline or sunken variant to fit the layout.",
    vi: "Card là bề mặt có viền để nhóm nội dung liên quan trong React, SwiftUI và Jetpack Compose. Chọn kiểu outline hoặc sunken cho phù hợp với bố cục của bạn.",
  },
  carousel: {
    en: "Carousel shows one slide at a time in React, SwiftUI and Jetpack Compose. Hidden slides stay out of the tab order, and loop wraps the last slide to the first.",
    vi: "Carousel hiển thị từng slide một trong React, SwiftUI và Jetpack Compose. Slide đang ẩn nằm ngoài thứ tự Tab, và loop nối slide cuối quay về slide đầu.",
  },
  dialog: {
    en: "Dialog is a modal window in React, SwiftUI and Jetpack Compose. It keeps focus inside, closes on Escape, and returns focus to the button that opened it.",
    vi: "Dialog là cửa sổ modal trong React, SwiftUI và Jetpack Compose. Nó giữ tiêu điểm bên trong, đóng bằng phím Escape và trả tiêu điểm về nút đã mở nó.",
  },
  "alert-dialog": {
    en: "AlertDialog asks users to confirm a destructive action in React, SwiftUI and Jetpack Compose. Focus starts on Cancel, so a stray Enter destroys nothing.",
    vi: "AlertDialog yêu cầu xác nhận một hành động phá hủy trong React, SwiftUI và Jetpack Compose. Tiêu điểm bắt đầu ở Cancel nên lỡ nhấn Enter cũng an toàn.",
  },
  badge: {
    en: "Badge is a compact status or category label in React, SwiftUI and Jetpack Compose. Pick a soft fill or outline, and a dot-only badge still gets a name.",
    vi: "Badge là nhãn trạng thái hoặc danh mục gọn trong React, SwiftUI và Jetpack Compose. Chọn nền nhạt hoặc viền, badge chỉ có chấm vẫn có tên để đọc.",
  },
  token: {
    en: "Token is a pill that names a design token or short value in React, SwiftUI and Jetpack Compose. Its remove button is named with the value it removes.",
    vi: "Token là nhãn dạng viên thuốc để gọi tên một design token hoặc giá trị ngắn trong React, SwiftUI và Jetpack Compose. Nút xóa được đặt tên kèm giá trị.",
  },
  avatar: {
    en: "Avatar shows a person, team or workspace as a photo or initials in React, SwiftUI and Jetpack Compose. Initials appear if the photo fails to load.",
    vi: "Avatar hiển thị một người, nhóm hoặc workspace bằng ảnh hoặc chữ cái đầu trong React, SwiftUI và Jetpack Compose. Chữ cái đầu hiện ra nếu ảnh không tải được.",
  },
  "avatar-stack": {
    en: "AvatarStack overlaps a few avatars in a row, with +N for the rest, in React, SwiftUI and Jetpack Compose. Screen readers hear one named image for the group.",
    vi: "AvatarStack xếp chồng vài avatar thành một hàng, kèm +N, trong React, SwiftUI và Jetpack Compose. Trình đọc màn hình đọc cả nhóm như một ảnh có tên.",
  },
  "group-avatar": {
    en: "GroupAvatar shows a group chat or team as one tile of small avatars in React, SwiftUI and Jetpack Compose. Screen readers hear the group name once.",
    vi: "GroupAvatar hiển thị nhóm chat hoặc đội ngũ bằng một ô gồm các avatar nhỏ trong React, SwiftUI và Jetpack Compose. Trình đọc màn hình chỉ đọc tên nhóm một lần.",
  },
  label: {
    en: "Label is the visible name of a form control in React, SwiftUI and Jetpack Compose. Pressing it focuses the control, and the Required note is text, not color.",
    vi: "Label là tên hiển thị của ô nhập trong React, SwiftUI và Jetpack Compose. Bấm vào nhãn sẽ chọn ô nhập, và ghi chú bắt buộc viết bằng chữ, không chỉ bằng màu.",
  },
  field: {
    en: "Field ties a label, a control, a description and an error together in React, SwiftUI and Jetpack Compose. Screen readers read all of them with the control.",
    vi: "Field gắn nhãn, ô nhập, mô tả và lỗi thành một trường biểu mẫu trong React, SwiftUI và Jetpack Compose. Trình đọc màn hình đọc đủ cả bốn cùng ô nhập.",
  },
  tooltip: {
    en: "Tooltip shows a short text hint on hover and keyboard focus in React, SwiftUI and Jetpack Compose. Keyboard users get the same hint as mouse users.",
    vi: "Tooltip hiện gợi ý ngắn khi di chuột và khi chọn bằng bàn phím trong React, SwiftUI và Jetpack Compose. Người dùng bàn phím nhận gợi ý như người dùng chuột.",
  },
  textarea: {
    en: "Textarea is a multi-line text field in React, SwiftUI and Jetpack Compose. An invalid state pairs the border with error text, not color alone.",
    vi: "Textarea là ô nhập nhiều dòng cho mô tả và bình luận trong React, SwiftUI và Jetpack Compose. Trạng thái lỗi có chữ báo lỗi, không chỉ đổi màu viền ô nhập.",
  },
  checkbox: {
    en: "Checkbox turns one option on or off in React, SwiftUI and Jetpack Compose. It can show a partly on state for a group, which screen readers read as mixed.",
    vi: "Checkbox bật hoặc tắt một tùy chọn trong React, SwiftUI và Jetpack Compose. Có thể hiện trạng thái bật một phần cho cả nhóm, trình đọc màn hình đọc là hỗn hợp.",
  },
  "radio-group": {
    en: "RadioGroup lets users pick one option from a few they compare side by side, in React, SwiftUI and Jetpack Compose. Choose the default or card variant.",
    vi: "RadioGroup cho người dùng chọn một trong vài tùy chọn đặt cạnh nhau để so sánh, trong React, SwiftUI và Jetpack Compose. Có kiểu default và card.",
  },
  rating: {
    en: "Rating picks or shows a score on a star scale in React, SwiftUI and Jetpack Compose. It supports half steps, and values read like 3.5 of 5 stars.",
    vi: "Rating chọn hoặc hiển thị điểm bằng thang sao trong React, SwiftUI và Jetpack Compose. Hỗ trợ nửa sao, giá trị được đọc ra dạng 3,5 trên 5 sao.",
  },
  switch: {
    en: "Switch turns a setting on or off at once in React, SwiftUI and Jetpack Compose. State shows by thumb position as well as color, so color is never the only cue.",
    vi: "Switch bật hoặc tắt một cài đặt ngay lập tức trong React, SwiftUI và Jetpack Compose. Trạng thái thể hiện bằng vị trí nút trượt, không chỉ bằng màu của nút.",
  },
  separator: {
    en: "Separator is a thin line that splits content into groups in React, SwiftUI and Jetpack Compose. Screen readers skip it by default, and it can carry a label.",
    vi: "Separator là đường kẻ mảnh chia nội dung thành các nhóm trong React, SwiftUI và Jetpack Compose. Trình đọc màn hình bỏ qua mặc định, và có thể thêm nhãn.",
  },
  skeleton: {
    en: "Skeleton holds the place of content while it loads in React, SwiftUI and Jetpack Compose. It pulses only when motion is allowed, and screen readers skip it.",
    vi: "Skeleton giữ chỗ cho nội dung khi đang tải trong React, SwiftUI và Jetpack Compose. Nó chỉ nhấp nháy khi cho phép chuyển động, và trình đọc màn hình bỏ qua.",
  },
  spinner: {
    en: "Spinner shows that work is running when the amount is unknown, in React, SwiftUI and Jetpack Compose. A hidden label tells screen readers what is loading.",
    vi: "Spinner cho biết tác vụ đang chạy khi chưa biết tiến độ, trong React, SwiftUI và Jetpack Compose. Nhãn ẩn cho trình đọc màn hình biết đang tải gì.",
  },
  stepper: {
    en: "Stepper shows the steps of a flow and where the user is, in React, SwiftUI and Jetpack Compose. Finished steps are buttons that go back, with states as words.",
    vi: "Stepper hiển thị các bước của một quy trình và vị trí hiện tại, trong React, SwiftUI và Jetpack Compose. Bước đã xong là nút quay lại, trạng thái đọc bằng chữ.",
  },
  timeline: {
    en: "Timeline lists events in order, like an order history, in React, SwiftUI and Jetpack Compose. Status adds words after the title, so color is not the only cue.",
    vi: "Timeline liệt kê sự kiện theo thứ tự, như lịch sử đơn hàng, trong React, SwiftUI và Jetpack Compose. Trạng thái thêm chữ sau tiêu đề, nên không chỉ dựa vào màu.",
  },
  logo: {
    en: "Logo shows the Werewolf mark, other brand marks and country flags at icon sizes in React. With a label it reads as one named image to screen readers.",
    vi: "Logo hiển thị biểu tượng Werewolf, logo thương hiệu khác và cờ quốc gia ở cỡ icon trong React. Khi có nhãn, trình đọc màn hình đọc nó như một ảnh có tên.",
  },
  progress: {
    en: "Progress shows how much of a task is done, as a bar, circle or half circle, in React, SwiftUI and Jetpack Compose. It is always named and reads out a percent.",
    vi: "Progress cho biết tác vụ đã xong bao nhiêu, dạng thanh, vòng tròn hoặc nửa vòng tròn, trong React, SwiftUI và Jetpack Compose. Luôn có tên, đọc ra phần trăm.",
  },
  popover: {
    en: "Popover is a small panel by its button in React, SwiftUI and Jetpack Compose. It closes on Escape or an outside press, and the button reports when open.",
    vi: "Popover là bảng nhỏ gắn với nút mở nó trong React, SwiftUI và Jetpack Compose. Nó đóng khi nhấn Escape hoặc bấm ra ngoài, và nút mở báo trạng thái đang mở.",
  },
  "dropdown-menu": {
    en: "DropdownMenu is a list of actions behind a button, in React, SwiftUI and Jetpack Compose. Arrow keys move through items, and Escape returns focus to the button.",
    vi: "DropdownMenu là danh sách hành động nằm sau một nút, trong React, SwiftUI và Jetpack Compose. Phím mũi tên duyệt các mục, Escape trả tiêu điểm về nút mở.",
  },
  sheet: {
    en: "Sheet is a dialog that slides in from a screen edge in React, SwiftUI and Jetpack Compose. It keeps focus inside, closes on Escape, and always has a title.",
    vi: "Sheet là hộp thoại trượt vào từ cạnh màn hình trong React, SwiftUI và Jetpack Compose. Nó giữ tiêu điểm bên trong, đóng bằng Escape và luôn có tiêu đề.",
  },
  sidebar: {
    en: "Sidebar is app navigation beside the page in React, and collapses to an icon rail. On small screens it opens in a Sheet, and the current page is marked.",
    vi: "Sidebar là thanh điều hướng ứng dụng bên cạnh trang trong React, thu gọn được thành cột icon. Trên màn hình nhỏ nó mở trong Sheet, trang hiện tại được đánh dấu.",
  },
  slider: {
    en: "Slider picks a number or a range by dragging a knob in React, SwiftUI and Jetpack Compose. Screen readers hear a formatted value, not a bare number.",
    vi: "Slider chọn một số hoặc một khoảng bằng cách kéo núm trong React, SwiftUI và Jetpack Compose. Trình đọc màn hình đọc giá trị đã định dạng, không chỉ con số.",
  },
  "color-picker": {
    en: "ColorPicker picks any color in React, SwiftUI and Jetpack Compose, with a color area, a hue bar and a hex field. Screen reader users can type the hex value.",
    vi: "ColorPicker chọn bất kỳ màu nào trong React, SwiftUI và Jetpack Compose, với vùng màu, thanh sắc độ và ô hex. Người dùng trình đọc màn hình có thể nhập mã hex.",
  },
  accordion: {
    en: "Accordion is a stack of sections that open in place in React, SwiftUI and Jetpack Compose. Each title is a button in a real heading that reports if it is open.",
    vi: "Accordion là chồng các mục mở ngay tại chỗ trong React, SwiftUI và Jetpack Compose. Mỗi tiêu đề là một nút trong heading thật, báo mục đang mở hay đóng.",
  },
  toast: {
    en: "Toast is a short message about something the user just did, in React, SwiftUI and Jetpack Compose. It is announced politely and never takes focus.",
    vi: "Toast là thông báo ngắn về việc người dùng vừa làm, trong React, SwiftUI và Jetpack Compose. Nó được đọc nhẹ nhàng và không bao giờ chiếm tiêu điểm.",
  },
  breadcrumb: {
    en: "Breadcrumb shows the path from the top of the app to the current page in React, SwiftUI and Jetpack Compose. The current page is marked for screen readers.",
    vi: "Breadcrumb hiển thị đường dẫn từ đầu ứng dụng đến trang hiện tại trong React, SwiftUI và Jetpack Compose. Trang hiện tại được đánh dấu cho trình đọc màn hình.",
  },
  pagination: {
    en: "Pagination moves between pages of a long list or table in React, SwiftUI and Jetpack Compose. Each page is named, and the current one stands out beyond color.",
    vi: "Pagination chuyển giữa các trang của danh sách hoặc bảng dài trong React, SwiftUI và Jetpack Compose. Mỗi trang có tên, trang hiện tại nổi bật hơn chỉ nhờ màu.",
  },
  table: {
    en: "Table shows rows of data you compare along columns in React, SwiftUI and Jetpack Compose. Screen readers read each cell with its column header.",
    vi: "Table hiển thị các dòng dữ liệu để so sánh theo cột trong React, SwiftUI và Jetpack Compose. Trình đọc màn hình đọc từng ô kèm tiêu đề cột của nó.",
  },
  tokenizer: {
    en: "Tokenizer collects short values like emails and tags as tokens in React, SwiftUI and Jetpack Compose. Press Enter to add one, Backspace to remove the last.",
    vi: "Tokenizer gom các giá trị ngắn như email và tag thành token trong React, SwiftUI và Jetpack Compose. Nhấn Enter để thêm, Backspace để xóa token cuối.",
  },
  combobox: {
    en: "Combobox picks one value from a long list by typing to filter in React, SwiftUI and Jetpack Compose. Arrow keys move through matches and Enter picks one.",
    vi: "Combobox chọn một giá trị từ danh sách dài bằng cách gõ để lọc trong React, SwiftUI và Jetpack Compose. Phím mũi tên duyệt kết quả, Enter để chọn.",
  },
  metadata: {
    en: "Metadata shows label and value pairs that describe one item in React, SwiftUI and Jetpack Compose. As a description list, it reads each label with its value.",
    vi: "Metadata hiển thị các cặp nhãn và giá trị mô tả một mục trong React, SwiftUI và Jetpack Compose. Đây là danh sách mô tả nên mỗi nhãn được đọc cùng giá trị.",
  },
  alert: {
    en: "Alert is an inline banner with a title, body and actions in React, SwiftUI and Jetpack Compose. Choose info, success, warning or danger for the message.",
    vi: "Alert là banner nội dòng gồm tiêu đề, nội dung và hành động trong React, SwiftUI và Jetpack Compose. Chọn info, success, warning hoặc danger theo thông điệp.",
  },
  kbd: {
    en: "Kbd shows a keyboard shortcut hint in React, SwiftUI and Jetpack Compose. KbdGroup lays out a key sequence, and symbols such as the command key can be named.",
    vi: "Kbd hiển thị gợi ý phím tắt trong React, SwiftUI và Jetpack Compose. KbdGroup sắp xếp chuỗi phím, và các ký hiệu như phím command có thể được đặt tên.",
  },
  image: {
    en: "Image never shows an empty box in React, SwiftUI and Jetpack Compose. A blurred preview shows first, then the full image fades in, unless motion is reduced.",
    vi: "Image không bao giờ hiện khung trống trong React, SwiftUI và Jetpack Compose. Bản mờ hiện trước rồi ảnh đầy đủ hiện dần, trừ khi người dùng giảm chuyển động.",
  },
  toggle: {
    en: "Toggle is a button that turns a formatting option or view mode on or off, in React, SwiftUI and Jetpack Compose. Screen readers hear its on or off state.",
    vi: "Toggle là nút bật hoặc tắt một tùy chọn định dạng hay chế độ xem, trong React, SwiftUI và Jetpack Compose. Trình đọc màn hình đọc được trạng thái bật hoặc tắt.",
  },
  "toggle-group": {
    en: "ToggleGroup is a named group of toggle buttons in React, SwiftUI and Jetpack Compose. Arrow keys move focus without changing the current selection.",
    vi: "ToggleGroup là nhóm nút bật tắt có tên trong React, SwiftUI và Jetpack Compose. Phím mũi tên di chuyển tiêu điểm mà không đổi lựa chọn hiện tại.",
  },
  toolbar: {
    en: "Toolbar is a row of controls that act on one thing, such as an editor's formatting buttons, in React. It is one Tab stop, and arrow keys move between controls.",
    vi: "Toolbar là hàng điều khiển tác động lên cùng một đối tượng, như nút định dạng của trình soạn thảo, trong React. Chỉ một điểm dừng Tab, phím mũi tên chuyển nút.",
  },
  tree: {
    en: "Tree shows nested items that open and close, like a file tree or an outline, in React. Arrow keys move through rows, and typing jumps to a name.",
    vi: "Tree hiển thị các mục lồng nhau mở và đóng được, như cây tệp hoặc dàn ý, trong React. Phím mũi tên duyệt các dòng, gõ chữ sẽ nhảy tới tên tương ứng.",
  },
  link: {
    en: "Link is a navigation link in React, SwiftUI and Jetpack Compose. It always stays underlined, so it is easy to spot without relying on color alone.",
    vi: "Link là liên kết điều hướng trong React, SwiftUI và Jetpack Compose. Liên kết luôn có gạch chân nên dễ nhận ra, không phải chỉ dựa vào màu sắc.",
  },
  "empty-state": {
    en: "EmptyState explains an empty result with a title, description and action in React, SwiftUI and Jetpack Compose. It is a named section for screen readers.",
    vi: "EmptyState giải thích một kết quả trống bằng tiêu đề, mô tả và hành động trong React, SwiftUI và Jetpack Compose. Nó là một mục có tên cho trình đọc màn hình.",
  },
  command: {
    en: "Command is a command palette in React for finding and running actions by typing. Use it inline or in a dialog, with grouped results and keyboard navigation.",
    vi: "Command là command palette trong React để tìm và chạy hành động bằng cách gõ. Dùng nội dòng hoặc trong hộp thoại, kết quả theo nhóm, điều hướng bằng bàn phím.",
  },
  "scroll-area": {
    en: "ScrollArea is a scrolling region with a thin themed scrollbar in React. Native scrolling stays, so wheel, touch and find-in-page keep working.",
    vi: "ScrollArea là vùng cuộn có thanh cuộn mảnh theo giao diện trong React. Cuộn gốc vẫn giữ nguyên nên con lăn, cảm ứng và tìm trong trang vẫn hoạt động.",
  },
  "hover-card": {
    en: "HoverCard shows a preview card when a link is hovered or focused, in React. The link still works on its own, and on touch a tap just follows the link.",
    vi: "HoverCard hiển thị thẻ xem trước khi di chuột hoặc chọn một liên kết, trong React. Liên kết vẫn dùng được riêng, và trên cảm ứng chạm sẽ mở liên kết.",
  },
  "context-menu": {
    en: "ContextMenu opens at the pointer on right click or long press in React, SwiftUI and Jetpack Compose. It shares DropdownMenu items and opens by keyboard too.",
    vi: "ContextMenu mở tại con trỏ khi nhấp chuột phải hoặc nhấn giữ trong React, SwiftUI và Jetpack Compose. Dùng chung mục với DropdownMenu, mở được bằng phím.",
  },
  "bottom-nav": {
    en: "BottomNav is a floating navigation bar with three to five top-level places in React, SwiftUI and Jetpack Compose. The active item is marked for screen readers.",
    vi: "BottomNav là thanh điều hướng nổi với ba đến năm mục chính trong React, SwiftUI và Jetpack Compose. Mục đang chọn được đánh dấu cho trình đọc màn hình.",
  },
  "data-trend": {
    en: "DataTrend shows a metric with its value and change in React, SwiftUI and Jetpack Compose. Direction is shown by arrow and text, not by color alone.",
    vi: "DataTrend hiển thị một chỉ số cùng giá trị và mức thay đổi trong React, SwiftUI và Jetpack Compose. Hướng tăng giảm có mũi tên và chữ, không chỉ có màu.",
  },
  chart: {
    en: "Chart has eleven typed chart forms in React, SwiftUI and Jetpack Compose. Every chart keeps an accessible data table, so the data is never only in the picture.",
    vi: "Chart có mười một dạng biểu đồ trong React, SwiftUI và Jetpack Compose. Mọi biểu đồ đều giữ một bảng dữ liệu dễ tiếp cận, nên dữ liệu không chỉ nằm trong hình.",
  },
  checklist: {
    en: "Checklist is a titled list of tasks with a progress bar, like getting-started steps, in React, SwiftUI and Jetpack Compose. Each task is a named checkbox.",
    vi: "Checklist là danh sách việc có tiêu đề và thanh tiến độ, như các bước làm quen, trong React, SwiftUI và Jetpack Compose. Mỗi việc là một checkbox có tên.",
  },
  "sortable-list": {
    en: "SortableList lets users reorder rows by dragging a handle or by keyboard in React, SwiftUI and Jetpack Compose. Each move is announced with its new position.",
    vi: "SortableList cho phép sắp xếp lại các dòng bằng tay cầm hoặc bàn phím trong React, SwiftUI và Jetpack Compose. Mỗi lần di chuyển được đọc kèm vị trí mới.",
  },
  navbar: {
    en: "Navbar is site navigation across the top of the page in React, with a brand, links, one submenu level and actions. It turns into a side menu when narrow.",
    vi: "Navbar là thanh điều hướng đầu trang trong React, gồm thương hiệu, liên kết, một cấp menu con và các hành động. Khi hẹp, nó chuyển thành menu trượt từ cạnh.",
  },
  "resizable-panels": {
    en: "ResizablePanels splits space between panels in React. Drag the handle or use arrow keys, and each handle is a named separator for screen readers.",
    vi: "ResizablePanels chia không gian giữa các panel trong React. Kéo thanh chia hoặc dùng phím mũi tên, mỗi thanh chia có tên cho trình đọc màn hình.",
  },
  "message-list": {
    en: "MessageList is the scrolling log of a conversation in React, SwiftUI and Jetpack Compose. It follows new messages, and screen readers hear them on arrival.",
    vi: "MessageList là nhật ký cuộn của một cuộc trò chuyện trong React, SwiftUI và Jetpack Compose. Nó bám theo tin mới, và trình đọc màn hình đọc tin khi vừa đến.",
  },
  "message-bubble": {
    en: "MessageBubble is one chat message with author, reactions, time and delivery status in React, SwiftUI and Jetpack Compose. The author is read before the text.",
    vi: "MessageBubble là một tin nhắn chat gồm tác giả, biểu cảm, giờ và trạng thái gửi trong React, SwiftUI và Jetpack Compose. Tên tác giả được đọc trước nội dung.",
  },
  composer: {
    en: "Composer is the message field under a chat in React, SwiftUI and Jetpack Compose. Enter sends, Shift+Enter adds a line, and send becomes stop while pending.",
    vi: "Composer là ô soạn tin nhắn dưới khung chat trong React, SwiftUI và Jetpack Compose. Enter để gửi, Shift+Enter xuống dòng, nút gửi thành nút dừng khi đang chờ.",
  },
  "file-upload": {
    en: "FileUpload is a dropzone for picking files in React. Drag files in or press Enter to open the picker, and rejected files come back with a reason.",
    vi: "FileUpload là vùng thả để chọn tệp trong React. Kéo tệp vào hoặc nhấn Enter để mở hộp chọn tệp, và tệp bị từ chối sẽ kèm theo lý do cụ thể cho bạn.",
  },
  "attachment-preview": {
    en: "AttachmentPreview shows a file attached to a message, with name, size and progress, in React, SwiftUI and Jetpack Compose. Its remove button names the file.",
    vi: "AttachmentPreview hiển thị tệp đính kèm tin nhắn với tên, dung lượng và tiến độ trong React, SwiftUI và Jetpack Compose. Nút xóa được đặt tên theo tệp.",
  },
  "code-block": {
    en: "CodeBlock is a block of code to read and copy in React, SwiftUI and Jetpack Compose. The copy button says when it has copied, and long lines scroll or wrap.",
    vi: "CodeBlock là khối mã để đọc và sao chép trong React, SwiftUI và Jetpack Compose. Nút sao chép báo khi đã chép xong, và dòng dài có thể cuộn hoặc xuống dòng.",
  },
  list: {
    en: "List is a vertical list of rows for records and settings in React, SwiftUI and Jetpack Compose. Choose grouped or cards, and rows can be links or buttons.",
    vi: "List là danh sách dọc gồm các dòng cho bản ghi và cài đặt trong React, SwiftUI và Jetpack Compose. Chọn grouped hoặc cards, dòng có thể là liên kết hoặc nút.",
  },
  "conversation-list": {
    en: "ConversationList is a named list of chats with avatar, last message and unread count, in React, SwiftUI and Jetpack Compose. The open chat is marked too.",
    vi: "ConversationList là danh sách chat có tên, gồm avatar, tin nhắn cuối và số tin chưa đọc, trong React, SwiftUI và Jetpack Compose. Chat đang mở được đánh dấu.",
  },
  "message-actions": {
    en: "MessageActions is the toolbar a message shows on hover, focus or tap in React, SwiftUI and Jetpack Compose. Each icon button is named and has a tooltip.",
    vi: "MessageActions là thanh công cụ của tin nhắn khi di chuột, chọn hoặc chạm, trong React, SwiftUI và Jetpack Compose. Mỗi nút icon đều có tên và tooltip.",
  },
  "emoji-picker": {
    en: "EmojiPicker lets users search and pick an emoji in React, SwiftUI and Jetpack Compose. Every emoji has a name, so screen readers never read only the glyph.",
    vi: "EmojiPicker cho người dùng tìm và chọn emoji trong React, SwiftUI và Jetpack Compose. Mỗi emoji đều có tên nên trình đọc màn hình không chỉ đọc ký hiệu.",
  },
  "rich-text-editor": {
    en: "RichTextEditor is a text field with formatting in React, with a toolbar for bold, headings, lists, quotes, code and links. It takes and gives HTML.",
    vi: "RichTextEditor là ô văn bản có định dạng trong React, với thanh công cụ cho chữ đậm, tiêu đề, danh sách, trích dẫn, mã và liên kết. Nhận và trả về HTML.",
  },
  collapsible: {
    en: "Collapsible expands and collapses a single section in place in React, with no heading wrapper. The trigger reports whether it is open to screen readers.",
    vi: "Collapsible mở rộng và thu gọn một mục tại chỗ trong React, không cần heading bao ngoài. Nút kích hoạt báo cho trình đọc màn hình biết mục đang mở hay đóng.",
  },
  "copy-button": {
    en: "CopyButton copies text to the clipboard in React and confirms with a drawn check mark. A polite, spoken status message tells screen readers that it worked.",
    vi: "CopyButton sao chép văn bản vào clipboard trong React và xác nhận bằng dấu tích được vẽ. Thông báo trạng thái nhẹ nhàng cho trình đọc màn hình biết đã xong.",
  },
  "tool-call": {
    en: "ToolCall is a compact, expandable step for tool and function calls in chat and agent streams, in React. Status is shown with words, not only an icon.",
    vi: "ToolCall là một bước gọn, có thể mở rộng cho lệnh gọi công cụ và hàm trong chat và luồng agent, trong React. Trạng thái được viết bằng chữ, không chỉ bằng icon.",
  },
  citation: {
    en: "Citation is an inline source pill for AI answers in React. It opens a preview with the source domain, and its label names the title and domain.",
    vi: "Citation là nhãn nguồn nội dòng cho câu trả lời AI trong React. Nó mở bản xem trước với tên miền nguồn, và nhãn đọc ra cả tiêu đề lẫn tên miền.",
  },
}

export function componentMetaDescription(name: string, lang: Lang, fallback: string): string {
  return COMPONENT_META_DESCRIPTIONS[name]?.[lang] ?? fallback
}
