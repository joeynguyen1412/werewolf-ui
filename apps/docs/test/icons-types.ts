import { IconPlus, IconStar } from "@/registry/werewolf/lib/icons";

export const rated = IconStar({ filled: true, size: 16 });

// @ts-expect-error filled is only on star and heart
export const added = IconPlus({ filled: true });
