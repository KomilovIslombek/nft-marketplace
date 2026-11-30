# Figma vs. the built site

Compared on 2026-11-30: each desktop frame of the
[Figma file](https://www.figma.com/design/rZrfOdLveTRirGv5bMojpp/NFT-Marketplace--Copy---Copy---Copy-)
(1280 px) against the site rendered at 1280 px, side by side.

The file has 7 page types × 3 sizes (desktop 1280 / tablet 834 / mobile 375):
Homepage, Create Account, Artist Page, NFT Page, Connect Wallet, Marketplace,
Rankings.

## Fixed in this pass

| Where | Gap | Fix |
|---|---|---|
| All pages | Content column was 1100 px; Figma uses 1050 px (115 px gutters at 1280). Tablet gutters were 55 px; Figma uses 72 px. | `.container-section`: `max-width: 1050px`, tablet `padding-inline: 72px` (`abstracts/_base.scss`) |
| Homepage hero | Columns were `1fr 1fr`, so the headline wrapped differently from Figma | Two `510px` columns with a 30 px gap (`layout/_hero.scss`) |
| Homepage, Top Creators | Title 28 px and subtitle 16 px, smaller than every other section; Figma uses 38 / 22. Showed 8 cards; Figma shows 3 rows of 4. | 38/22 px desktop, 28/16 below; limit 12 (`_top-creators.scss`, `top-creators.js`) |
| Homepage, Top Categories | No tablet/mobile heading scale | 28/16 px below desktop |
| Marketplace | Hero and tabs padding stacked on top of `.container-section`'s own 80 px, so the gaps were about twice Figma's | Removed the double padding (`pages/_marketplace.scss`) |
| Marketplace | "Browse through more than 50k NFTs" (template number) | Honest subtitle |
| NFT page | "Go To Artist Page" button next to "More From This Artist" was missing | Added; links to the real artist page (`nft.html`, `nft-detail.js`) |
| Artist page | No cover image, and the avatar sat below the cover instead of overlapping it | 320 px cover from the artist's own newest NFT under the Figma gradient; avatar overlaps by half (`pages/_artist.scss`, `artist.js`) |
| Rankings | Plain table; Figma has each row as a rounded card, an outlined header pill, a rank circle, and four equal-width 22 px tabs | Card rows with 20 px spacing, header pill, rank circle, equal tabs; no grey band behind the list (`pages/_rankings.scss`) |
| Create Account / Login | Image column was full viewport height; inputs were dark and 56 px | 690 px section; white 46 px inputs with a grey outline, 330 px form column (`layout/_auth.scss`, `_auth-form.scss`) |

## Different on purpose (no backend behind the Figma content)

These stay different. Copying them would mean showing fake data or controls
that do nothing. Reasoning: [DECISIONS.md](DECISIONS.md#1-no-fake-data-on-screen).

| Figma | Site |
|---|---|
| Hero stats "240k+ / 100k+ / 240k+" | Real counts from `GET /api/stats` |
| "Trending Collection" (made-up collections, "1025+") | "Top Categories": same card layout, real categories and counts |
| "Auction ends in 59:59:59" | "Spotlight": the most traded NFT with real sales and volume |
| Marketplace "Collections 67" tab | Removed: there are no collections |
| NFT page: auction timer, "View on Etherscan", "View Original", tags | Omitted: no blockchain or auctions. The category is shown as the tag. |
| Artist: wallet address, Follow button, social links, "250k+ Volume", "3000+ Followers" | Omitted. Real stats instead: NFTs created, NFTs owned, listed value. |
| Footer social icons, "Join our community" | Link to the source code. The icons linked nowhere. |
| Category filter chips on Marketplace | Not in Figma; added so the page can actually be filtered |
| "Continue with Google" + "Log in" link on Create Account | Not in Figma; real features |

## Tablet (834) and mobile (375) pass

Compared on 2026-11-30 against the exported frames in `design/figma/`, with
exact layer geometry from `tools/figma-layout.mjs` (Figma REST API) and
full-page headless-Chrome screenshots of the site at 834 and 375 px. After
the pass every page is within about 10 px of its frame in section spacing,
type sizes and layout; the page heights differ only by real data (more or
fewer NFTs) and the deliberate differences above. No horizontal scroll at
either width.

| Where | Gap | Fix |
|---|---|---|
| All pages | Header was 100 px tall with 30 / 20 px side padding; Figma's navigation is 54 px with 50 px (tablet) / 30 px (mobile) padding | `abstracts/_base.scss`, `layout/_header.scss` (menu overlay now starts at 54 px) |
| Homepage hero | 40 px above and below instead of 80 (tablet); card image 240 / 260 px instead of 221 / 206 (Figma's card is square); stat labels in Space Mono instead of Work Sans; mobile stats spread edge to edge instead of three 85 px columns; subtitle forced into Title Case | `layout/_hero.scss` |
| Homepage, Top Categories | Its own 80 px padding stacked on the container's 40 px, doubling the gap; no 10 px between heading and subhead | `layout/_top-categories.scss` |
| Homepage, Top Creators | Showed 9 creators below desktop; Figma shows 6 on tablet, 5 on mobile | `layout/_top-creators.scss` (the rest are hidden there, the ranking is unchanged) |
| Homepage, Browse Categories | Heading stayed 38 px; Figma uses 28 below desktop | `layout/_browse-categories.scss` |
| Homepage, Discover More | Cards had a hard 330 px minimum, so on a 375 screen they ran 15 px into the right gutter; 60 px header gap instead of 40; 40 px bottom padding instead of 80 / 60 | `layout/_discover-more.scss` |
| Homepage, Spotlight | Tablet: content in the middle of the banner and the stats panel on its own row; Figma has text and panel side by side at the bottom, 60 px above the edge. 100 px margin under the banner that Figma doesn't have. Mobile: 60 px gaps instead of 30 | `layout/_spotlight.scss` |
| Homepage, How it works | Mobile card text centred; Figma left-aligns it beside the icon | `layout/_how-it-works.scss` |
| Homepage, newsletter | Tablet photo shrank to 227 px (flex item) instead of 300; 40 px bottom padding instead of 80; subtitle forced into Title Case | `layout/_join-us.scss` |
| Create Account / Login | Tablet stacked a 945 px image above the form; Figma keeps image and form side by side (397 px image, 40 px gap). Mobile image 425 px instead of 232. Field gap 42 px instead of 15 (a reserved error line); title 40 / 28 px instead of 38; grey subtitle instead of white | `layout/_auth.scss`, `layout/_auth-form.scss` (the error line now appears only when there's an error, below desktop) |
| Create Account / Login, all sizes | The input icons were white PNGs on the white inputs, i.e. invisible | Tinted grey with a CSS filter, 20 px as in Figma (`layout/_auth-form.scss`) |
| Connect Wallet | Same stacking as Create Account on tablet; wallet buttons 72 px instead of 60 | `pages/_connect-wallet.scss` |
| Artist | Avatar overlapped the cover by 60 px instead of 70; on mobile it was 88 px and left-aligned instead of 120 px and centred. Name 34 px instead of 38 / 28; stats wrapped onto two rows on mobile; bio label and text 22 / 18 px instead of 16; NFT grid 100 px from the tabs instead of 80 | `pages/_artist.scss` |
| NFT page | Tablet: price card under the text instead of a 295 px column beside it; image 320 px instead of 420. Mobile: price card at the bottom; Figma puts it right under the title. Labels, minted date, creator and description at desktop sizes (22 / 18 px) instead of 16; "Go To Artist Page" sat beside the heading on mobile instead of under the cards | `pages/_nft-detail.scss` |
| Marketplace | Header 40 px padding instead of 60 (tablet); title 34 px instead of 38 / 28; tab labels 22 px instead of 16; the grid section's own padding stacked on the container's | `pages/_marketplace.scss` |
| Rankings | Header 50 / 30 px padding instead of 40; title 34 px instead of 38 / 28. Tablet: Figma has no "NFTs Sold" column and 24 px avatars. Mobile: rows were stacked cards with a label per value; Figma has one compact line per creator (#, artist, volume) and short tab labels (7d / 30d / 90d) on one row | `pages/_rankings.scss`, `rankings.html` (full tab names kept as `aria-label`) |

Also different on purpose below desktop:

- **Rankings mobile drops the Change column**, and with it the footnote that
  explains it, because the Figma 375 frame has no Change column. Change is
  still on tablet and desktop.
- **Tab counts stay on mobile** (Figma hides them on the artist page); they
  are real numbers.
- **The Figma tablet homepage has the Discover More NFTs section twice**
  (two identical 700 px blocks, a leftover in the file). The site has it
  once, which is why that frame is 700 px taller than the page.
- **Connect Wallet** desktop is within a few pixels of Figma (image height
  690 vs 642). Left as is.
