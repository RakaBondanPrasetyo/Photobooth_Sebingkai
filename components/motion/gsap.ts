"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

// GSAP is for scroll/timeline work only; Motion handles UI state (PROMPT_BUILD_WEBSITE.md §3).
gsap.registerPlugin(ScrollTrigger, useGSAP);

export { gsap, ScrollTrigger, useGSAP };

export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
