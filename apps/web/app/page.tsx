/**
 * Root page (`/`).
 *
 *   The default landing for the Aigarth Cloud main domain.
 *
 *   History:
 *     - Until Phase 31 the root rendered the operator marketing
 *       page (the "platform" pitch). After Phase 31 that page
 *       was moved to `/home` to make room for the GROW experience.
 *
 *   Today:
 *     - `/` redirects to `/grow` (the GROW landing). New users
 *       arrive in the experience; existing users with a session
 *       keep theirs and can flip back to Build at any time.
 *     - The original marketing page is at `/home` if you want
 *       the operator pitch.
 *
 *   Why a server redirect (not a client one):
 *     - The GROW layout reads the experience cookie client-side
 *       and the theme selector also runs client-side. A server
 *       redirect lands the user on `/grow` with no flash of the
 *       wrong surface.
 *     - SEO crawlers see a 308 and follow it correctly.
 *
 *   We use `permanentRedirect` (308) because this is a one-way
 *   door: the operator pitch is no longer at the root.
 */

import { permanentRedirect } from "next/navigation";

export default function RootRedirect() {
  permanentRedirect("/grow");
}
