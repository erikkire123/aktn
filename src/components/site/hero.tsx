"use client";
import { motion, useReducedMotion } from "framer-motion";
import { Store } from "lucide-react";
import { DISCORD, SITE } from "@/lib/config";
import { ButtonLink } from "../ui/button";
import { DiscordIcon } from "./discord-icon";

const ease = [0.22, 1, 0.36, 1] as const;

function Word({ text, className, letterClass, delay }: { text: string; className: string; letterClass: string; delay: number }) {
  const reduce = useReducedMotion();
  return (
    <span className={`block whitespace-nowrap ${className}`} aria-hidden>
      {text.split("").map((ch, i) => (
        <motion.span
          key={i}
          className={`inline-block ${letterClass}`}
          initial={reduce ? false : { y: "0.4em", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.9, delay: delay + i * 0.06, ease }}
        >
          {ch}
        </motion.span>
      ))}
    </span>
  );
}

export function Hero() {
  const reduce = useReducedMotion();
  return (
    <section className="relative pb-12 pt-10 text-center sm:pt-16">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-[38%] -z-10 h-[60%] w-[90%] max-w-3xl -translate-x-1/2 -translate-y-1/2 rounded-full bg-crimson/25 blur-[110px]" />
      <h1 className="sr-only">AKTN STORE — {SITE.tagline}</h1>
      <div className="display select-none font-extrabold leading-[0.8] tracking-[-0.065em]">
        <Word text="AKTN" delay={0} className="text-[clamp(72px,24vw,232px)]" letterClass="text-silver-gradient" />
        <Word
          text="STORE"
          delay={0.18}
          className="text-[clamp(56px,19vw,184px)] [text-shadow:0_10px_60px_rgba(229,22,43,0.35)]"
          letterClass="bg-gradient-to-b from-[#ff4a5c] via-crimson to-crimson-deep bg-clip-text text-transparent"
        />
      </div>

      <motion.div initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.75, ease }}>
        <p className="display mx-auto mt-8 max-w-xl text-[22px] font-semibold leading-snug tracking-[-0.02em] text-paper sm:text-[26px]">{SITE.tagline}</p>
        <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-silver-dim">Yen, crates and exclusive items — paid in Robux, handled by real staff in Discord.</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <ButtonLink href="/marketplace" size="lg">
            <Store className="size-[18px]" /> Browse products
          </ButtonLink>
          <ButtonLink href={DISCORD.primary} external variant="secondary" size="lg">
            <DiscordIcon className="size-[18px]" /> Join Discord
          </ButtonLink>
        </div>
      </motion.div>
    </section>
  );
}
