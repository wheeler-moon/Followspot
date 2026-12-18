# Launch checklist: January 1, 2027

Every task between now and launch, in date order, for all of SpotPlot (Mac app, iPad app, website, license server, business). Tick items off here as they're done. `TODO.md` holds the details of each item; this is the one place to see that nothing is forgotten.

**See the unpublished website:** open `spotplot-website/index.html` in Safari ([here](../../spotplot-website/index.html) on this Mac; always the newest version)

**Who:** **W** = Wheeler (accounts, money, legal, decisions, things only the owner can do) · **B** = build work (code, docs, testing) · **W+B** = together.

**Rules until launch:** feature freeze Nov 23 (fixes and polish only), code freeze Dec 21 (showstoppers only). Test on demo copies, never real shows.

---

## By Sunday, Nov 8: start everything that takes other people's time

- [x] W: The Wheeler Moon Group LLC filed and approved (Nov 3)
- [x] W: EIN (done Nov 8)
- [x] W: Business bank account: **Mercury** (opened)
- [x] W: Book the lawyer (done Nov 30): Terms, Privacy Policy, license agreement, refunds (no refunds), auto-renewal rules; also ask about a **"SpotPlot" trademark search**
- [ ] W: Ask an accountant: sales tax, selling outside the US (Stripe Tax vs. Paddle/Lemon Squeezy)
- [x] W: D-U-N-S number for the LLC (got it Nov 20)
- [x] W: **Reserve the app name**: "SpotPlot" app record created in App Store Connect (Nov 4); first build (1.0, build 1) uploaded to TestFlight
- [x] W: Business mailing address (done Nov 30) for the Terms and Privacy Policy (a PO box or virtual address is fine)
- [x] W: Decide: **Standard and Student both launch Jan 1** (decided Nov 20); Production and Institution come later
- [x] W: Decide what beta testers get at launch: **nothing extra; beta licenses run to Jan 8, then end** (decided Dec 3)

## Nov 9 – Nov 22: finish 1.0 features

- [x] W+B: Action icons refined from beta feedback (Mac, iPad copy, printed Action Key)
- [x] W+B: "Track down" button: covered by automatic tracking (character, iris, color, custom actions) and the LQ fill-down arrow
- [x] B: Tracking: what a cue picks up from the cue above when made Tracked
- [x] W+B: Print headers pass (done Nov 30; final look in Wheeler's app review)
- [x] B: Narrow windows (half a Mac screen)
- [x] B: ⌘C / ⌘V for a cue box (select a whole cue row)
- [x] W+B: Cue Defaults second pass
- [x] W+B: iPad: dark-booth check on the real iPad (looks good, Dec 2; text zoom bug in TODO.md)
- [ ] W: Pick what's in 1.0; everything else moves to a "1.1" list on Nov 22
- [x] W+B: App security decided (Dec 3): licenses signed by the server and tied to one Mac, 2 days of grace at renewal
- [x] W: Before the Dec 7 build: make the signing key, keep it in your password manager, add it to Render as `LICENSE_SIGNING_KEY`
- [x] B: Server deployed (Dec 3) and `/health` shows the app's key

## 🛑 Nov 23: feature freeze

## Nov 23 – Dec 6: build the selling side (Stripe test mode)

- [x] W: Stripe account in the LLC's name (EIN, Mercury); products and prices made in test mode: Standard $17/mo or $170/yr, Student $8/mo or $72/yr
- [x] W: Stripe settings: receipts, failed-payment and expiring-card emails, 7-day renewal reminders, customer portal (cancel / update card), Stripe-hosted card update page (Nov 21)
- [ ] W: Stripe Tax, per the accountant
- [x] B: Stripe checkout: collects the buyer's **name**; unticked "I agree to the Terms; renews automatically until canceled" box; renewal terms by the Pay button
- [x] B: Webhooks → license server: create the license on purchase, set end dates from the subscription, `payment_failed` (24-hour grace), cancellations, `stripe_customer_id`, history
- [x] W+B: **The license email** (Postmark, approved Nov 21; sends from contact@spotplotapp.com; dashboard has Resend License Email): how a buyer gets their key. Stripe doesn't send it, so the server sends it (an email service such as Postmark or Resend, sent from spotplotapp.com with SPF/DKIM set up so it doesn't land in spam). Includes the key, the email to sign in with and the download link
- [x] B: Student .edu verification and graduation date (Student launches Jan 1)
- [x] B: `STRIPE_PORTAL_URL` on Render so Settings → Manage… opens the customer portal (Nov 21)
- [x] W+B: Full test purchase in test mode. Done Dec 6: buy → email → sign in → welcome → Settings (plan, renewal date), cancel (Dashboard) → "Ends …", undo cancel → renews again. Found and fixed: Stripe's newer webhook format left licenses with no end date (server fix pushed Dec 6). Still to check: **Dec 7** the trial on the test subscription ends and charges the declining card (4000 0000 0000 0341) → app shows the payment-failed notice; then card back to 4242, pay the invoice → "Payment fixed" and a new renewal date
- [x] W: **Activate the Stripe account** (done Dec 9, paying out to Mercury)
- [ ] W: Test Settings → Manage… → the sign-in email for Stripe's subscription page → cancel (works for any email now that the account is active; check Stripe's dashboard shows no "finish setting up" banner)
- [ ] W: After a purchase, Stripe sends buyers to thanks.html, which the teaser site doesn't have (they land on the teaser). Fixes itself when the full site goes public Dec 14
- [x] W: (checked Dec 9) Confirm the Render plan doesn't sleep when idle (a sleeping server makes the first sign-in wait ~50s) and that the disk is persistent; download a copy of the license backups somewhere off Render
- [ ] W+B: Make the app's code private: new public `spotplot-releases` repo, auto-update and the website's Download button pointed at it, then `Followspot` private (steps in TODO.md)
- [x] W: Support email: **contact@spotplotapp.com** (iCloud custom domain, Nov 21); on the website, in Help → Contact Support and the license agreement. Still to use in the App Store listing

## Dec 7: release candidate

- [x] B: Electron updated (44.11.6, Dec 2); every sheet compared, identical
- [x] W+B: iPad cleanup bugs (text zoom, Dec 3)
- [x] B: Mac release candidate built, signed, notarized, sent to beta testers (Dec 7, as **0.6.0** through auto-update and spotplot-releases; 1.0.0 is the launch build below)
- [ ] W+B: iPad build on TestFlight (external group for testers; Apple's beta review the first time). B done: builds 3 and 4 (Dec 7), build 5 with the new Example Show (Dec 8). Build 6 fixes a crash when swiping away the last flag (Dec 8). W: add build 6 to the external group, wait for Apple's review, share the public link
- [x] W: Email beta testers (sent Dec 9): what to test, how to report, and that beta licenses end Jan 8

## Dec 7 – Dec 20: triple-check

- [ ] W+B: Real shows end to end on the RC (copies of real shows, never the originals): build a show, every PDF, export → import, CSV export, FileMaker import. B Dec 8: export → import round-trip and permanent-id tests pass on every show in a copy of the real database
- [ ] W+B: iPad: pair, download, accept an update, flags, My notes, caller view, PDFs, open a `.spotplot` file
- [ ] W+B: Fresh install on a Mac that has never had SpotPlot (download from the website, open, sign in, welcome)
- [ ] W+B: Update from the current beta (0.4.x) to 1.0 through auto-update; What's New shows once
- [ ] W+B: License cases: wrong key, wrong email, third Mac, signed out, offline, ended license, turned-off license. B done Dec 8: `node scripts/test-license-cases.js` runs all of these (and tampered or copied licenses, sign-out with no internet) against a private test server; all pass. W: one real look at each screen on the RC
- [x] B: Shipped app's code is minified with no comments or notes (no visible AI traces). Dec 8: minified already; release builds now also strip notes left inside text (`webpack.stripNotes.js`), and package.json no longer says MIT. Takes effect from the next `npm run make`
- [x] W+B: Website paperwork examples (spot sheet, caller sheet, characters) and app screenshots remade from a demo show on the 1.0 release candidate. Dec 8: all sample sheets current; Characters remade with the stick-figure portraits
- [ ] B: Website: manual and support match 1.0; screenshots current; no wording that reads as AI-written; Terms/Privacy final
- [x] W: Website wording pass sent (Dec 10)
- [x] B: Website repo replaced with a fresh one without history or `CLAUDE.md` (Dec 10; old one is private `spotplot-website-old`)
- [ ] W: Promo video done (Wheeler's own cut, finishing Dec 19–20); post it on Instagram Tue Dec 23, the day the full site goes public. Dec 18: the "Be the first to get SpotPlot" link-in-bio post
- [x] W: spotplotapp.com domain set to auto-renew (HTTPS and `www` checked Dec 10)
- [x] W: **Apple signing certificate** (done Dec 7: new one ends Jan 6, 2028; the build picks it by fingerprint): your Developer ID certificate expires **Feb 1, 2027**. Make a new one in December so 1.0 and January's updates are signed with it. If the developer account moves to the LLC, **convert the existing account** (Apple support) rather than opening a new one: auto-update only works if the **Team ID stays the same** (299TQ9H5QB)

## Dec 11 – Dec 12: iPad to Apple

- [x] W+B: App Store listing ready (Dec 11; Wheeler entered it all Dec 9, with the framed upright screenshots): name, subtitle, category, free, age rating, description, keywords, support and marketing URLs, 13-inch iPad screenshots from a demo show, privacy policy URL, "Data Not Collected", encryption answer, review notes and a demo `.spotplot` file for Apple. B done Dec 8: all text, answers and 8 screenshots in `spotplot-ipad/AppStore/` (listing.md). W: paste into App Store Connect
- [x] W+B: Support and Privacy Policy pages live on spotplotapp.com (Dec 3, on `teaser`: no pricing or licenses, hidden from search; the full site replaces them)
- [x] W+B: Example Show in the iPad app swapped for the final one (Dec 7: the Palace Theatre Example Show, with stick-figure portraits; regenerate with `spotplot-ipad/scripts/make-example-show.py` if it changes)
- [ ] W: App Store Connect: EU trader question (a trader's address, phone and email show on the listing; or leave the EU out on day one). Ask the lawyer
- [x] W: 🛑 **Submit the iPad app for review** (submitted Dec 14, build 6), set to **release manually**
- [ ] W: If Apple rejects it: fix and resubmit the same week. Dec 14: Apple asked for more information (Guideline 2.1); reply and screen recording sent the same day (`spotplot-ipad/AppStore/review-reply.md`)

## Dec 13 – Dec 14: legal and website

- [ ] W+B: Lawyer's notes folded into Terms, Privacy Policy (now also covers the launch list) and the license agreement (`LICENSE.txt` / `.rtf`, which is shown when installing)
- [ ] W+B: Mailing address added to both policies
- [ ] W: Full website goes public (Tue Dec 23, with the video): GitHub → Settings → Pages → Branch `teaser` → `main` (Standard and Student buttons say "Email Me January 1" and go to the launch email box)

## 🛑 Dec 21: code freeze

- [ ] B: Mac 1.0.0 final: version in `package.json`, Unreleased in `CHANGELOG.md` becomes `## 1.0.0 (2027-01-01)` (this is What's New), `npm run make`
- [ ] W: GitHub release **saved as a draft** (DMG + `make/zip/darwin/arm64/SpotPlot-darwin.zip`), not published
- [ ] W: Final 1.0 tested once more from the draft's own files

## Dec 22 – Dec 30: holiday buffer

- [ ] W: iPad app shows "Pending Developer Release" (approved and waiting)
- [ ] W: Before going live: cancel the Stripe **test** subscriptions and turn off their test licenses in the dashboard (first one made Nov 21)
- [ ] W: Dec 29: Stripe to **live mode** (live keys and webhook secret on Render); buy one real license yourself and check it end to end
- [ ] W: Your own licenses set to **No End Date** in the dashboard (done Nov 3; check again)
- [ ] W+B: Launch announcement written (with the design message in TODO → Marketing): beta testers' email, social posts, forums and groups, press list
- [ ] W: Everything for launch day written down (below) and ready to copy and paste
- [x] W: Launch list ready (test email received Dec 8): server pushed, Postmark Broadcast stream (`broadcast-1`, done Dec 8), `LAUNCH_STREAM` and `MAILING_ADDRESS` on Render, then admin → Launch List → Send Me a Test… looks right

## 🚀 Jan 1: launch day

- [ ] W: Publish the Mac 1.0.0 GitHub release (the draft)
- [ ] W: Release the iPad app in App Store Connect
- [ ] W+B: Website: "Email Me January 1" buttons switched to Buy (the live Stripe checkout links); Download button works; push
- [ ] W: Buy a license on the live site one more time (a real card, then refund or keep it)
- [ ] W: Send the announcement
- [ ] W: Admin → Launch List → **Send Launch Email** (once the Buy buttons work); then remove the launch form from the full site
- [ ] W: Watch: the admin dashboard (new licenses), Stripe (payments), support email, App Store

## First two weeks after launch

- [ ] W+B: Answer support quickly; a 1.0.1 fix release is ready to go if something comes up (signing certificate renewed by then)
- [ ] W: Daily look at the dashboard: failed payments, people stuck at the Mac limit, ended beta licenses asking for help
- [ ] W: NY LLC publication notice (due by about **March 3, 2027**)
- [ ] B: Move launch leftovers into TODO.md; plan Q1 (Production licenses) and the iPad's Phase 2
