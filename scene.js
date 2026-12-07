// Deterministic schematic. Geometry is generated locally and contains no captured data.
const projects = [...document.querySelectorAll(".project")];
const filters = document.querySelector("#filters");
const categories = ["全部", ...new Set(projects.map(project => project.dataset.category))];
for (const category of categories) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = category;
  button.setAttribute("aria-pressed", String(category === "全部"));
  button.addEventListener("click", () => {
    for (const sibling of filters.children) sibling.setAttribute("aria-pressed", String(sibling === button));
    for (const project of projects) project.hidden = category !== "全部" && project.dataset.category !== category;
  });
  filters.append(button);
}
filters.hidden = false;

function initScene(canvas) {
  const context = canvas.getContext("2d");
  if (!context) return;
  let seed = 524;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const dots = [];
  const palette = {
    street: [51, 91, 101], lane: [205, 226, 220], facade: [69, 140, 150],
    glass: [96, 193, 192], roof: [124, 196, 193], tree: [85, 174, 135],
    vehicle: [248, 169, 92], signal: [156, 241, 212]
  };
  function point(x, y, z, color, size = 1) {
    dots.push({ x, y, z, color, size, light: 0.48 + random() * 0.52 });
  }
  function box(x, y, z, width, length, height, shade, topShade, step) {
    for (let i = 0; i <= width; i += step) {
      for (let j = 0; j <= length; j += step) point(x+i,y+j,z+height,topShade);
    }
    for (let h = 0; h <= height; h += step) {
      const wall = (Math.floor(h / step) % 6 === 0 && shade === "facade") ? "glass" : shade;
      for (let i = 0; i <= width; i += step) {
        point(x+i,y,z+h,wall); point(x+i,y+length,z+h,wall);
      }
      for (let j = 0; j <= length; j += step) {
        point(x,y+j,z+h,wall); point(x+width,y+j,z+h,wall);
      }
    }
  }
  // Sparse road returns, solid kerbs and broken lane markings.
  for (let i = 0; i < 17500; i++) {
    const x = random()*52-26, y = random()*74-37;
    if (Math.abs(x)<8 || Math.abs(y)<4.5) point(x,y,0,"street");
  }
  for (let y=-37; y<=37; y+=0.13) {
    if (Math.abs(y)<4.5) continue;
    for (const x of [-8,-7.7,7.7,8]) point(x,y,0.12,"roof");
    if ((y+40)%5 < 2.6) for (const x of [-3.7,0,3.7]) point(x,y,0.05,"lane",1.4);
  }
  for (let x=-26; x<=26; x+=0.15) {
    if (Math.abs(x)>8) {
      for (const y of [-4.5,4.5]) point(x,y,0.1,"roof");
      if ((x+30)%4 < 2) point(x,0,0.1,"lane");
    }
  }
  // Zebra crossing, two rows of buildings, roadside trees, and traffic.
  for(let x=-7;x<7;x+=0.95) for(let dx=0;dx<0.4;dx+=0.15)
    for(let y=5.2;y<7.4;y+=0.17) point(x+dx,y,0.06,"lane");
  for (const side of [-1,1]) for (const y of [-33,-22,-12,8,18,29]) {
    const w=4+random()*4,l=4+random()*4,h=3+random()*8;
    const x=side===1 ? 13+random()*3 : -13-w-random()*3;
    box(x,y,0,w,l,h,"facade","roof",0.48);
    box(x+w*0.3,y+l*0.28,h,1.7,2.1,0.8,"facade","roof",0.35);
    const tx=side*10.5, ty=y+2.5;
    for(let z=0;z<3.6;z+=0.15) point(tx,ty,z,"roof");
    for(let i=0;i<420;i++){
      const a=random()*Math.PI*2, v=random()*2-1, r=Math.sqrt(1-v*v)*(1.4+random()*0.6);
      point(tx+Math.cos(a)*r,ty+Math.sin(a)*r,4.0+v*2,"tree");
    }
  }
  for(const [x,y] of [[1.1,-11],[-5.7,12],[4.9,20],[-2.6,-25]]) {
    box(x,y,0.38,1.85,4.5,0.75,"vehicle","vehicle",0.14);
    box(x+0.15,y+0.8,1.13,1.55,2.4,0.64,"glass","vehicle",0.15);
  }
  let angle = -0.58, depth = false;
  function draw() {
    const width = canvas.width, height = canvas.height;
    context.fillStyle="#0b151b"; context.fillRect(0,0,width,height);
    context.fillStyle="#1d3138";
    for(let x=12;x<width;x+=23) for(let y=12;y<height;y+=23) context.fillRect(x,y,1.15,1.15);
    const cs=Math.cos(angle), sn=Math.sin(angle), scale=8.9;
    const plotted = dots.map(dot => {
      const u=dot.x*cs-dot.y*sn, v=dot.x*sn+dot.y*cs;
      return {dot, depth:v+0.6*dot.z, x:width*0.5+u*scale, y:height*0.56-v*scale*0.52-dot.z*scale*0.88};
    }).sort((a,b)=>b.dot.y*cs+b.dot.x*sn-(a.dot.y*cs+a.dot.x*sn) || a.dot.z-b.dot.z);
    for(const p of plotted) {
      const t=Math.min(1,Math.max(0,(p.depth+35)/70));
      const base=depth ? [239-173*t,152+65*t,89+138*t] : palette[p.dot.color];
      const light=p.dot.light*(1.07-0.15*t);
      context.fillStyle="rgb("+base.map(c=>Math.round(c*light)).join(",")+")";
      context.fillRect(p.x,p.y,p.dot.size*1.65,p.dot.size*1.65);
    }
  }
  document.querySelector("#view").addEventListener("click",()=>{angle+=Math.PI/6;draw();});
  const depthButton=document.querySelector("#depth");
  depthButton.addEventListener("click",()=>{depth=!depth;depthButton.setAttribute("aria-pressed",String(depth));draw();});
  draw();
  document.querySelector(".view-controls").hidden=false;
}
initScene(document.querySelector("#scene"));
