export type Product = { id:string; name:string; category:string; unit:string; price:number; description:string; available:boolean; stock:string };
export const products:Product[] = [
{id:"yen-1k",name:"1,000 Yen",category:"Yen",unit:"1k ¥",price:3,description:"In-game Yen delivered through an arranged trade.",available:true,stock:"Available"},
{id:"yen-10k",name:"10,000 Yen",category:"Yen",unit:"10k ¥",price:25,description:"A convenient mid-size Yen package.",available:true,stock:"Available"},
{id:"yen-100k",name:"100,000 Yen",category:"Yen",unit:"100k ¥",price:195,description:"Bulk Yen package.",available:true,stock:"Available"},
{id:"yen-1m",name:"1,000,000 Yen",category:"Yen",unit:"1m ¥",price:1700,description:"Large Yen package.",available:true,stock:"Available"},
{id:"yen-25m",name:"2,500,000 Yen",category:"Yen",unit:"2.5m ¥",price:3250,description:"Largest listed Yen package.",available:true,stock:"Available"},
...([{c:"Fall Crates",p:[5,35,300,2500],desc:"Unobtainable Fall crate."},{c:"Release Crates",p:[3,23,200,1700],desc:"Release crate."},{c:"Series 2 Crates",p:[3,20,175,1450],desc:"Series 2 crate."},{c:"Series 1 Crates",p:[3,20,175,1450],desc:"Series 1 crate."}] as const).flatMap(({c,p,desc})=>[1,10,100,1000].map((q,i)=>({id:c.toLowerCase().replaceAll(" ","-")+"-"+q,name:`${q.toLocaleString()} ${c.replace(" Crates","")} ${q===1?"Crate":"Crates"}`,category:c,unit:`${q} ${q===1?"crate":"crates"}`,price:p[i],description:desc,available:true,stock:"Available"}))),
...([{n:"Elf Ears",p:250},{n:"Headless",p:800},{n:"Brass Knuckles",p:325},{n:"Glowing Chains",p:650},{n:"Alucard Outfit",p:325},{n:"Broly",p:650},{n:"Chris Grip",p:325},{n:"Senju Outfit",p:325},{n:"Mai Sakurajima",p:1000},{n:"Hakari Aura",p:2000}] as const).map(x=>({id:x.n.toLowerCase().replaceAll(" ","-"),name:x.n,category:"Exclusive Items",unit:"1 item",price:x.p,description:"Exclusive Revengers X item. Confirm stock in Discord.",available:true,stock:"Check stock"}))
];
export const categories=["All","Yen","Fall Crates","Release Crates","Series 2 Crates","Series 1 Crates","Exclusive Items"];
export const premiumPrice=(price:number)=>Math.round(price*.7*100)/100;
