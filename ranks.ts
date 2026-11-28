export const ranks=[{name:"Customer",orders:1,spend:0,discount:3},{name:"Returning Customer",orders:2,spend:0,discount:5},{name:"Loyal Customer",orders:3,spend:0,discount:8},{name:"VIP Customer",orders:5,spend:1000,discount:10}];
export function getRank(orders:number,spent:number){return [...ranks].reverse().find(r=>orders>=r.orders||(r.spend>0&&spent>=r.spend))??null;}
