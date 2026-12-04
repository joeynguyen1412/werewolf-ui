# Privacy

Updated December 4, 2026

## 1. Who is responsible for your data

The data controller is Nguyễn Duy Khánh, also known as Joey Nguyen, an individual who lives in Vietnam. I run Werewolf UI on my own. It is independent of any company.

Contact for privacy: support@werewolf-ui.dev.

This policy covers the Werewolf UI website, the Pro app under /pro, the CLI (`werewolf-ui`) when it talks to the Pro app, and email I send you. Polar is a separate controller for payment data (section 7).

## 2. What I collect and why

I collect as little as I can. Here is the full list, with the purpose and the legal basis for each. The legal bases are explained in section 3.

- **Browser preferences** (language cookie, theme, favorites, notice state, sign-in hint, your cookie choice). Purpose: remember your choices and show the right language and header. Legal basis: legitimate interest in running a usable site. These items are strictly functional and mostly stay on your browser (section 5).
- **Page views and product analytics** in your browser (PostHog EU and Vercel Web Analytics). Purpose: understand which pages and steps work and fix the sales and install funnel. Legal basis: your consent. They stay off until you accept. No advertising use. See section 6.
- **Pro account**: your email, a hashed sign-in code, and a session. Purpose: sign you in and show your license. Legal basis: contract.
- **Order and license**: Polar order id, product id, owner email, plan, team member emails, checkout id, refund state. Purpose: deliver your license, run seats, handle refunds and support, and keep tax and accounting records. Legal basis: contract and legal obligation.
- **CLI keys and CLI sign-in**: hashed keys with the account email, key name, type and last-used time, hashed device codes, and your IP address in a short-lived rate-limit row. Purpose: let the CLI install Pro for you and stop abuse. Legal basis: contract and legitimate interest in security.
- **Technical records**: a record that a Polar event was received (id and type only), the email and time of a Polar lookup, and short-lived counters for license checks. Purpose: reliability and abuse prevention. Legal basis: legitimate interest.
- **Server logs** kept by the hosting provider: IP address, request time, URL and user agent. Purpose: security and fixing errors. Legal basis: legitimate interest.
- **Emails and messages you send me**: your email address and what you write. Purpose: reply, give support, handle complaints and refunds. Legal basis: contract or legitimate interest.
- **Licensing and legal claims**: records I need to prove a license or to defend a claim. Legal basis: legitimate interest and legal obligation.

I do not collect card numbers. I do not run advertising, I do not build advertising profiles, and I do not send marketing email.

## 3. Legal bases

- **Contract**: processing needed to give you what you bought or asked for.
- **Legitimate interest**: processing for security, abuse prevention, reliability, analytics, support and defending claims, where it does not override your rights. You may object (section 14).
- **Legal obligation**: for example tax and accounting records.
- **Consent**: for analytics in your browser, everywhere, and wherever else the law requires it for an optional feature. You give it with Accept in the cookie notice or in Cookie settings, and you may withdraw it at any time from the Cookie settings link in the footer. This does not affect the processing done before. For users in Vietnam, see the note on consent in section 14.

## 4. What happens when you use Pro

- **Sign-in.** Pro sign-in sends a 6-digit code to your email. The code expires in 10 minutes and is stored hashed. There is no password. The session lasts 30 days.
- **Checkout.** Checkout sends your email to Polar as the customer email and as order metadata under `pro_email`. The license is tied to that email even if you edit the email on Polar's page. A paid order stores the Polar order id, product id, owner email and plan. A team license also stores each invited email.
- **License mail.** Mail about a team invite, a removal or a refund is sent through Resend to the address on the license. Sign-in mail comes from pro@werewolf-ui.dev. Replies go to support@werewolf-ui.dev.
- **CLI keys.** A CLI key is shown once and stored only as a SHA-256 hash, with the account email, a name, the type (login or CI) and when it was last used. An account can hold 20 keys. `npx werewolf-ui logout` removes the key from your computer and asks the Pro app to delete it. You can also remove keys on your account page.
- **CLI sign-in.** `npx werewolf-ui login` stores a SHA-256 hash of the device code and the short user code that you confirm. The row expires after 10 minutes. When you approve, the row also stores your email. Your IP address is stored in a rate-limit row for that request. An idle rate-limit row is deleted after one hour.
- **What the Pro app keeps.** Besides the license and the keys: a record that a Polar event was received (its id and type, not the full payload), the email and time of a Polar lookup, and the checkout id and email when a checkout has already granted Pro. License checks also keep a short-lived counter for the account email, and an idle counter row is deleted after one hour.

## 5. Cookies and local storage

I use only functional cookies and local storage, plus one cookie that records your cookie choice. I do not use advertising or cross-site tracking cookies. Analytics in your browser is off until you accept it in the cookie notice. Reject, Accept and Settings carry the same weight, and the Cookie settings link in the footer reopens the choice at any time.

- **Language cookie.** Choosing a language stores `werewolf-lang` in a cookie. It lasts one year, uses path `/`, and is sent with SameSite lax. Opening the home page with no cookie sends a person in Vietnam, or a browser that asks for Vietnamese, to the Vietnamese site. Everyone else gets English. A saved cookie wins over the region and the browser language. A link to a specific page keeps the language in its URL.
- **Pro session cookie.** Its name starts with `werewolf-pro`, its path is `/pro`, it is SameSite lax, and it lasts 30 days. It keeps you signed in. It is strictly necessary for sign-in.
- **Cookie choice.** `werewolf-consent` stores whether you accepted or rejected analytics. It lasts about six months, uses path `/` (so the Pro app reads the same choice), and is sent with SameSite lax. After that, or after a change to the categories, I ask again.
- **Theme.** Theme choices stay in localStorage under `werewolf-docs-prefs`: mode, accent color, gray tint, radius, and the CSS those choices produce (kept only up to 16,384 characters). Nothing in that entry is sent to a server.
- **Site notice.** Dismissing the site notice bar stores `werewolf-presale-dismissed` in localStorage so the bar stays closed.
- **Favorites.** Saved components and Pro items stay in localStorage under `werewolf-favorites`. Each entry keeps its id, kind, title, description, path, category when it has one, and the time it was saved. It is not sent to a server.
- **Sign-in hint.** localStorage keeps the last known account so the header can show it before the session check. `werewolf-account` holds the email, or an empty value when you are signed out. `werewolf-pro-access` is set to 1 when that account has Pro access, and removed otherwise.

Clearing site data for this site removes the cookies and the localStorage entries, and the cookie notice shows again. Signing out of Pro ends the session. Neither analytics tool writes a cookie or localStorage.

## 6. Analytics

- **Consent first.** Neither tool below loads until you accept analytics. If you reject, or your browser sends Do Not Track or Global Privacy Control, they do not load and the notice does not ask. You can still turn analytics on in Cookie settings if no such signal is sent. Withdrawing consent stops them at once.
- **PostHog, hosted in the EU**, counts the sales and install funnel. It is loaded without cookies: it keeps its state in memory only and does not write a cookie or localStorage. Session replay is off.
- **Vercel Web Analytics** counts page views and referrers without cookies and without following you across sites.
- **Events**: page views, `pro_cta_clicked`, `pricing_viewed`, `plan_selected`, `login_started`, `login_succeeded`, `checkout_started`, `thanks_viewed`, `pro_item_opened`, `pro_code_copied`, `order_paid`, `order_refunded`, `license_first_use` and `pro_item_installed_cli`.
- **Account identifier.** After sign-in, events about your account use an HMAC-SHA256 of your lowercased email, not the email. This is a pseudonym. It is not anonymous data, because it can still link events to the same account. I treat it as personal data.
- **Retention.** PostHog event data is kept for 12 months.
- **Objecting.** Reject analytics in the cookie notice, withdraw in Cookie settings, switch on Do Not Track or Global Privacy Control in your browser, block the analytics requests, or email me to be left out of server-side events. The server-side events about orders and licenses (`order_paid`, `order_refunded`, `license_first_use`, `pro_item_installed_cli`) are part of running your purchase and are not controlled by the cookie notice.

## 7. Who receives your data (sub-processors and other recipients)

I do not sell your data. I share it with these providers only to run the service:

- **Polar Software, Inc.** (United States): Merchant of Record. It sells you the license, takes payment, collects and pays sales tax and VAT, issues invoices and receipts, and handles first-line order support. Polar decides how it uses your payment and order data under its own Privacy Policy: https://polar.sh/legal/privacy. I do not receive your card number.
- **Neon** (Postgres database), region Singapore: stores the Pro account, license, key and technical records described above.
- **Resend** (email delivery, United States): sends sign-in and license emails.
- **PostHog, EU** (analytics, European Union): cookieless product analytics, only after you accept (section 6).
- **Vercel Inc.** (Web Analytics, United States): cookieless page-view counts, only after you accept (section 6).
- **Cloudflare, Inc.** (global network and Workers hosting, United States): hosts and delivers the website and the Pro app, protects against abuse, and keeps server logs.

I will update this list before I add or change a provider that handles personal data. Authorities and courts may also receive data when the law requires it.

## 8. International transfers

I live in Vietnam, and I operate from there. Your data is processed in Vietnam, in Singapore (Neon), in the European Union (PostHog EU), in the United States (Polar, Resend, Vercel Web Analytics, Cloudflare), and across Cloudflare's global edge network. Where data leaves your country, I rely on the safeguards that the law provides, such as the contractual terms (including standard contractual clauses where they apply) offered by these providers, and on the transfer rules that apply under the laws of Vietnam and the European Union. I carry out the transfer assessments and filings that Vietnamese law requires, where they apply.

## 9. How long I keep data

- Sign-in codes: expire after 10 minutes and are stored hashed.
- CLI device codes: expire after 10 minutes.
- Rate-limit rows (IP address) and license-check counters: deleted after one hour of being idle.
- Pro session: 30 days.
- CLI keys: until you or the account owner remove them, or until the account is deleted.
- Team member emails: until the member is removed or the license record is deleted.
- Account email and license record: while your account and license are active. After a deletion request (section 10), I keep only a minimal purchase record (order id, product, plan, date and amount) for as long as tax, accounting or legal rules require, as required by applicable Vietnamese tax and accounting laws (up to 10 years for accounting vouchers). Polar keeps its own order and tax records under its own policy.
- Support, complaint and refund emails: 24 months after the case is closed, longer if needed to handle a claim.
- Analytics events: see section 6.
- Server logs: as set by the hosting provider, typically up to 30 days.
- Browser data (cookie and localStorage): until you clear it. The language cookie lasts one year and the cookie choice about six months.

## 10. Deleting your account and data

You can ask me to delete your account and personal data. Email support@werewolf-ui.dev from the account email and say "Delete my data". I will confirm your identity from that email, then delete or anonymize your data within 30 days. If I need more time, I will tell you why.

What happens:

- I delete your account email, your sessions, your CLI keys, and your team member entries, and I stop sending you email.
- Deleting the account ends your online access: you cannot sign in, install or update Pro through the CLI. It does not by itself end the license for code that you already installed, unless you were refunded or the license was revoked. To keep a proof of your license, I keep the minimal purchase record described in section 9.
- I keep the records that the law requires me to keep, such as order and tax records. Polar keeps its own order and tax records, and you can ask Polar to handle requests about the data it holds: https://polar.sh/legal/privacy.
- If you want a refund, ask for it first (see the Terms), because a refund is simpler while the account exists.

You can also remove a CLI key or a team member on your account page, and clear browser data yourself.

## 11. Security

- Pages are served over HTTPS with HSTS.
- Sign-in codes, device codes and CLI keys are stored only as hashes. There is no password.
- The Pro app keeps only the data it needs, and I limit access to the systems that hold it to myself and to the providers listed in section 7.
- My database provider encrypts stored data at rest.
- No system is completely secure. If a breach puts your personal data at risk, I will notify you and the authorities as the law requires.

## 12. Children

Werewolf UI is a tool for developers and is not aimed at children. I do not knowingly collect personal data from children under 16. If you think a child gave me data, email me and I will delete it.

## 13. Do Not Track and "sale" of data

I respect Do Not Track and Global Privacy Control for browser analytics (section 6). I do not sell personal data, and I do not share it for cross-context behavioral advertising. I do not use or disclose sensitive personal information to infer characteristics about you. The privacy rights below apply to everyone, whatever country you live in, including residents of California.

## 14. Your rights

Under the General Data Protection Regulation (GDPR), the Vietnam Law on Personal Data Protection (Law 91/2025/QH15), and other privacy laws that apply to you, you may have the right to:

- know how your data is used (this policy);
- access your data and get a copy, including in a portable format where the law gives you that right;
- correct data that is wrong;
- delete your data (section 10);
- restrict how I use it;
- object to processing based on legitimate interest, including analytics;
- withdraw consent where I rely on consent;
- not be subject to a decision based only on automated processing that has a legal or similarly significant effect on you (I do not make such decisions);
- complain to a data protection authority.

California residents also have rights to know, delete, correct and limit the use of sensitive information. I do not discriminate against you for using these rights.

How to use them: email support@werewolf-ui.dev from your account email. I answer within 30 days. If I need more time, I will tell you why. I may ask you to confirm who you are. Using your rights is free, unless a request is clearly unfounded or excessive.

Complaints: write to me first. You may also complain to the data protection authority where you live or work. In Vietnam, that is the authority in charge of personal data protection under the Ministry of Public Security. In the European Union, it is your national data protection authority.

Consent in Vietnam: where Vietnamese law requires your consent, I ask for it in the cookie notice for analytics and when you sign in or buy, with a link to this policy. The notice states the purpose, you can say no, and you can withdraw at any time.

## 15. Changes

I may update this policy. I put the new date at the top. If a change is material, I will tell account holders by email before it applies, or put a notice on the site.

## 16. Contact

support@werewolf-ui.dev

Nguyễn Duy Khánh (Joey Nguyen), individual, Vietnam.
