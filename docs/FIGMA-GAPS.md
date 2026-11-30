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

## Not verified pixel by pixel yet

- **Tablet (834) and mobile (375) frames.** The Figma MCP API's monthly limit
  on the Starter plan ran out after the desktop renders, so those frames
  couldn't be downloaded for a side-by-side check. The layout was checked
  against their structure (section order and sizes from the file's metadata):
  section order matches, and gutters now match (72 px tablet, 30 px mobile).
  A pixel-level tablet/mobile pass needs either the next month's quota or a
  paid Figma seat.
- **Connect Wallet** desktop is within a few pixels of Figma (image height
  690 vs 642). Left as is.
