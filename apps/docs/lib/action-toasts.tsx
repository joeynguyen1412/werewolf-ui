"use client"

import { ToastAction, toast } from "@/registry/werewolf/ui/toast"
import type { Lang } from "@/lib/i18n"

/**
 * The toasts the docs site shows after an action: a copy, a favorite, a theme change. One table per language, read from
 * the page's lang, so a button does not need the dictionary passed down to it. The site mounts its Toaster in the
 * root layout (app/[lang]/layout.tsx).
 */
const messages = {
  en: {
    region: "Notifications",
    dismiss: "Dismiss",
    copied: "Copied to clipboard",
    codeCopied: "Code copied",
    pageCopied: "Page copied as Markdown",
    promptCopied: "Prompt copied",
    commandCopied: "Command copied",
    cssCopied: "CSS copied",
    copyFailed: "Couldn't copy",
    copyFailedHelp: "The browser blocked the clipboard. Select the text and copy it yourself.",
    favoriteSaved: "Saved to favorites",
    favoriteRemoved: "Removed from favorites",
    undo: "Undo",
    undoSavedAlt: "Press the heart button again to remove it",
    undoRemovedAlt: "Press the heart button again to save it",
    themeSaved: "Theme saved",
    themeSavedHelp: "It stays on every page of this site.",
    themeReset: "Theme reset to the default",
    themeRefused: "Theme not saved",
    themeRefusedHelp: "That color can't make a theme. Your last theme is still on.",
    cssDownloaded: "werewolf.css downloaded",
    downloadFailed: "Couldn't build werewolf.css",
    signOutFailed: "Couldn't sign out",
    signOutFailedHelp: "Check your connection and try again.",
  },
  vi: {
    region: "Thông báo",
    dismiss: "Đóng thông báo",
    copied: "Đã sao chép",
    codeCopied: "Đã sao chép code",
    pageCopied: "Đã sao chép trang dạng Markdown",
    promptCopied: "Đã sao chép prompt",
    commandCopied: "Đã sao chép lệnh",
    cssCopied: "Đã sao chép CSS",
    copyFailed: "Không sao chép được",
    copyFailedHelp: "Trình duyệt đã chặn clipboard. Hãy chọn đoạn chữ và tự sao chép.",
    favoriteSaved: "Đã lưu vào mục yêu thích",
    favoriteRemoved: "Đã bỏ khỏi mục yêu thích",
    undo: "Hoàn tác",
    undoSavedAlt: "Bấm lại button trái tim để bỏ lưu",
    undoRemovedAlt: "Bấm lại button trái tim để lưu lại",
    themeSaved: "Đã lưu theme",
    themeSavedHelp: "Theme được giữ trên mọi trang của site này.",
    themeReset: "Đã đặt lại theme mặc định",
    themeRefused: "Chưa lưu theme",
    themeRefusedHelp: "Màu đó không tạo được theme. Theme trước vẫn đang dùng.",
    cssDownloaded: "Đã tải werewolf.css",
    downloadFailed: "Không tạo được werewolf.css",
    signOutFailed: "Không đăng xuất được",
    signOutFailedHelp: "Kiểm tra kết nối rồi thử lại.",
  },
} satisfies Record<Lang, Record<string, string>>

type Message = keyof (typeof messages)["en"]

function pageLang(): Lang {
  return typeof document !== "undefined" && document.documentElement.lang === "vi" ? "vi" : "en"
}

export function toastText(key: Message, lang: Lang = pageLang()): string {
  return messages[lang][key]
}

type Copied = "codeCopied" | "pageCopied" | "promptCopied" | "commandCopied" | "cssCopied" | "copied"

/** After a copy: one toast, replaced by the next copy instead of piling up. */
export function toastCopied(what: Copied = "copied") {
  toast({ id: "copy", variant: "success", title: toastText(what) })
}

/** The clipboard refused the write. */
export function toastCopyFailed() {
  toast({ id: "copy", variant: "danger", title: toastText("copyFailed"), description: toastText("copyFailedHelp") })
}

/** A favorite saved or removed, with Undo: pressing the heart again does the same, which the alt text says. */
export function toastFavorite({ saved, title, undo }: { saved: boolean; title: string; undo: () => void }) {
  toast({
    id: "favorite",
    variant: saved ? "success" : "default",
    title: toastText(saved ? "favoriteSaved" : "favoriteRemoved"),
    description: title,
    duration: 6000,
    action: (
      <ToastAction altText={toastText(saved ? "undoSavedAlt" : "undoRemovedAlt")} onClick={undo}>
        {toastText("undo")}
      </ToastAction>
    ),
  })
}

/** A theme change saved, reset, or refused. One toast, however many steps the user picks in a row. */
export function toastTheme(result: "saved" | "reset" | "refused") {
  if (result === "refused") {
    toast({ id: "theme", variant: "danger", title: toastText("themeRefused"), description: toastText("themeRefusedHelp") })
    return
  }
  toast({
    id: "theme",
    variant: "success",
    title: toastText(result === "reset" ? "themeReset" : "themeSaved"),
    description: result === "saved" ? toastText("themeSavedHelp") : undefined,
  })
}

/** The theme file was downloaded, or could not be built. */
export function toastDownload(ok: boolean) {
  toast({ id: "download", variant: ok ? "success" : "danger", title: toastText(ok ? "cssDownloaded" : "downloadFailed") })
}

/** Signing out failed; on success the page reloads, so there is nothing to confirm. */
export function toastSignOutFailed() {
  toast({ variant: "danger", title: toastText("signOutFailed"), description: toastText("signOutFailedHelp") })
}
