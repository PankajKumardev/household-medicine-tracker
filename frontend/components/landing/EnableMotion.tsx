"use client";

import { useEffect } from "react";

export function EnableMotion() {
  useEffect(() => {
    document.documentElement.classList.add("js");
  }, []);

  return null;
}
