import Link from "next/link";
const links=[["Marketplace","/marketplace"],["Rewards","/rewards"],["Staff","/staff"],["Rules","/rules"],["Sell to us","/sell-to-us"]];
export function SiteHeader(){return <header className="nav"><Link href="/" className="brand"><span className="brand-mark">A</span><span>AKTN <b>STORE</b></span></Link><nav>{links.map(([n,h])=><Link key={h} href={h}>{n}</Link>)}</nav><Link className="button button-red nav-cta" href="https://discord.gg/aktn" target="_blank">Join Discord <span>↗</span></Link></header>}
