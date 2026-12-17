// Everything a spec example or preview may render, and the import line each name needs.
import type * as React from "react"
import { createElement } from "react"
import { vi as viLocale } from "react-day-picker/locale"
import {
  IconArrowBackUp,
  IconArrowForwardUp,
  IconFile,
  IconPointer,
  IconSquare,
  IconArrowLeft,
  IconArrowRight,
  IconChevronDown,
  IconDownload,
  IconMinus,
  IconCalendar,
  IconChartLine,
  IconCheck,
  IconWorld,
  IconDeviceFloppy,
  IconFileText,
  IconLoader2,
  IconX,
  IconCircleDashed,
  IconCopy,
  IconDots,
  IconMail,
  IconMailFilled,
  IconSettings,
  IconHome,
  IconHomeFilled,
  IconLayoutGridFilled,
  IconLink,
  IconList,
  IconLock,
  IconSearch,
  IconSearchFilled,
  IconPencil,
  IconPlus,
  IconRuler,
  IconLayoutGrid,
  IconTag,
  IconBold,
  IconItalic,
  IconUnderline,
  IconPin,
  IconAlignLeft,
  IconAlignCenter,
  IconAlignRight,
  IconInbox,
  IconTrash,
  IconUser,
  IconUserFilled,
  IconShoppingCart,
  IconTruck,
  IconCreditCard,
  IconReceipt,
  IconPaperclip,
  IconSparkles,
  IconMoodSmile,
  IconAlertTriangle,
  IconClock,
  IconFilePlus,
  IconFolder,
  IconShare,
} from "@tabler/icons-react"

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/registry/werewolf/ui/accordion"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogMedia,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/registry/werewolf/ui/alert-dialog"
import { Avatar } from "@/registry/werewolf/ui/avatar"
import { AvatarStack } from "@/registry/werewolf/ui/avatar-stack"
import { GroupAvatar } from "@/registry/werewolf/ui/group-avatar"
import { Badge } from "@/registry/werewolf/ui/badge"
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/registry/werewolf/ui/breadcrumb"
import { Button } from "@/registry/werewolf/ui/button"
import { ButtonGroup, ButtonGroupSeparator } from "@/registry/werewolf/ui/button-group"
import { BottomNav, BottomNavItem } from "@/registry/werewolf/ui/bottom-nav"
import { Checkbox } from "@/registry/werewolf/ui/checkbox"
import { Citation } from "@/registry/werewolf/ui/citation"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/werewolf/ui/collapsible"
import { CopyButton } from "@/registry/werewolf/ui/copy-button"
import { Checklist } from "@/registry/werewolf/ui/checklist"
import { AttachmentPreview } from "@/registry/werewolf/ui/attachment-preview"
import { CodeBlock } from "@/registry/werewolf/ui/code-block"
import { Composer } from "@/registry/werewolf/ui/composer"
import { ConversationList, ConversationListItem } from "@/registry/werewolf/ui/conversation-list"
import { MessageBubble } from "@/registry/werewolf/ui/message-bubble"
import { MessageActions } from "@/registry/werewolf/ui/message-actions"
import { EmojiPicker } from "@/registry/werewolf/ui/emoji-picker"
import { EMOJI_CATEGORIES } from "@/registry/werewolf/lib/emoji-data"
import { MessageList } from "@/registry/werewolf/ui/message-list"
import { Calendar } from "@/registry/werewolf/ui/calendar"
import { DatePicker } from "@/registry/werewolf/ui/date-picker"
import { TimePicker } from "@/registry/werewolf/ui/time-picker"
import { DataTrend } from "@/registry/werewolf/ui/data-trend"
import { Chart } from "@/registry/werewolf/ui/chart"
import { chartSamples } from "@/lib/chart-samples"
import { codeSamples, highlightSql } from "@/lib/code-samples"
import { ColorPicker } from "@/registry/werewolf/ui/color-picker"
import { Combobox, ComboboxGroup, ComboboxItem } from "@/registry/werewolf/ui/combobox"
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@/registry/werewolf/ui/context-menu"
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardMedia, CardTitle } from "@/registry/werewolf/ui/card"
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/registry/werewolf/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/registry/werewolf/ui/dropdown-menu"
import { Field, FieldControl, FieldDescription, FieldError, FieldLabel } from "@/registry/werewolf/ui/field"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/registry/werewolf/ui/hover-card"
import { Input, InputGroup, InputGroupAddon, InputGroupButton } from "@/registry/werewolf/ui/input"
import { Counter } from "@/registry/werewolf/ui/counter"
import { List, ListItem } from "@/registry/werewolf/ui/list"
import { NumberInput } from "@/registry/werewolf/ui/number-input"
import { OtpInput } from "@/registry/werewolf/ui/otp-input"
import { PhoneInput } from "@/registry/werewolf/ui/phone-input"
import { Label } from "@/registry/werewolf/ui/label"
import { Metadata, MetadataItem } from "@/registry/werewolf/ui/metadata"
import { Navbar, NavbarActions, NavbarBrand, NavbarLink, NavbarLinks, NavbarMenu } from "@/registry/werewolf/ui/navbar"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/registry/werewolf/ui/pagination"
import { Popover, PopoverAnchor, PopoverClose, PopoverContent, PopoverTrigger } from "@/registry/werewolf/ui/popover"
import { Progress } from "@/registry/werewolf/ui/progress"
import { RadioGroup, RadioGroupItem } from "@/registry/werewolf/ui/radio-group"
import { Rating } from "@/registry/werewolf/ui/rating"
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/registry/werewolf/ui/resizable-panels"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/registry/werewolf/ui/select"
import { Separator } from "@/registry/werewolf/ui/separator"
import { ScrollArea } from "@/registry/werewolf/ui/scroll-area"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/registry/werewolf/ui/sheet"
import {
  Sidebar,
  SidebarBrand,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarGroup,
  SidebarInset,
  SidebarItem,
  SidebarProvider,
  SidebarSection,
  SidebarTrigger,
} from "@/registry/werewolf/ui/sidebar"
import { Skeleton, SkeletonGroup } from "@/registry/werewolf/ui/skeleton"
import { FileUpload, type FileUploadItem } from "@/registry/werewolf/ui/file-upload"
import { Slider, SliderGroup } from "@/registry/werewolf/ui/slider"
import { SortableList, SortableListItem } from "@/registry/werewolf/ui/sortable-list"
import { Spinner } from "@/registry/werewolf/ui/spinner"
import { Logo } from "@/registry/werewolf/ui/logo"
import { Timeline, TimelineItem } from "@/registry/werewolf/ui/timeline"
import { RichTextEditor } from "@/registry/werewolf/ui/rich-text-editor"
import { Stepper } from "@/registry/werewolf/ui/stepper"
import { Switch } from "@/registry/werewolf/ui/switch"
import {
  Table,
  TableActions,
  TableBody,
  TableCaption,
  TableCell,
  TableEmpty,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  TableToolbar,
} from "@/registry/werewolf/ui/table"
import { TableRowSelect, TableSelectAll, TableSelection, TableSelectionBar } from "@/registry/werewolf/ui/table-selection"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/werewolf/ui/tabs"
import { Textarea } from "@/registry/werewolf/ui/textarea"
import { Toast, ToastAction, Toaster, toast } from "@/registry/werewolf/ui/toast"
import { Token } from "@/registry/werewolf/ui/token"
import { ToolCall } from "@/registry/werewolf/ui/tool-call"
import { Tokenizer } from "@/registry/werewolf/ui/tokenizer"
import { Tooltip } from "@/registry/werewolf/ui/tooltip"

import { Alert } from "@/registry/werewolf/ui/alert"
import { Kbd, KbdGroup } from "@/registry/werewolf/ui/kbd"
import { Carousel } from "@/registry/werewolf/ui/carousel"
import { Image } from "@/registry/werewolf/ui/image"
import { Toggle } from "@/registry/werewolf/ui/toggle"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/ui/toggle-group"
import { Toolbar, ToolbarGroup, ToolbarSeparator } from "@/registry/werewolf/ui/toolbar"
import { Tree, TreeItem } from "@/registry/werewolf/ui/tree"
import { Link } from "@/registry/werewolf/ui/link"
import { EmptyState } from "@/registry/werewolf/ui/empty-state"
import { Command, CommandDialog, CommandGroup, CommandItem, CommandSeparator, CommandShortcut } from "@/registry/werewolf/ui/command"
const ui = (file: string) => `@/components/ui/${file}`
const ICONS = "@tabler/icons-react"

type ExamplePart = React.ElementType | typeof toast

export const exampleScope: Record<string, { component: ExamplePart; from: string }> = {
  Chart: { component: Chart, from: ui("chart") },
  CommandShortcut: { component: CommandShortcut, from: ui("command") },
  CommandSeparator: { component: CommandSeparator, from: ui("command") },
  CommandItem: { component: CommandItem, from: ui("command") },
  CommandGroup: { component: CommandGroup, from: ui("command") },
  CommandDialog: { component: CommandDialog, from: ui("command") },
  Command: { component: Command, from: ui("command") },
  EmptyState: { component: EmptyState, from: ui("empty-state") },
  Link: { component: Link, from: ui("link") },
  ToggleGroupItem: { component: ToggleGroupItem, from: ui("toggle-group") },
  ToggleGroup: { component: ToggleGroup, from: ui("toggle-group") },
  Toggle: { component: Toggle, from: ui("toggle") },
  Toolbar: { component: Toolbar, from: ui("toolbar") },
  ToolbarGroup: { component: ToolbarGroup, from: ui("toolbar") },
  ToolbarSeparator: { component: ToolbarSeparator, from: ui("toolbar") },
  Tree: { component: Tree, from: ui("tree") },
  TreeItem: { component: TreeItem, from: ui("tree") },
  Carousel: { component: Carousel, from: ui("carousel") },
  Image: { component: Image, from: ui("image") },
  KbdGroup: { component: KbdGroup, from: ui("kbd") },
  Kbd: { component: Kbd, from: ui("kbd") },
  Alert: { component: Alert, from: ui("alert") },
  Accordion: { component: Accordion, from: ui("accordion") },
  AccordionItem: { component: AccordionItem, from: ui("accordion") },
  AccordionTrigger: { component: AccordionTrigger, from: ui("accordion") },
  AccordionContent: { component: AccordionContent, from: ui("accordion") },
  AlertDialog: { component: AlertDialog, from: ui("alert-dialog") },
  AlertDialogTrigger: { component: AlertDialogTrigger, from: ui("alert-dialog") },
  AlertDialogContent: { component: AlertDialogContent, from: ui("alert-dialog") },
  AlertDialogHeader: { component: AlertDialogHeader, from: ui("alert-dialog") },
  AlertDialogTitle: { component: AlertDialogTitle, from: ui("alert-dialog") },
  AlertDialogDescription: { component: AlertDialogDescription, from: ui("alert-dialog") },
  AlertDialogFooter: { component: AlertDialogFooter, from: ui("alert-dialog") },
  AlertDialogCancel: { component: AlertDialogCancel, from: ui("alert-dialog") },
  AlertDialogAction: { component: AlertDialogAction, from: ui("alert-dialog") },
  AlertDialogMedia: { component: AlertDialogMedia, from: ui("alert-dialog") },
  Avatar: { component: Avatar, from: ui("avatar") },
  AvatarStack: { component: AvatarStack, from: ui("avatar-stack") },
  GroupAvatar: { component: GroupAvatar, from: ui("group-avatar") },
  Badge: { component: Badge, from: ui("badge") },
  Breadcrumb: { component: Breadcrumb, from: ui("breadcrumb") },
  BreadcrumbList: { component: BreadcrumbList, from: ui("breadcrumb") },
  BreadcrumbItem: { component: BreadcrumbItem, from: ui("breadcrumb") },
  BreadcrumbLink: { component: BreadcrumbLink, from: ui("breadcrumb") },
  BreadcrumbPage: { component: BreadcrumbPage, from: ui("breadcrumb") },
  BreadcrumbSeparator: { component: BreadcrumbSeparator, from: ui("breadcrumb") },
  BreadcrumbEllipsis: { component: BreadcrumbEllipsis, from: ui("breadcrumb") },
  BottomNav: { component: BottomNav, from: ui("bottom-nav") },
  BottomNavItem: { component: BottomNavItem, from: ui("bottom-nav") },
  Calendar: { component: Calendar, from: ui("calendar") },
  DatePicker: { component: DatePicker, from: ui("date-picker") },
  TimePicker: { component: TimePicker, from: ui("time-picker") },
  Button: { component: Button, from: ui("button") },
  ButtonGroup: { component: ButtonGroup, from: ui("button-group") },
  ButtonGroupSeparator: { component: ButtonGroupSeparator, from: ui("button-group") },
  Card: { component: Card, from: ui("card") },
  Logo: { component: Logo, from: ui("logo") },
  Timeline: { component: Timeline, from: ui("timeline") },
  TimelineItem: { component: TimelineItem, from: ui("timeline") },
  RichTextEditor: { component: RichTextEditor, from: ui("rich-text-editor") },
  Checkbox: { component: Checkbox, from: ui("checkbox") },
  Citation: { component: Citation, from: ui("citation") },
  Collapsible: { component: Collapsible, from: ui("collapsible") },
  CollapsibleTrigger: { component: CollapsibleTrigger, from: ui("collapsible") },
  CollapsibleContent: { component: CollapsibleContent, from: ui("collapsible") },
  CopyButton: { component: CopyButton, from: ui("copy-button") },
  Checklist: { component: Checklist, from: ui("checklist") },
  AttachmentPreview: { component: AttachmentPreview, from: ui("attachment-preview") },
  FileUpload: { component: FileUpload, from: ui("file-upload") },
  CodeBlock: { component: CodeBlock, from: ui("code-block") },
  Composer: { component: Composer, from: ui("composer") },
  ConversationList: { component: ConversationList, from: ui("conversation-list") },
  ConversationListItem: { component: ConversationListItem, from: ui("conversation-list") },
  MessageBubble: { component: MessageBubble, from: ui("message-bubble") },
  MessageActions: { component: MessageActions, from: ui("message-actions") },
  EmojiPicker: { component: EmojiPicker, from: ui("emoji-picker") },
  MessageList: { component: MessageList, from: ui("message-list") },
  ColorPicker: { component: ColorPicker, from: ui("color-picker") },
  Combobox: { component: Combobox, from: ui("combobox") },
  ComboboxItem: { component: ComboboxItem, from: ui("combobox") },
  ContextMenu: { component: ContextMenu, from: ui("context-menu") },
  ContextMenuTrigger: { component: ContextMenuTrigger, from: ui("context-menu") },
  ContextMenuContent: { component: ContextMenuContent, from: ui("context-menu") },
  ContextMenuItem: { component: ContextMenuItem, from: ui("context-menu") },
  ContextMenuCheckboxItem: { component: ContextMenuCheckboxItem, from: ui("context-menu") },
  ContextMenuRadioGroup: { component: ContextMenuRadioGroup, from: ui("context-menu") },
  ContextMenuRadioItem: { component: ContextMenuRadioItem, from: ui("context-menu") },
  ContextMenuLabel: { component: ContextMenuLabel, from: ui("context-menu") },
  ContextMenuSeparator: { component: ContextMenuSeparator, from: ui("context-menu") },
  ContextMenuShortcut: { component: ContextMenuShortcut, from: ui("context-menu") },
  ContextMenuGroup: { component: ContextMenuGroup, from: ui("context-menu") },
  ContextMenuSub: { component: ContextMenuSub, from: ui("context-menu") },
  ContextMenuSubTrigger: { component: ContextMenuSubTrigger, from: ui("context-menu") },
  ContextMenuSubContent: { component: ContextMenuSubContent, from: ui("context-menu") },
  ComboboxGroup: { component: ComboboxGroup, from: ui("combobox") },
  CardHeader: { component: CardHeader, from: ui("card") },
  CardTitle: { component: CardTitle, from: ui("card") },
  CardDescription: { component: CardDescription, from: ui("card") },
  CardAction: { component: CardAction, from: ui("card") },
  CardContent: { component: CardContent, from: ui("card") },
  CardFooter: { component: CardFooter, from: ui("card") },
  CardMedia: { component: CardMedia, from: ui("card") },
  Dialog: { component: Dialog, from: ui("dialog") },
  DialogTrigger: { component: DialogTrigger, from: ui("dialog") },
  DialogContent: { component: DialogContent, from: ui("dialog") },
  DialogHeader: { component: DialogHeader, from: ui("dialog") },
  DialogTitle: { component: DialogTitle, from: ui("dialog") },
  DialogDescription: { component: DialogDescription, from: ui("dialog") },
  DialogFooter: { component: DialogFooter, from: ui("dialog") },
  DialogClose: { component: DialogClose, from: ui("dialog") },
  DialogBody: { component: DialogBody, from: ui("dialog") },
  DropdownMenu: { component: DropdownMenu, from: ui("dropdown-menu") },
  DropdownMenuTrigger: { component: DropdownMenuTrigger, from: ui("dropdown-menu") },
  DropdownMenuContent: { component: DropdownMenuContent, from: ui("dropdown-menu") },
  DropdownMenuItem: { component: DropdownMenuItem, from: ui("dropdown-menu") },
  DropdownMenuCheckboxItem: { component: DropdownMenuCheckboxItem, from: ui("dropdown-menu") },
  DropdownMenuRadioGroup: { component: DropdownMenuRadioGroup, from: ui("dropdown-menu") },
  DropdownMenuRadioItem: { component: DropdownMenuRadioItem, from: ui("dropdown-menu") },
  DropdownMenuLabel: { component: DropdownMenuLabel, from: ui("dropdown-menu") },
  DropdownMenuSeparator: { component: DropdownMenuSeparator, from: ui("dropdown-menu") },
  DropdownMenuShortcut: { component: DropdownMenuShortcut, from: ui("dropdown-menu") },
  DropdownMenuSub: { component: DropdownMenuSub, from: ui("dropdown-menu") },
  DropdownMenuSubTrigger: { component: DropdownMenuSubTrigger, from: ui("dropdown-menu") },
  DropdownMenuSubContent: { component: DropdownMenuSubContent, from: ui("dropdown-menu") },
  DropdownMenuGroup: { component: DropdownMenuGroup, from: ui("dropdown-menu") },
  Field: { component: Field, from: ui("field") },
  FieldLabel: { component: FieldLabel, from: ui("field") },
  FieldControl: { component: FieldControl, from: ui("field") },
  FieldDescription: { component: FieldDescription, from: ui("field") },
  FieldError: { component: FieldError, from: ui("field") },
  HoverCard: { component: HoverCard, from: ui("hover-card") },
  HoverCardTrigger: { component: HoverCardTrigger, from: ui("hover-card") },
  HoverCardContent: { component: HoverCardContent, from: ui("hover-card") },
  Input: { component: Input, from: ui("input") },
  InputGroup: { component: InputGroup, from: ui("input") },
  InputGroupAddon: { component: InputGroupAddon, from: ui("input") },
  InputGroupButton: { component: InputGroupButton, from: ui("input") },
  Counter: { component: Counter, from: ui("counter") },
  List: { component: List, from: ui("list") },
  ListItem: { component: ListItem, from: ui("list") },
  NumberInput: { component: NumberInput, from: ui("number-input") },
  OtpInput: { component: OtpInput, from: ui("otp-input") },
  PhoneInput: { component: PhoneInput, from: ui("phone-input") },
  Label: { component: Label, from: ui("label") },
  DataTrend: { component: DataTrend, from: ui("data-trend") },
  Metadata: { component: Metadata, from: ui("metadata") },
  Navbar: { component: Navbar, from: ui("navbar") },
  NavbarBrand: { component: NavbarBrand, from: ui("navbar") },
  NavbarLinks: { component: NavbarLinks, from: ui("navbar") },
  NavbarLink: { component: NavbarLink, from: ui("navbar") },
  NavbarMenu: { component: NavbarMenu, from: ui("navbar") },
  NavbarActions: { component: NavbarActions, from: ui("navbar") },
  MetadataItem: { component: MetadataItem, from: ui("metadata") },
  Pagination: { component: Pagination, from: ui("pagination") },
  PaginationContent: { component: PaginationContent, from: ui("pagination") },
  PaginationItem: { component: PaginationItem, from: ui("pagination") },
  PaginationLink: { component: PaginationLink, from: ui("pagination") },
  PaginationPrevious: { component: PaginationPrevious, from: ui("pagination") },
  PaginationNext: { component: PaginationNext, from: ui("pagination") },
  PaginationEllipsis: { component: PaginationEllipsis, from: ui("pagination") },
  Popover: { component: Popover, from: ui("popover") },
  PopoverTrigger: { component: PopoverTrigger, from: ui("popover") },
  PopoverContent: { component: PopoverContent, from: ui("popover") },
  PopoverAnchor: { component: PopoverAnchor, from: ui("popover") },
  PopoverClose: { component: PopoverClose, from: ui("popover") },
  Progress: { component: Progress, from: ui("progress") },
  RadioGroup: { component: RadioGroup, from: ui("radio-group") },
  RadioGroupItem: { component: RadioGroupItem, from: ui("radio-group") },
  Rating: { component: Rating, from: ui("rating") },
  ResizablePanelGroup: { component: ResizablePanelGroup, from: ui("resizable-panels") },
  ResizablePanel: { component: ResizablePanel, from: ui("resizable-panels") },
  ResizableHandle: { component: ResizableHandle, from: ui("resizable-panels") },
  Select: { component: Select, from: ui("select") },
  SelectTrigger: { component: SelectTrigger, from: ui("select") },
  SelectValue: { component: SelectValue, from: ui("select") },
  SelectContent: { component: SelectContent, from: ui("select") },
  SelectItem: { component: SelectItem, from: ui("select") },
  SelectGroup: { component: SelectGroup, from: ui("select") },
  SelectLabel: { component: SelectLabel, from: ui("select") },
  SelectSeparator: { component: SelectSeparator, from: ui("select") },
  Separator: { component: Separator, from: ui("separator") },
  ScrollArea: { component: ScrollArea, from: ui("scroll-area") },
  Sheet: { component: Sheet, from: ui("sheet") },
  SheetTrigger: { component: SheetTrigger, from: ui("sheet") },
  SheetContent: { component: SheetContent, from: ui("sheet") },
  SheetHeader: { component: SheetHeader, from: ui("sheet") },
  SheetTitle: { component: SheetTitle, from: ui("sheet") },
  SheetDescription: { component: SheetDescription, from: ui("sheet") },
  SheetFooter: { component: SheetFooter, from: ui("sheet") },
  SheetClose: { component: SheetClose, from: ui("sheet") },
  SidebarProvider: { component: SidebarProvider, from: ui("sidebar") },
  Sidebar: { component: Sidebar, from: ui("sidebar") },
  SidebarBrand: { component: SidebarBrand, from: ui("sidebar") },
  SidebarGroup: { component: SidebarGroup, from: ui("sidebar") },
  SidebarTrigger: { component: SidebarTrigger, from: ui("sidebar") },
  SidebarHeader: { component: SidebarHeader, from: ui("sidebar") },
  SidebarContent: { component: SidebarContent, from: ui("sidebar") },
  SidebarFooter: { component: SidebarFooter, from: ui("sidebar") },
  SidebarSection: { component: SidebarSection, from: ui("sidebar") },
  SidebarItem: { component: SidebarItem, from: ui("sidebar") },
  SidebarInset: { component: SidebarInset, from: ui("sidebar") },
  Skeleton: { component: Skeleton, from: ui("skeleton") },
  SkeletonGroup: { component: SkeletonGroup, from: ui("skeleton") },
  Slider: { component: Slider, from: ui("slider") },
  SliderGroup: { component: SliderGroup, from: ui("slider") },
  SortableList: { component: SortableList, from: ui("sortable-list") },
  SortableListItem: { component: SortableListItem, from: ui("sortable-list") },
  Spinner: { component: Spinner, from: ui("spinner") },
  Stepper: { component: Stepper, from: ui("stepper") },
  Switch: { component: Switch, from: ui("switch") },
  Table: { component: Table, from: ui("table") },
  TableHeader: { component: TableHeader, from: ui("table") },
  TableBody: { component: TableBody, from: ui("table") },
  TableFooter: { component: TableFooter, from: ui("table") },
  TableRow: { component: TableRow, from: ui("table") },
  TableHead: { component: TableHead, from: ui("table") },
  TableCell: { component: TableCell, from: ui("table") },
  TableCaption: { component: TableCaption, from: ui("table") },
  TableEmpty: { component: TableEmpty, from: ui("table") },
  TableToolbar: { component: TableToolbar, from: ui("table") },
  TableActions: { component: TableActions, from: ui("table") },
  TableSelection: { component: TableSelection, from: ui("table-selection") },
  TableSelectionBar: { component: TableSelectionBar, from: ui("table-selection") },
  TableSelectAll: { component: TableSelectAll, from: ui("table-selection") },
  TableRowSelect: { component: TableRowSelect, from: ui("table-selection") },
  Tabs: { component: Tabs, from: ui("tabs") },
  TabsList: { component: TabsList, from: ui("tabs") },
  TabsTrigger: { component: TabsTrigger, from: ui("tabs") },
  TabsContent: { component: TabsContent, from: ui("tabs") },
  Textarea: { component: Textarea, from: ui("textarea") },
  Toaster: { component: Toaster, from: ui("toast") },
  toast: { component: toast, from: ui("toast") },
  Toast: { component: Toast, from: ui("toast") },
  ToastAction: { component: ToastAction, from: ui("toast") },
  Token: { component: Token, from: ui("token") },
  ToolCall: { component: ToolCall, from: ui("tool-call") },
  Tokenizer: { component: Tokenizer, from: ui("tokenizer") },
  Tooltip: { component: Tooltip, from: ui("tooltip") },
  IconCheck: { component: IconCheck, from: ICONS },
  IconWorld: { component: IconWorld, from: ICONS },
  IconDeviceFloppy: { component: IconDeviceFloppy, from: ICONS },
  IconFileText: { component: IconFileText, from: ICONS },
  IconLoader2: { component: IconLoader2, from: ICONS },
  IconX: { component: IconX, from: ICONS },
  IconPlus: { component: IconPlus, from: ICONS },
  IconArrowLeft: { component: IconArrowLeft, from: ICONS },
  IconChevronDown: { component: IconChevronDown, from: ICONS },
  IconDownload: { component: IconDownload, from: ICONS },
  IconMinus: { component: IconMinus, from: ICONS },
  IconArrowRight: { component: IconArrowRight, from: ICONS },
  IconTrash: { component: IconTrash, from: ICONS },
  IconArrowBackUp: { component: IconArrowBackUp, from: ICONS },
  IconArrowForwardUp: { component: IconArrowForwardUp, from: ICONS },
  IconFile: { component: IconFile, from: ICONS },
  IconPointer: { component: IconPointer, from: ICONS },
  IconSquare: { component: IconSquare, from: ICONS },
  IconUser: { component: IconUser, from: ICONS },
  IconUserFilled: { component: IconUserFilled, from: ICONS },
  IconRuler: { component: IconRuler, from: ICONS },
  IconHome: { component: IconHome, from: ICONS },
  IconHomeFilled: { component: IconHomeFilled, from: ICONS },
  IconLayoutGridFilled: { component: IconLayoutGridFilled, from: ICONS },
  IconChartLine: { component: IconChartLine, from: ICONS },
  IconSettings: { component: IconSettings, from: ICONS },
  IconLayoutGrid: { component: IconLayoutGrid, from: ICONS },
  IconList: { component: IconList, from: ICONS },
  IconLink: { component: IconLink, from: ICONS },
  IconSearch: { component: IconSearch, from: ICONS },
  IconSearchFilled: { component: IconSearchFilled, from: ICONS },
  IconMail: { component: IconMail, from: ICONS },
  IconMailFilled: { component: IconMailFilled, from: ICONS },
  IconLock: { component: IconLock, from: ICONS },
  IconAlertTriangle: { component: IconAlertTriangle, from: ICONS },
  IconDots: { component: IconDots, from: ICONS },
  IconPencil: { component: IconPencil, from: ICONS },
  IconCopy: { component: IconCopy, from: ICONS },
  IconClock: { component: IconClock, from: ICONS },
  IconFilePlus: { component: IconFilePlus, from: ICONS },
  IconFolder: { component: IconFolder, from: ICONS },
  IconShare: { component: IconShare, from: ICONS },
  IconCircleDashed: { component: IconCircleDashed, from: ICONS },
  IconCalendar: { component: IconCalendar, from: ICONS },
  IconTag: { component: IconTag, from: ICONS },
  IconBold: { component: IconBold, from: ICONS },
  IconItalic: { component: IconItalic, from: ICONS },
  IconUnderline: { component: IconUnderline, from: ICONS },
  IconPin: { component: IconPin, from: ICONS },
  IconAlignLeft: { component: IconAlignLeft, from: ICONS },
  IconAlignCenter: { component: IconAlignCenter, from: ICONS },
  IconAlignRight: { component: IconAlignRight, from: ICONS },
  IconInbox: { component: IconInbox, from: ICONS },
  IconShoppingCart: { component: IconShoppingCart, from: ICONS },
  IconTruck: { component: IconTruck, from: ICONS },
  IconCreditCard: { component: IconCreditCard, from: ICONS },
  IconReceipt: { component: IconReceipt, from: ICONS },
  IconPaperclip: { component: IconPaperclip, from: ICONS },
  IconSparkles: { component: IconSparkles, from: ICONS },
  IconMoodSmile: { component: IconMoodSmile, from: ICONS },
}

// Sample data a preview may read, such as alt={user.name} on Avatar. The printed code declares the same value.
export const sampleUser = { name: "Ada Lovelace" }

// A self-made illustration in apps/docs/public for the Image preview, with its 16 by 9 blurred copy inlined as a data
// URL (about 100 bytes), the way an app would store it next to the image.
export const samplePhoto = {
  src: "/preview/image.webp",
  placeholder: "data:image/webp;base64,UklGRlQAAABXRUJQVlA4IEgAAAAQAgCdASoQAAkAA4BaJYwCdAEUqmjrjVQAAP38+YDmf9Eo/Ca357fO1AWFdDm2ty8mQaRq1ONOedvyWep0rXs8n8nHwpa4AAA=",
  alt: "Waves breaking against coastal rocks at dusk",
}

const placePhoto = (id: string, alt: string) => ({
  src: `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1600&h=1000&q=80`,
  alt,
})

export const samplePlaces = {
  coast: placePhoto("photo-1507525428034-b723cf961d3e", "Waves on an empty beach"),
  ridge: placePhoto("photo-1469474968028-56623f02e42e", "Sun through a stand of trees"),
  lake: placePhoto("photo-1501785888041-af3ef285b470", "A lake between mountains"),
  cabin: placePhoto("photo-1470770841072-f978cf4d019e", "A cabin beside a still lake"),
}

export const carouselLabelsVi = {
  previous: "Ảnh trước",
  next: "Ảnh sau",
  indicators: "Các ảnh",
  slide: (current: number, total: number) => `${current} / ${total}`,
  indicator: (current: number) => `Hiện ảnh ${current}`,
}

// Sample flows for Stepper examples and its preview, each icon by name so the printed code can declare the same array.
// checkoutSteps has labels only; iconSteps adds icons, detailedSteps descriptions, detailedIconSteps both.
export type SampleStep = { id: string; label: string; description?: string; icon?: string }

const CHECKOUT_FLOW: Required<SampleStep>[] = [
  { id: "cart", label: "Cart", description: "2 items", icon: "IconShoppingCart" },
  { id: "shipping", label: "Shipping", description: "Address and delivery", icon: "IconTruck" },
  { id: "payment", label: "Payment", description: "Card or bank transfer", icon: "IconCreditCard" },
  { id: "review", label: "Review", description: "Check and place the order", icon: "IconReceipt" },
]

const checkoutFlow = ({ icon = false, description = false }) =>
  CHECKOUT_FLOW.map((step): SampleStep => ({
    id: step.id,
    label: step.label,
    ...(description ? { description: step.description } : {}),
    ...(icon ? { icon: step.icon } : {}),
  }))

export const sampleSteps: Record<string, SampleStep[]> = {
  checkoutSteps: checkoutFlow({}),
  iconSteps: checkoutFlow({ icon: true }),
  detailedSteps: checkoutFlow({ description: true }),
  detailedIconSteps: checkoutFlow({ icon: true, description: true }),
  setupSteps: [
    { id: "account", label: "Account", description: "Email and password" },
    { id: "team", label: "Team", description: "Invite people" },
    { id: "workspace", label: "Workspace", description: "Name and address" },
  ],
}

// Sample tasks for Checklist examples and its preview. setupTaskActions adds an action to each open task.
export type SampleTask = { id: string; label: string; description?: string; action?: string }
export const sampleTasks: Record<string, SampleTask[]> = {
  setupTasks: [
    { id: "profile", label: "Add a profile photo", description: "Helps your team recognize you." },
    { id: "invite", label: "Invite your team", description: "Work on dashboards together." },
    { id: "connect", label: "Connect a data source", description: "Import events from your app." },
    { id: "dashboard", label: "Create your first dashboard" },
  ],
  setupTaskActions: [
    { id: "profile", label: "Add a profile photo", action: "Upload" },
    { id: "invite", label: "Invite your team", action: "Invite" },
    { id: "connect", label: "Connect a data source", action: "Connect" },
    { id: "dashboard", label: "Create your first dashboard", action: "Create" },
  ],
  launchTasks: [
    { id: "domain", label: "Point the domain at the site" },
    { id: "copy", label: "Proofread the pricing page" },
    { id: "analytics", label: "Turn on analytics" },
  ],
}
export const sampleTaskValues: Record<string, string[]> = {
  setupDone: ["profile"],
  launchDone: ["domain"],
}

// The tasks with each action as a small secondary Button, the size of a dense row.
const sampleTaskSets = Object.fromEntries(
  Object.entries(sampleTasks).map(([name, tasks]) => [
    name,
    tasks.map(({ action, ...task }) => (action ? { ...task, action: createElement(Button, { size: "sm", variant: "secondary" }, action) } : task)),
  ])
)

// The same steps with each icon as an element, 16px as in md; the Stepper resizes it with its size.
const sampleStepSets = Object.fromEntries(
  Object.entries(sampleSteps).map(([name, steps]) => [
    name,
    steps.map(({ icon, ...step }) => (icon ? { ...step, icon: createElement(exampleScope[icon].component, { size: 16 }) } : step)),
  ])
)

// Handlers an example or preview may name, such as onRemove={removeToken}. The docs render examples without app
// state, so they do nothing (pageHref only makes a same-page link); the printed code shows where the app's own
// handler goes. The sample data rides along, so every render scope has it.
// Vietnamese words for the chat previews that take nested labels or functions, so they are passed by name.
export const EMOJI_PICKER_LABELS_VI = {
  picker: "Biểu tượng cảm xúc",
  search: "Tìm biểu tượng cảm xúc",
  searchPlaceholder: "Tìm kiếm",
  categories: "Nhóm biểu tượng",
  frequent: "Dùng thường xuyên",
  results: "Kết quả",
  empty: "Không tìm thấy biểu tượng nào",
}
export const EMOJI_CATEGORY_LABELS_VI: Record<string, string> = {
  smileys: "Mặt cười",
  people: "Con người",
  animals: "Động vật và thiên nhiên",
  food: "Đồ ăn và thức uống",
  activities: "Hoạt động",
  travel: "Du lịch và địa điểm",
  objects: "Đồ vật",
  symbols: "Ký hiệu",
}
const MESSAGE_ACTIONS_LABELS_VI = {
  toolbar: "Thao tác tin nhắn",
  react: "Bày tỏ cảm xúc",
  reply: "Trả lời",
  forward: "Chuyển tiếp",
  pin: "Ghim",
  select: "Chọn",
  moreReactions: "Thêm cảm xúc",
  quickReactions: "Cảm xúc nhanh",
  emojiPicker: EMOJI_PICKER_LABELS_VI,
}

// Who is typing, in Vietnamese: "Linh đang soạn tin", "Linh và An đang soạn tin", "Linh, An và 2 người khác đang soạn tin".
export function typingVi(names: string[]) {
  if (names.length === 0) return "Đang soạn tin"
  if (names.length === 1) return `${names[0]} đang soạn tin`
  if (names.length === 2) return `${names[0]} và ${names[1]} đang soạn tin`
  if (names.length === 3) return `${names[0]}, ${names[1]} và ${names[2]} đang soạn tin`
  return `${names[0]}, ${names[1]} và ${names.length - 2} người khác đang soạn tin`
}

// Sample groups for GroupAvatar and ConversationList, by name so the printed code can declare the same arrays.
export type SampleMember = { name: string; initials?: string; color?: "blue" | "green" | "purple" | "orange" | "teal" | "pink" }
export const sampleGroups: Record<string, SampleMember[]> = {
  pairMembers: [{ name: "Linh Tran" }, { name: "An Pham" }],
  trioMembers: [{ name: "Linh Tran" }, { name: "An Pham" }, { name: "Minh Le" }],
  designTeam: [{ name: "Linh Tran" }, { name: "An Pham" }, { name: "Minh Le" }, { name: "Bao Do" }],
  companyMembers: [{ name: "Linh Tran" }, { name: "An Pham" }, { name: "Minh Le" }, { name: "Bao Do" }, { name: "Hoa Vu" }, { name: "Khoa Ngo" }],
}

export const exampleHandlers = {
  ...chartSamples,
  ...codeSamples,
  highlightSql,
  toast,
  // A toast with an action takes an element, which a literal argument cannot hold.
  archiveProject: () =>
    toast({
      title: "Project archived",
      description: "It is hidden from your project list.",
      duration: 8000,
      action: createElement(ToastAction, { altText: "Undo from the History panel" }, "Undo"),
    }),
  destination: "#home",
  selectDestination: (event: React.MouseEvent<HTMLAnchorElement>) => event.preventDefault(),
  menuPinned: false,
  setMenuPinned: (_checked: boolean) => {},
  menuSort: "name",
  setMenuSort: (_value: string) => {},
  viLocale,
  levelMarks: [
    { value: 0, label: "Lo" },
    { value: 50, label: "Mid" },
    { value: 100, label: "Hi" },
  ],
  formatSpeed: (value: number) => `${value} km/h`,
  formatAngle: (value: number) => `${value}°`,
  formatTemperature: (value: number) => `${value} °C`,
  noIcon: null,
  dismissAlert: () => {},
  ...sampleStepSets,
  ...sampleTaskSets,
  ...sampleTaskValues,
  progressTextVi: (done: number, total: number) => `Đã xong ${done}/${total}`,
  goToStep: (_index: number) => {},
  selectCommand: (_value: string) => {},
  commandOpen: false,
  setCommandOpen: (_open: boolean) => {},
  openCommand: () => {},
  createProject: () => {},
  removeToken: () => {},
  undo: () => {},
  goToPage: () => {},
  clearFilters: () => {},
  sendMessage: (_value: string) => {},
  removeFile: () => {},
  uploadFiles: (_items: FileUploadItem[]) => {},
  retryUpload: (_item: FileUploadItem) => {},
  sampleUploads: [
    { id: "brief", name: "brief.pdf", type: "application/pdf", size: 482000, status: "done" },
    { id: "photo", name: "site-photo.jpg", type: "image/jpeg", size: 2400000, status: "uploading", progress: 64 },
    { id: "clip", name: "walkthrough.mov", type: "video/quicktime", size: 18000000, status: "error", error: "The connection dropped" },
  ] satisfies FileUploadItem[],
  sampleUploadsDone: [
    { id: "notes", name: "meeting-notes.md", type: "text/markdown", size: 6400, status: "done" },
    { id: "assets", name: "assets.zip", type: "application/zip", size: 12400000, status: "done" },
  ] satisfies FileUploadItem[],
  stopReply: () => {},
  retrySend: () => {},
  addReaction: (_emoji: string) => {},
  toggleReaction: (_emoji: string) => {},
  pickEmoji: (_emoji: string) => {},
  replyToMessage: () => {},
  forwardMessage: () => {},
  setPinned: (_pinned: boolean) => {},
  startSelection: () => {},
  setSelectionMode: (_selectionMode: boolean) => {},
  cancelReply: () => {},
  sampleReactions: [
    { emoji: "👍", count: 3, reacted: true },
    { emoji: "🎉", count: 1 },
  ],
  sampleReply: { author: "Linh Tran", text: "Can you send the brief before the call?" },
  pickedMessages: ["m2"],
  ...sampleGroups,
  sendTyping: (_typing: boolean) => {},
  typingPeople: [
    { name: "Linh", avatar: createElement(Avatar, { alt: "", color: "blue" }, "LT") },
    { name: "An", avatar: createElement(Avatar, { alt: "", color: "green" }, "AP") },
  ],
  messageListLabelsVi: { jumpToLatest: "Tới tin mới nhất", selected: (count: number) => `Đã chọn ${count}`, typing: typingVi },
  messageActionsLabelsVi: MESSAGE_ACTIONS_LABELS_VI,
  emojiCategoriesVi: EMOJI_CATEGORIES.map((category) => ({ ...category, label: EMOJI_CATEGORY_LABELS_VI[category.id] ?? category.label })),
  conversationLabelsVi: { unread: (count?: number) => (count === undefined ? "Chưa đọc" : `${count} tin chưa đọc`), typing: "Đang soạn tin" },
  sortBy: () => {},
  previewColor: () => {},
  saveColor: () => {},
  pageHref: (page: number) => `#page-${page}`,
  verifyCode: () => {},
  user: sampleUser,
  photo: samplePhoto,
  places: samplePlaces,
  carouselLabelsVi,
}

function isRenderablePart(entry: [string, { component: ExamplePart; from: string }]): entry is [string, { component: React.ElementType; from: string }] {
  return entry[0] !== "toast"
}

export const scopeComponents: Record<string, React.ElementType> = Object.fromEntries(
  Object.entries(exampleScope).filter(isRenderablePart).map(([name, entry]) => [name, entry.component]),
)

export function importsFor(names: string[]): string[] {
  const byModule = new Map<string, Set<string>>()
  for (const n of names) {
    const entry = exampleScope[n]
    if (!entry) continue
    const names = byModule.get(entry.from) ?? new Set<string>()
    names.add(n)
    byModule.set(entry.from, names)
  }
  return [...byModule]
    .sort(([a], [b]) => (a.startsWith("@/") === b.startsWith("@/") ? a.localeCompare(b) : a.startsWith("@/") ? 1 : -1))
    .map(([from, ns]) => `import { ${[...ns].sort().join(", ")} } from "${from}"`)
}
