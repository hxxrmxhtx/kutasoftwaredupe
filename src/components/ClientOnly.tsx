"use client";

import dynamic from "next/dynamic";

const Loading = () => <div className="flex flex-1 items-center justify-center p-10 text-slate-500">Loading…</div>;

/**
 * The builder and practice apps depend on browser-only state (localStorage,
 * random seeds), so they render only in the browser.
 */
export const BuilderClient = dynamic(() => import("./builder/BuilderApp").then((m) => m.BuilderApp), {
  ssr: false,
  loading: Loading,
});

export const PracticeClient = dynamic(() => import("./practice/PracticeApp").then((m) => m.PracticeApp), {
  ssr: false,
  loading: Loading,
});
