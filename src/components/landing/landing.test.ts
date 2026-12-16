import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GuestNavbar } from "@/components/nav/guest-navbar";
import { LandingHero } from "./landing-hero";

describe("landing page", () => {
  it("sends Start journaling where it's given: sign-up for guests, Home for members", () => {
    expect(renderToStaticMarkup(createElement(LandingHero, { startHref: "/signup" }))).toMatch(
      /href="\/signup"[^>]*>Start journaling/,
    );
    expect(renderToStaticMarkup(createElement(LandingHero, { startHref: "/home" }))).toMatch(
      /href="\/home"[^>]*>Start journaling/,
    );
  });

  it("reads the headline as separate questions", () => {
    const html = renderToStaticMarkup(createElement(LandingHero, { startHref: "/signup" }));
    const text = html.match(/<h1[^>]*>(.*?)<\/h1>/)![1].replace(/<[^>]+>/g, "");
    expect(text).toBe("Had a blast? Suwata Had a bad day? Suwata or Got something in mind? Suwata");
  });

  it("gives guests the logo home, Sign up and Sign in", () => {
    const html = renderToStaticMarkup(createElement(GuestNavbar));
    expect(html).toMatch(/href="\/"/);
    expect(html).toMatch(/href="\/signup"[^>]*>Sign up/);
    expect(html).toMatch(/href="\/login"[^>]*>Sign in/);
  });
});
