# Foundation type migration audit

Joey approved the foundation scale on 2026-10-15. Each existing registry and documentation size use was reviewed by its rendered pixel size. Body, labels, menu rows and compact headings keep 14px; titles, large initials and xl controls keep 16px. Existing sm text grows from 13 to 14px. Existing xs text stays 12px. No runtime xl text use exists on the base revision.

| Existing use | Before | After | Intent |
| --- | --- | --- | --- |
| `registry/werewolf/ui/select.tsx:53` | `text-md` | `text-sm` | Keep 14px |
| `registry/werewolf/ui/dropdown-menu.tsx:29` | `text-md` | `text-sm` | Keep 14px |
| `registry/werewolf/ui/toast.tsx:27` | `text-md` | `text-sm` | Keep 14px |
| `registry/werewolf/ui/toast.tsx:45` | `text-md` | `text-sm` | Keep 14px |
| `registry/werewolf/ui/toast.tsx:46` | `text-sm` | `text-sm` | 13 to 14px |
| `registry/werewolf/ui/toggle.tsx:31` | `text-sm` | `text-sm` | 13 to 14px |
| `registry/werewolf/ui/toggle.tsx:32` | `text-md` | `text-sm` | Keep 14px |
| `registry/werewolf/ui/toggle.tsx:33` | `text-md` | `text-sm` | Keep 14px |
| `registry/werewolf/ui/toggle.tsx:34` | `text-lg` | `text-md` | Keep 16px |
| `registry/werewolf/ui/button.tsx:52` | `text-sm` | `text-sm` | 13 to 14px |
| `registry/werewolf/ui/button.tsx:53` | `text-md` | `text-sm` | Keep 14px |
| `registry/werewolf/ui/button.tsx:54` | `text-md` | `text-sm` | Keep 14px |
| `registry/werewolf/ui/button.tsx:55` | `text-lg` | `text-md` | Keep 16px |
| `registry/werewolf/ui/table.tsx:16` | `text-md` | `text-sm` | Keep 14px |
| `registry/werewolf/ui/table.tsx:33` | `text-sm` | `text-sm` | 13 to 14px |
| `registry/werewolf/ui/table.tsx:60` | `text-sm` | `text-sm` | 13 to 14px |
| `registry/werewolf/ui/table.tsx:81` | `text-sm` | `text-sm` | 13 to 14px |
| `registry/werewolf/ui/sidebar.tsx:54` | `text-md` | `text-sm` | Keep 14px |
| `registry/werewolf/ui/sidebar.tsx:296` | `text-md` | `text-sm` | Keep 14px |
| `registry/werewolf/ui/color-picker.tsx:137` | `text-sm` | `text-sm` | 13 to 14px |
| `registry/werewolf/ui/color-picker.tsx:139` | `text-md` | `text-sm` | Keep 14px |
| `registry/werewolf/ui/dialog.tsx:53` | `text-lg` | `text-md` | Keep 16px |
| `registry/werewolf/ui/dialog.tsx:55` | `text-sm` | `text-sm` | 13 to 14px |
| `registry/werewolf/ui/avatar.tsx:54` | `text-sm` | `text-sm` | 13 to 14px |
| `registry/werewolf/ui/avatar.tsx:55` | `text-lg` | `text-md` | Keep 16px |
| `registry/werewolf/ui/card.tsx:14` | `text-lg` | `text-md` | Keep 16px |
| `registry/werewolf/ui/card.tsx:16` | `text-sm` | `text-sm` | 13 to 14px |
| `registry/werewolf/ui/tabs.tsx:82` | `text-sm` | `text-sm` | 13 to 14px |
| `registry/werewolf/ui/tabs.tsx:83` | `text-md` | `text-sm` | Keep 14px |
| `registry/werewolf/ui/tabs.tsx:84` | `text-md` | `text-sm` | Keep 14px |
| `registry/werewolf/ui/tabs.tsx:85` | `text-lg` | `text-md` | Keep 16px |
| `registry/werewolf/ui/calendar.tsx:28` | `text-md` | `text-sm` | Keep 14px |
| `registry/werewolf/ui/calendar.tsx:60` | `text-md` | `text-sm` | Keep 14px |
| `registry/werewolf/ui/label.tsx:13` | `text-sm` | `text-sm` | 13 to 14px |
| `registry/werewolf/ui/label.tsx:134` | `text-sm` | `text-sm` | 13 to 14px |
| `registry/werewolf/ui/label.tsx:136` | `text-sm` | `text-sm` | 13 to 14px |
| `registry/werewolf/ui/label.tsx:139` | `text-sm` | `text-sm` | 13 to 14px |
| `registry/werewolf/ui/label.tsx:147` | `text-md` | `text-sm` | Keep 14px |
| `registry/werewolf/ui/metadata.tsx:54` | `text-sm` | `text-sm` | 13 to 14px |
| `registry/werewolf/ui/metadata.tsx:71` | `text-md` | `text-sm` | Keep 14px |
| `registry/werewolf/ui/popover.tsx:14` | `text-md` | `text-sm` | Keep 14px |
| `registry/werewolf/ui/accordion.tsx:17` | `text-md` | `text-sm` | Keep 14px |
| `registry/werewolf/ui/accordion.tsx:29` | `text-sm` | `text-sm` | 13 to 14px |
| `registry/werewolf/ui/empty-state.tsx:29` | `text-lg` | `text-md` | Keep 16px |
| `registry/werewolf/ui/empty-state.tsx:30` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/components/site-header.tsx:22` | `text-md` | `text-sm` | Keep 14px |
| `apps/docs/components/home-page.tsx:38` | `text-lg` | `text-md` | Keep 16px |
| `apps/docs/components/home-page.tsx:64` | `text-md` | `text-sm` | Keep 14px |
| `apps/docs/components/home-page.tsx:67` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/components/home-page.tsx:83` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/components/doc-view.tsx:72` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/components/doc-view.tsx:100` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/components/doc-view.tsx:138` | `text-md` | `text-sm` | Keep 14px |
| `apps/docs/components/doc-view.tsx:157` | `text-md` | `text-sm` | Keep 14px |
| `apps/docs/components/doc-view.tsx:175` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/components/doc-view.tsx:191` | `text-md` | `text-sm` | Keep 14px |
| `apps/docs/components/doc-view.tsx:192` | `text-md` | `text-sm` | Keep 14px |
| `apps/docs/components/doc-view.tsx:229` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/components/site-nav.tsx:13` | `text-md` | `text-sm` | Keep 14px |
| `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:96` | `text-md` | `text-sm` | Keep 14px |
| `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:97` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:156` | `text-md` | `text-sm` | Keep 14px |
| `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:159` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:178` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:226` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:263` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:303` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:315` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:413` | `text-md` | `text-sm` | Keep 14px |
| `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:416` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:425` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:438` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:471` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:512` | `text-md` | `text-sm` | Keep 14px |
| `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:514` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:548` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:553` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:576` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:608` | `text-md` | `text-sm` | Keep 14px |
| `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:617` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:632` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:642` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/app/[lang]/(docs)/components/component-cards.tsx:81` | `text-md` | `text-sm` | Keep 14px |
| `apps/docs/app/[lang]/(docs)/components/component-cards.tsx:89` | `text-sm` | `text-sm` | 13 to 14px |
| `apps/docs/app/[lang]/(docs)/components/component-cards.tsx:105` | `text-sm` | `text-sm` | 13 to 14px |

The remaining small-text uses retain their class and adopt the approved 14px size:

| Existing use | Before | After | Intent |
| --- | --- | --- | --- |
| `apps/docs/app/[lang]/(docs)/docs/foundations/colors/page.tsx:80` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/app/[lang]/(docs)/docs/foundations/colors/page.tsx:112` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/app/[lang]/(docs)/docs/foundations/colors/page.tsx:160` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/app/[lang]/(docs)/docs/foundations/colors/page.tsx:173` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/app/[lang]/(docs)/docs/tokens/motion-demo.tsx:29` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/app/[lang]/(docs)/docs/tokens/motion-demo.tsx:66` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/app/[lang]/(docs)/docs/tokens/page.tsx:104` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/app/[lang]/(docs)/docs/tokens/page.tsx:105` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/app/[lang]/(docs)/docs/tokens/page.tsx:106` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/app/[lang]/(docs)/docs/tokens/page.tsx:112` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/app/[lang]/(docs)/docs/tokens/page.tsx:168` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/app/[lang]/(docs)/docs/tokens/page.tsx:169` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/app/[lang]/(docs)/docs/tokens/page.tsx:184` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/app/[lang]/(docs)/docs/tokens/page.tsx:233` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/app/[lang]/(docs)/docs/tokens/page.tsx:244` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/app/[lang]/(docs)/docs/tokens/page.tsx:266` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/app/[lang]/(docs)/docs/tokens/page.tsx:267` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/app/[lang]/(docs)/docs/tokens/page.tsx:293` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/app/[lang]/(docs)/docs/tokens/page.tsx:319` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/components/docs-sidebar.tsx:74` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/components/on-this-page.tsx:11` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/components/page-skeletons.tsx:13` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/components/page-skeletons.tsx:42` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/components/page-skeletons.tsx:43` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/components/theme-panel.tsx:52` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/components/theme-panel.tsx:243` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/components/theme-panel.tsx:247` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/components/theme-panel.tsx:251` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/components/theme-panel.tsx:278` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/components/theme-panel.tsx:305` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/components/theme-panel.tsx:325` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `apps/docs/components/theme-panel.tsx:328` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `registry/werewolf/ui/alert.tsx:9` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `registry/werewolf/ui/alert.tsx:64` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `registry/werewolf/ui/breadcrumb.tsx:10` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `registry/werewolf/ui/combobox.tsx:26` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `registry/werewolf/ui/field.tsx:33` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `registry/werewolf/ui/field.tsx:34` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `registry/werewolf/ui/progress.tsx:40` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `registry/werewolf/ui/progress.tsx:42` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `registry/werewolf/ui/separator.tsx:26` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `registry/werewolf/ui/table-selection.tsx:20` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `registry/werewolf/ui/table-selection.tsx:22` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |
| `registry/werewolf/ui/tooltip.tsx:15` | `text-sm` | `text-sm` | Helper text, captions, dense controls or docs text: 13 to 14px |

Specs follow the matching component parts. Token names used as sample data, compiler tests and invalid-style fixtures retain their meaning. Historical decision entries and archived research records remain unchanged.
