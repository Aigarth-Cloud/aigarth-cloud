/**
 * Sealed-bid disclosure guard (GHSA-hxx9-3vx2-cpf3).
 *
 * GET /v1/auctions/:idOrSlug/bids is public and previously returned every
 * bid (amount + bidder) for any auction, including active sealed-bid
 * auctions — leaking competitors' valuations and enabling snipe-to-win.
 * Bids for a sealed-bid auction are now hidden until it settles. These
 * tests pin the predicate that drives that behaviour.
 */

import { describe, it, expect } from "vitest";
import { sealedBidsHidden } from "../services/bids.js";

describe("sealedBidsHidden", () => {
  it("hides bids for a sealed-bid auction that has not settled", () => {
    expect(sealedBidsHidden("sealed_bid", "scheduled")).toBe(true);
    expect(sealedBidsHidden("sealed_bid", "live")).toBe(true);
    expect(sealedBidsHidden("sealed_bid", "ended")).toBe(true);
  });

  it("reveals sealed bids once the auction is settled", () => {
    expect(sealedBidsHidden("sealed_bid", "settled")).toBe(false);
  });

  it("never hides english or dutch auction bids", () => {
    expect(sealedBidsHidden("english", "live")).toBe(false);
    expect(sealedBidsHidden("dutch", "live")).toBe(false);
  });
});
