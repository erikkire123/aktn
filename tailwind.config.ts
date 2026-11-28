import type { Config } from "tailwindcss";
const config: Config = { content:["./app/**/*.{ts,tsx}","./components/**/*.{ts,tsx}"], theme:{extend:{colors:{ink:"#080809",panel:"#111114",line:"#242428",crimson:"#d51f38"},fontFamily:{sans:["Inter","Arial","sans-serif"]},boxShadow:{glow:"0 0 50px rgba(213,31,56,.14)"}}},plugins:[]};
export default config;