// The same standalone SVG is used for draft frames, preview, source and export.
// Only these fixed templates (no user text or generated HTML) enter the SVG.
export const draftNames = ["Welcome", "Home", "Browse", "Detail", "Checkout", "Profile"];
const violet = "#705cff", ink = "#252333", mist = "#f3f2f8", grey = "#dedde8";
function rect(x:number,y:number,w:number,h:number,fill=mist,r=7) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
}
function dot(cx:number,cy:number,r:number,fill=violet) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
}
function text(x:number,y:number,value:string,size=14,color=ink,anchor="start") {
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}" font-weight="650">${value}</text>`;
}
function art(x:number,y:number,w:number,h:number,i=0) {
  const theme = [
    ["#dedaff","#ffe69f","#b6a4ff","#826af9","#5642c6"],
    ["#ffdcc9","#fff6d7","#ffb984","#ff9571","#d25761"],
    ["#caf0e8","#fffad0","#84d2cf","#56b3ba","#317988"],
  ][i%3];
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 100 100" preserveAspectRatio="none">
    <rect width="100" height="100" rx="9" fill="${theme[0]}"/>
    ${dot(68,29,14,theme[1])}
    <path d="M0 64L28 22L82 83H0" fill="${theme[2]}"/>
    <path d="M0 69L32 51L66 74L100 39V90Q100 100 90 100H10Q0 100 0 90" fill="${theme[3]}"/>
    <path d="M0 81Q24 62 57 81T100 68V90Q100 100 90 100H10Q0 100 0 90" fill="${theme[4]}"/>
    </svg>`;
}
const lines = (x:number,y:number,w:number) => rect(x,y,w,8,grey)+rect(x,y+15,w*.68,6,"#eae9f1");
const action = (label:string) => rect(16,429,190,43,violet,14)+text(111,456,label,14,"white","middle");
const nav = (active:number) => rect(12,421,198,51,mist,20)+
  ["M-8 0L0 -7L8 0V8H-8Z","M-7 -7H7V7H-7ZM0 -7V7M-7 0H7","M-7 -7H7V8L0 3L-7 8Z","M-8 8Q0 -4 8 8M-4 -4A4 4 0 1 1 4 -4A4 4 0 1 1 -4 -4"].map((d,i)=>
    `<g transform="translate(${41+47*i} 446)">${active===i?dot(0,0,18,violet):""}<path d="${d}" stroke="${active===i?"white":"#878497"}" fill="none" stroke-linejoin="round" stroke-width="2.3"/></g>`).join("");
const rows = (y:number,n:number) => Array.from({length:n},(_,i)=>
  art(16,y+60*i,48,48,i)+lines(76,y+13+60*i,100)).join("");
function content(title:string) {
  switch(title) {
    case "Welcome": return art(14,47,194,228)+text(111,320,"Welcome",27,ink,"middle")+
      rect(33,339,156,8,grey)+rect(55,355,112,8,mist)+dot(99,397,3,grey)+dot(111,397,4)+dot(123,397,3,grey)+action("Get started");
    case "Home": return text(16,67,"Home",25)+dot(188,58,15,"#e5e0ff")+art(16,87,190,129)+
      text(16,246,"For you",18)+rows(264,2)+nav(0);
    case "Browse": return text(16,67,"Browse",24)+rect(16,82,190,35,mist,16)+
      '<circle cx="34" cy="98" r="6" stroke="#868294" fill="none" stroke-width="2"/><path d="M38 102l6 6" stroke="#868294" stroke-width="2"/>'+
      rect(55,96,86,7,grey)+[0,1,2,3].map(i=>{const x=16+(i%2)*100,y=134+Math.floor(i/2)*138;
        return art(x,y,90,93,i+1)+lines(x,y+104,74)}).join("")+nav(1);
    case "Detail": return art(14,44,194,194,1)+text(16,275,"Details",24)+
      rect(16,293,75,18,"#e5e0ff")+rect(98,293,57,18,mist)+
      [185,170,183,92].map((w,i)=>rect(16,332+i*16,w,7,grey)).join("")+action("Continue");
    case "Checkout": return text(16,69,"Checkout",23)+rows(95,2)+
      text(16,250,"Payment",16)+rect(16,266,190,57,"#eae7ff",12)+rect(29,284,32,21,violet,4)+
      rect(74,291,80,7,"#b6acf6")+dot(185,295,7)+rect(16,354,190,2,mist)+text(16,389,"Total",17)+rect(137,378,68,11,grey)+action("Confirm");
    default: return dot(111,99,47,"#e2ddff")+dot(111,87,16)+
      '<path d="M78 132Q111 78 144 132Q111 160 78 132" fill="#705cff"/>'+
      text(111,182,"Profile",24,ink,"middle")+rect(60,200,102,7,grey)+
      ["Account","Preferences","Help"].map((label,i)=>rect(16,241+i*53,190,44,mist,12)+text(30,269+i*53,label,13)+text(184,269+i*53,"›",17)).join("")+nav(3);
  }
}
export function wireframe(title:string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="222" height="497" viewBox="0 0 222 497" font-family="Inter,Arial,sans-serif">
    ${rect(0,0,222,497,"#fff",0)}${text(19,22,"9:41",10)}
    ${[0,1,2,3].map(i=>rect(164+i*4,20-i*2,3,3+i*2,ink,1)).join("")}
    ${rect(184,15,16,8,ink,2)}
    ${content(title)}${rect(77,487,68,4,ink)}
  </svg>`;
}
export const draftSource = (title:string) => "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(wireframe(title));
