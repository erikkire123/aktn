"use client";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import Image from "next/image";
import { ShoppingBag } from "lucide-react";
import { DISCORD, SITE } from "@/lib/config";
import { ButtonLink } from "../ui/button";
import { DiscordIcon } from "./discord-icon";

const ease = [0.32, 0.72, 0, 1] as const;

export function Hero() {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [4, -4]), { stiffness: 120, damping: 20 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-6, 6]), { stiffness: 120, damping: 20 });

  return (
    <section className="relative pb-10 pt-6 text-center sm:pt-10">
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 30, scale: 0.96, filter: "blur(10px)" }}
        animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
        transition={{ duration: 1.1, ease }}
        className="relative mx-auto max-w-4xl [perspective:1400px]"
        onPointerMove={(e) => {
          if (reduce) return;
          const r = e.currentTarget.getBoundingClientRect();
          mx.set((e.clientX - r.left) / r.width - 0.5);
          my.set((e.clientY - r.top) / r.height - 0.5);
        }}
        onPointerLeave={() => {
          mx.set(0);
          my.set(0);
        }}
      >
        <div aria-hidden className="absolute -inset-x-10 -inset-y-6 -z-10 rounded-[48px] bg-crimson/25 blur-[80px]" />
        <motion.div style={reduce ? undefined : { rotateX: rx, rotateY: ry }} className="glass-strong rounded-[28px] p-2 sm:rounded-[36px] sm:p-2.5">
          <div className="relative overflow-hidden rounded-[22px] sm:rounded-[28px]">
            <Image src="/banner.webp" alt="AKTN STORE" width={1600} height={640} priority className="h-auto w-full" sizes="(min-width: 1024px) 900px, 100vw" />
            <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[22px] ring-1 ring-inset ring-white/10 sm:rounded-[28px]" />
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_35%,rgb(255_255_255/0.07)_50%,transparent_65%)]" />
          </div>
        </motion.div>
      </motion.div>

      <motion.div initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.45, ease }}>
        <h1 className="display text-silver-gradient mx-auto mt-10 max-w-3xl text-[38px] font-semibold leading-[1.04] sm:text-[60px]">{SITE.tagline}</h1>
        <p className="mx-auto mt-4 max-w-xl text-[16px] leading-relaxed text-silver sm:text-[17px]">
          Yen, crates and exclusive items for Revengers X — priced in Robux, delivered by real staff through Discord tickets.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <ButtonLink href="/marketplace" size="lg">
            <ShoppingBag className="size-[18px]" /> Browse products
          </ButtonLink>
          <ButtonLink href={DISCORD.primary} external variant="secondary" size="lg">
            <DiscordIcon className="size-[18px]" /> Join Discord
          </ButtonLink>
        </div>
      </motion.div>
    </section>
  );
}
