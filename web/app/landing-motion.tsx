"use client";

import { useEffect } from "react";
import Lenis from "lenis";

export default function LandingMotion() {
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const landing = document.querySelector<HTMLElement>(".site-landing");
    if (!landing) return;

    let lenis: Lenis | undefined;
    let observer: IntersectionObserver | undefined;
    let heroObserver: IntersectionObserver | undefined;
    const sections = landing.querySelectorAll<HTMLElement>("[data-landing-reveal]");
    const hero = landing.querySelector<HTMLElement>(".landing-opening");

    function configure() {
      lenis?.destroy();
      lenis = undefined;
      observer?.disconnect();
      heroObserver?.disconnect();
      hero?.removeAttribute("data-hero-visible");
      sections.forEach((section) => delete section.dataset.revealPending);
      if (preference.matches) return;

      lenis = new Lenis({ lerp: 0.1, smoothWheel: true, autoRaf: true });
      observer = new IntersectionObserver((entries, view) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          delete (entry.target as HTMLElement).dataset.revealPending;
          view.unobserve(entry.target);
        }
      }, { threshold: 0.12 });
      if (hero) {
        heroObserver = new IntersectionObserver(([entry]) => {
          hero.toggleAttribute("data-hero-visible", entry.isIntersecting);
        });
        heroObserver.observe(hero);
      }

      for (const section of sections) {
        if (section.getBoundingClientRect().top < window.innerHeight) continue;
        section.dataset.revealPending = "";
        observer.observe(section);
      }
    }

    function followAnchor(event: MouseEvent) {
      if (!lenis || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!anchor || anchor.target || !anchor.hash || anchor.origin !== location.origin || anchor.pathname !== location.pathname || anchor.search !== location.search) return;
      const target = document.getElementById(anchor.hash.slice(1));
      if (!target) return;
      event.preventDefault();
      if (location.hash !== anchor.hash) history.pushState(null, "", anchor.hash);
      if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
      target.focus({ preventScroll: true });
      const offset = Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      lenis.scrollTo(window.scrollY + target.getBoundingClientRect().top - offset);
    }

    configure();
    preference.addEventListener("change", configure);
    landing.addEventListener("click", followAnchor);
    return () => {
      preference.removeEventListener("change", configure);
      landing.removeEventListener("click", followAnchor);
      lenis?.destroy();
      observer?.disconnect();
      heroObserver?.disconnect();
      hero?.removeAttribute("data-hero-visible");
      sections.forEach((section) => delete section.dataset.revealPending);
    };
  }, []);

  return null;
}
