// All dimensions are in logical pixels. Rasterising edges by row keeps roofs,
// hills and diagonals on the same grid as the people, even on a Retina display.
export const sceneWidth = 208;
export const sceneHeight = 94;

export function paintScene(ctx, setting, seed) {
  const {scene, japanese} = setting;
  const W = sceneWidth, H = sceneHeight;
  const mirrors = seed % 2;
  let state = seed >>> 0;
  function rand(n) {
    state = (Math.imul(state,1664525) + 1013904223) >>> 0;
    return Math.floor(state / 4294967296 * n);
  }
  function box(c,x,y,w,h) { ctx.fillStyle=c; ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h)); }
  function shape(color, vertices) {
    const ys=vertices.map(p=>p[1]);
    for(let y=Math.max(0,Math.floor(Math.min(...ys)));y<Math.min(H,Math.max(...ys));y++) {
      const crossings=[];
      for(let i=0;i<vertices.length;i++) {
        const [x1,y1]=vertices[i], [x2,y2]=vertices[(i+1)%vertices.length];
        if ((y1<=y+.5 && y2>y+.5) || (y2<=y+.5 && y1>y+.5)) crossings.push(x1+(y+.5-y1)*(x2-x1)/(y2-y1));
      }
      crossings.sort((a,b)=>a-b);
      for(let i=0;i+1<crossings.length;i+=2) box(color,Math.round(crossings[i]),y,Math.round(crossings[i+1])-Math.round(crossings[i]),1);
    }
  }
  function line(c,x,y,ex,ey,t=1) {
    const steps=Math.max(Math.abs(ex-x),Math.abs(ey-y),1);
    for(let i=0;i<=steps;i++) box(c,x+(ex-x)*i/steps,y+(ey-y)*i/steps,t,t);
  }
  function scatter(colors, n, x,y,w,h,length=3) {
    for(let i=0;i<n;i++) box(colors[rand(colors.length)],x+rand(w),y+rand(h),1+rand(length),1);
  }
  function windowAt(x,y,w,h,lit="#f7d992",frame="#64504a") {
    box(frame,x-1,y-1,w+2,h+3);box(lit,x,y,w,h);
    box(frame,x+(w>>1),y,1,h);box(frame,x,y+(h>>1),w,1);box("#ecd39e",x-2,y+h+1,w+4,1);
  }
  function tree(x,y,size,blossom=false,pine=false) {
    const a=blossom?["#9b6464","#cb8182","#eeaca0","#f8cdb4"]:["#384f4e","#577664","#76966e","#acc183"];
    box("#714f42",x-1,y-size/2,3,size/2);line("#795742",x,y-5,x-4,y-12);
    if(pine) {
      for(let i=0;i<3;i++) {
        const top=y-size+i*size*.19, span=size*(.15+i*.045);
        shape(a[0],[[x,top],[x-span,top+size*.48],[x+span,top+size*.48]]);
        shape(a[2],[[x,top],[x-span,top+size*.4],[x,top+size*.34]]);
      }
      return;
    }
    const r=size*.32;
    for(const [dx,dy,m] of [[0,0,1],[-.53,.25,.68],[.56,.22,.79],[-.16,-.45,.73]]) {
      const cx=x+dx*r,cy=y-size*.67+dy*r,s=r*m;
      shape(a[0],[[cx-s,cy-s*.4],[cx-s*.5,cy-s],[cx+s*.5,cy-s],[cx+s,cy-s*.32],[cx+s,cy+s*.46],[cx+s*.4,cy+s],[cx-s*.65,cy+s*.8],[cx-s,cy+s*.3]]);
      box(a[1],cx-s*.8,cy-s*.4,s*1.35,s*.95);box(a[2],cx-s*.55,cy-s*.73,s,s*.63);
      scatter(a.slice(2),5,cx-s*.6,cy-s*.5,Math.max(1,s),Math.max(1,s*.6),2);
    }
  }
  const sand = ["loess","courtyard","mine","nile","oasis","study"].includes(scene);
  const night = ["forest","dish","bridge","spaceport","habitat","underground","tomb"].includes(scene);
  const dusk = scene === "camp";
  const mist = scene === "han-gate" || scene === "gate" || scene === "river-fort";
  function hills(y,depth,ink) {
    const points=[[-12,H],[-12,y]];
    for(let x=-6;x<W+20;x+=12) points.push([x,y-rand(depth)]);
    points.push([W+20,H]);shape(ink,points);
  }
  function sky() {
    const bands=night?["#25324e","#444c6b","#776779","#c49083"]
      :dusk?["#2f3b58","#5d5066","#a86a5a","#e4b278"]
      :mist?["#5e8193","#84a2ab","#b8c9be","#e4d7b4"]
      :sand?["#86afbc","#adc6c1","#d1d2b6","#ead4a5"]
      :["#74a3bd","#93bac9","#b4d1cd","#e1dabc"];
    const gradient=ctx.createLinearGradient(0,0,0,46);
    bands.forEach((ink,i)=>gradient.addColorStop(i/3,ink));
    box(gradient,0,0,W,H);
    const sunX=20+rand(165),sunY=dusk?24+rand(7):9+rand(11);
    const sunColor=night?"#f3dcaa":dusk?"#f7c074":"#ffebae";
    box(sunColor,sunX,sunY,9,7);box(sunColor,sunX-1,sunY+2,11,3);
    if(night) scatter(["#f7dfba","#b2c4d7"],85,0,0,W,31,1);
    else if(dusk) {
      scatter(["#f2d7ae","#b9c0d4"],28,0,0,W,17,1);
      for(let i=0;i<5;i++){
        const x=rand(W),y=12+rand(16),w=14+rand(18);
        box("#7a5a68",x-2,y+1,w+4,2);box("#c27e68",x,y,w,2);box("#eab682",x+3,y-1,w*.5,2);
      }
    } else for(let i=0;i<7;i++){
      const x=rand(W),y=5+rand(24),w=11+rand(15);
      box("#cdd7cb",x-2,y+1,w+5,2);box("#e3e0c7",x,y,w,2);box("#ecedd6",x+3,y-2,w*.55,3);
    }
    hills(43,mist?20:16,night?"#596278":dusk?"#4b4d62":mist?"#667d83":sand?"#b2987e":"#91a69f");
    hills(49,mist?16:14,night?"#404c60":dusk?"#393f50":mist?"#4c6269":sand?"#ac8767":"#6e8c80");
  }
  function ground(base, flecks, start=57) {
    box(base,0,start,W,H-start);scatter(flecks,170,0,start,W,H-start,4);
  }
  function water(y=48) {
    box(night?"#4d737c":"#659da0",0,y,W,28);
    scatter(["#9ac4b9","#90b6ae","#c0d2ba","#547e87"],100,0,y,W,24,8);
  }
  function house(x,y,w,h,type) {
    const side=Math.ceil(w*.16),top=y-h;
    const grey=type==="tile" || type==="earth", stone=type==="stone";
    const wall=type==="earth"?"#d5b584":stone?"#a8a29a":type==="brick"?"#c58f72":"#e2c9a6";
    const shade=type==="earth"?"#a2805d":stone?"#807f82":"#ae8b76";
    box(shade,x+side,top,w-side,h);box(wall,x,top,w-side,h);box("#756b62",x-1,y,w+2,2);
    if(type==="earth" || type==="brick" || stone) scatter([shade,"#c4a68c"],Math.ceil(w*h/24),x+1,top+1,w-side-2,h-2,3);
    const roof=grey?"#515a59":stone?"#5a6668":"#995c48";
    shape(roof,[[x-4,top],[x+4,top-7],[x+w-6,top-7],[x+w+3,top]]);
    line(grey?"#828477":"#c28465",x+4,top-7,x+w-5,top-7,2);
    for(let i=4;i<w-6;i+=4) line(grey?"#69716b":"#b3775c",x+i+3,top-5,x+i,top-1);
    box("#584e48",x-3,top,w+6,2);
    const door=x+Math.floor(w*.46);
    box("#65554b",door,y-h*.68,7,h*.68);box("#856950",door+1,y-h*.63,4,h*.6);
    for(let i=4;i<w-8;i+=13) if(Math.abs(x+i-door)>7)windowAt(x+i,top+5,5,6,grey?"#aeafa0":"#e1ce9a");
  }
  function path(base="#cbb794") {
    shape(base,[[104,57],[114,57],[166,H],[37,H]]);
    for(let i=0;i<28;i++){const y=61+rand(33);box("#ac997c",103+(rand(2)?1:-1)*rand((y-55)*1.35),y,1+rand(4),1);}
  }
  function boat(x,y,sail=true) {
    shape("#624e48",[[x,y],[x+34,y],[x+29,y+5],[x+6,y+5]]);
    box("#c89968",x+3,y,28,1);
    if(sail){box("#665142",x+17,y-18,1,18);shape("#f5dfae",[[x+16,y-18],[x+5,y-3],[x+16,y-3]]);}
  }
  function quay() {
    ground("#bea681",["#a48b6a","#d8c39d"],72);
    for(let x=0;x<W;x+=13) {box("#715f52",x,68,3,7);box("#e2c596",x,68,3,1);}
    box("#967654",0,70,W,2);
  }
  function street() {
    const rows=scene==="city"?6:5;
    for(let i=0;i<rows;i++){
      const w=38+rand(12),x=i*(W/rows)-4,h=(scene==="city"?28:19)+rand(22),y=60-h;
      const wall=["#b8a797","#a6aeb1","#b6b8a6","#cbac95"][i%4];
      box("#777e82",x,y,w,h);box(wall,x,y,w-5,h);box("#6b787a",x-1,y-1,w+2,2);
      for(let row=y+5;row<51;row+=8)for(let k=x+5;k<x+w-7;k+=8)windowAt(k,row,4,4,"#abced0","#687a7d");
      box("#575e64",x+3,51,w-9,9);
      if(scene==="shops" || japanese) {
        box(i%2?"#b36252":"#486f71",x,47,w-5,5);
        for(let k=x+2;k<x+w-8;k+=5)box("#efdcaf",k,48,2,2);
        box("#ddc6a2",x+6,54,5,5);
      }
    }
    ground("#919799",["#a6aaa7","#838a8d"],62);box("#d0c8b6",0,61,W,4);box("#686e70",0,65,W,2);
    for(let x=-5;x<W;x+=34)box("#e0d7b7",x,80,16,2);
    for(const x of [19,166]) {box("#6b6257",x,22,2,43);box("#605e55",x-3,24,8,2);}
    for(let x=0;x<W;x++){const y=18+Math.round(7*Math.sin((x-19)*Math.PI/147));box("#5e6468",x,y,1,1);}
  }
  function interior(kind) {
    const wooden=kind==="study", rail=kind==="train", lab=kind==="lab";
    box(wooden?"#c7ac7a":rail?"#997453":lab?"#96acaf":"#c3bca4",0,0,W,66);
    scatter(wooden?["#bda174","#d1b989"]:["#a9b4ab","#c8c2ab"],100,0,4,W,58,2);
    box(wooden?"#765c42":"#657579",0,0,W,4);
    ground(wooden?"#afa182":rail?"#a47d60":"#a5a99d",["#968e7d","#c0b59e"],65);
    for(let x=-40;x<240;x+=21)line("#938b7c",100+(x-100)*.5,65,x,94);
    for(const y of [69,78,91])box("#978d7a",0,y,W,1);
    function desk(x,y,w) {
      box("#5b493d",x+2,y+3,3,10);box("#795d41",x+w-5,y+3,3,10);
      box("#76563f",x,y,w,4);box("#c39763",x-1,y-1,w+2,2);
      box("#e7d5a8",x+4,y-2,7,2);box("#a7987e",x+7,y-3,1,1);
    }
    if(kind==="kitchen" || kind==="library") {
      windowAt(80,10,45,26,"#c7d6c9");
      for(const x of [7,135]){
        box("#83644c",x,9,63,51);box("#584a43",x+3,12,57,45);
        for(let row=0;row<3;row++){
          const y=15+14*row;
          for(let i=0;i<8;i++){
            const bx=x+5+i*6, height=4+rand(5);
            const ink=["#b56858","#cba76d","#7c9692","#dfcf9e"][rand(4)];
            if(kind==="library"){box(ink,bx,y+8-height,4,height);box("#d1c4a6",bx,y+6,3,1);}
            else {box("#d7bd97",bx,y+4,5,3);box("#9fa99a",bx+1,y+7,3,1);}
          }
          box("#b58e63",x+1,y+9,61,2);
        }
      }
      desk(9,62,51);desk(150,61,47);
      if(kind==="kitchen"){box("#9b7a63",9,64,51,11);box("#514840",25,68,17,7);box("#db985f",31,71,5,3);box("#414b50",20,57,26,4);box("#7f8780",23,55,20,2);}
      return;
    }
    if(rail) {
      for(let x=7;x<W;x+=46) {
        windowAt(x,12,34,25,"#cfdee0","#524e4c");
        for(let i=0;i<4;i++)shape("#a0afb5",[[x+i*7,35],[x+6+i*7,22+rand(6)],[x+11+i*7,35]]);
        box("#775947",x-2,9,4,31);box("#ba9667",x-3,9,39,2);
        box("#713f43",x-2,48,36,13);box("#9b5950",x-1,47,33,5);box("#8a5b49",x-1,62,32,5);
        for(let k=0;k<5;k++)line("#a96f60",x+3+k*6,49,x+4+k*6,57);
        shape("#aa805e",[[x-2,10],[x+7,10],[x+2,23],[x+4,36],[x-2,36]]);
        box("#d9bd84",x-2,23,5,1);
      }
      box("#bd9f72",0,4,W,2);box("#6b584a",0,7,W,1);
      for(const x of [12,160]){box("#58483e",x-1,71,22,11);box("#a07850",x,70,20,10);box("#d4ac77",x+4,70,2,10);box("#d4ac77",x+14,70,2,10);box("#604b41",x+7,68,6,2);}
      return;
    }
    if(wooden){
      // A lattice opens onto the loess hills. Low ink desks leave a centre aisle.
      box("#6e5840",8,9,65,31);box("#c4d1bb",11,12,59,24);
      shape("#b29772",[[11,29],[29,20],[40,26],[52,19],[70,27],[70,36],[11,36]]);
      for(let x=11;x<72;x+=10)box("#735b43",x,10,2,29);
      for(const y of [18,29])box("#795f42",9,y,63,2);
      for(const x of [0,81,195])box("#7c5b41",x,0,4,66);
      shape("#f5d98b38",[[11,38],[70,38],[97,64],[50,64]]);
      shape("#f9dd954d",[[50,66],[96,66],[68,78],[10,78]]);
      for(let i=0;i<5;i++)line("#ac936f",55+i*8,67,25+i*9,77);
      for(let i=0;i<3;i++){
        const x=104+i*17;box("#674d38",x-1,9,12,2);box("#e4ce96",x,11,10,25);
        for(let y=14;y<33;y+=4){box("#72614b",x+4,y,3,1);box("#72614b",x+5,y-1,1,3);}
        box("#72553d",x-1,36,12,2);
      }
    } else if(lab){
      for(let x=8;x<134;x+=23){windowAt(x,10,19,18,"#b3d4d0","#667b7c");}
      desk(4,46,83);desk(137,49,65);
      for(const x of [16,43,152,182]){
        box("#465e66",x,35,12,9);box("#90c4ab",x+2,37,8,4);line("#dddfac",x+3,39,x+7,37);
        box("#64747b",x+4,44,3,3);
      }
      for(const x of [34,68,175]){box("#65898f",x,37,3,7);box("#cae5d4",x,37,3,2);}
      return;
    } else {
      box("#896f52",32,9,102,32);box("#415c53",35,12,96,26);
      for(let i=0;i<19;i++)box("#acb9a3",40+rand(68),17+rand(13),2+rand(7),1);
      box("#e7ddbf",122,38,5,1);windowAt(160,10,35,23,"#c0d6cd");
      if(japanese){
        line("#b0beb3",97,34,97,16);line("#b0beb3",91,29,123,29);
        for(let x=0;x<23;x++){const y=31-(x-11)**2/10;box("#d2cf9e",98+x,Math.round(y),1,1);}
        box("#a69e85",144,10,6,6);box("#f4eed4",145,11,4,4);box("#56616a",147,11,1,3);
      }
    }
    desk(11,50,43);desk(150,54,43);desk(-5,76,53);desk(160,79,54);
    if(wooden){box("#554b43",28,46,4,3);line("#715439",29,47,31,41);box("#8d6849",164,50,18,2);}
  }
  function stonework(x,y,w,h) {
    box("#798686",x,y,w,h);
    for(let j=1;j<h;j+=4)for(let i=(j%8===1?0:4);i<w-4;i+=9)box("#9da7a0",x+i,y+j,6,2);
  }
  function castle() {
    stonework(0,28,81,33);stonework(129,26,84,35);
    for(const [x,y] of [[7,13],[55,20],[150,13],[188,17]]) {
      stonework(x,y,17,61-y);
      for(let i=0;i<17;i+=6)box("#83908d",x+i,y-3,4,4);
      windowAt(x+5,y+8,4,8,"#59656a","#657071");
      box("#884b50",x+10,y+3,3,8);
    }
  }
  function hanRoof(x,y,w,h) {
    // Sweeping upturned-eaves Chinese timber pavilion roof with ridge finials.
    shape("#3c484f",[[x-5,y],[x+2,y-h+2],[x+7,y-h],[x+w-7,y-h],[x+w-2,y-h+2],[x+w+5,y]]);
    box("#58676e",x-3,y-2,w+6,2);
    line("#9fa394",x+6,y-h,x+w-6,y-h,1);
    box("#c7b88c",x+5,y-h-2,2,2);box("#c7b88c",x+w-7,y-h-2,2,2);
    // Upturned flying corner tips (翘角)
    box("#3c484f",x-7,y-2,3,2);box("#6c7d82",x-6,y-3,2,1);
    box("#3c484f",x+w+4,y-2,3,2);box("#6c7d82",x+w+4,y-3,2,1);
    for(let i=3;i<w-3;i+=4) line("#54646b",x+i+1,y-h+1,x+i-1,y-1);
    box("#2d3339",x-4,y,w+8,1);
  }
  function warBanner(x,topY,poleH,color,trim="#e3b65e") {
    box("#4e3c30",x,topY,1,poleH);
    box("#d4ab5a",x-1,topY-1,3,2);
    box(color,x+1,topY+2,5,15);
    box(trim,x+1,topY+2,5,1);box(trim,x+1,topY+16,5,1);
    box("#ffffff28",x+2,topY+4,1,10);
    shape(color,[[x+1,topY+17],[x+6,topY+17],[x+4,topY+21]]);
  }
  function hanGate() {
    // Distant rammed-earth & grey-brick Han fortress wall with central arched gate
    const wallTop = 36, wallBot = 62;
    box("#7d7263",0,wallTop+10,W,wallBot-(wallTop+10));
    box("#697378",0,wallTop,W,12);
    // Masonry brick courses & rammed-earth strata
    for(let y=wallTop+2;y<wallTop+11;y+=3)
      for(let x=(y%2?2:6);x<W;x+=10) box("#848f92",x,y,6,1);
    for(let y=wallTop+13;y<wallBot-2;y+=4)
      for(let x=(y%8===1?0:5);x<W;x+=11) box("#988974",x,y,7,2);
    scatter(["#5a5248","#a6957c","#576166"],110,0,wallTop+1,W,wallBot-wallTop-2,3);
    // Chinese crenellations (女墙垛口)
    box("#555e63",0,wallTop-1,W,2);
    for(let x=1;x<W;x+=9) {
      box("#7b8588",x,wallTop-5,6,4);
      box("#9ca5a2",x,wallTop-5,6,1);
    }
    // Central arched city gateway (城门洞)
    shape("#3d3637",[[90,wallBot],[90,48],[94,43],[101,41],[107,41],[114,43],[118,48],[118,wallBot]]);
    shape("#b3a690",[[88,49],[93,42],[101,39],[107,39],[115,42],[120,49],[118,49],[114,43],[107,41],[101,41],[94,43],[90,49]]);
    // Vermilion timber gate doors ajar inside the arch
    box("#8a3a2d",91,48,5,14);box("#8a3a2d",112,48,5,14);
    for(const gy of [51,55,59]){box("#e0b668",93,gy,1,1);box("#e0b668",114,gy,1,1);}
    // Left primary watchtower pavilion (汉关城楼)
    const tx=11, tw=52;
    box("#493b37",tx+3,24,tw-6,13);
    for(let px=tx+4;px<=tx+tw-6;px+=9) { box("#994032",px,24,3,13); box("#bd5c48",px,24,1,13); }
    box("#5b4135",tx+1,23,tw-2,2);box("#c79b56",tx+2,34,tw-4,2);
    for(const wx of [tx+15,tx+26,tx+37]) { box("#332929",wx,26,5,6); box("#e8ba68",wx+1,27,3,4); }
    hanRoof(tx,24,tw,8);
    // Upper pavilion tier
    box("#463834",tx+11,11,tw-22,7);
    for(let px=tx+12;px<=tx+tw-14;px+=8) box("#994032",px,11,2,7);
    hanRoof(tx+8,11,tw-16,6);
    // Right flank watchtower
    const rx=147, rw=48;
    box("#493b37",rx+3,25,rw-6,12);
    for(let px=rx+4;px<=rx+rw-6;px+=9) { box("#994032",px,25,3,12); box("#bd5c48",px,25,1,12); }
    box("#c79b56",rx+2,34,rw-4,2);
    for(const wx of [rx+14,rx+28]) { box("#332929",wx,27,5,5); box("#e8ba68",wx+1,28,3,3); }
    hanRoof(rx,25,rw,7);
    // Vertical Han war banners
    const flagColors = ["#b53f30","#c9943d","#435b78"];
    warBanner(68,14,24,flagColors[seed%3]);
    warBanner(136,15,23,flagColors[(seed+1)%3]);
    warBanner(197,18,20,flagColors[(seed+2)%3]);
    ground("#a99674",["#8f7d60","#c4b18c","#786a52"],60);
    path("#c4ae86");
    tree(182,66,22,false,true);
  }
  function camp() {
    // Han / Three Kingdoms military camp at dusk: pitched tents, palisades, braziers, banners
    ground("#887157",["#715d47","#a48c6d","#5e4c3b"],56);
    // Distant palisade fence stakes (营栅)
    for(let x=66;x<146;x+=5) {
      if(x>90 && x<118) continue;
      const h=11+(x%3);
      box("#5a4435",x,60-h,3,h);box("#7e614a",x,60-h,1,h);
      box("#8f7156",x+1,59-h,1,2);
    }
    box("#49362a",66,53,26,2);box("#49362a",118,53,28,2);
    // Background smaller campaign tent on far right
    shape("#bca887",[[173,56],[179,45],[197,45],[204,56]]);
    box("#9a8567",191,45,12,11);box("#8e392d",173,54,31,2);
    // Left main command tent (帅帐)
    shape("#dfd2b5",[[7,62],[15,43],[55,43],[64,62]]);
    shape("#baa788",[[50,43],[55,43],[64,62],[53,62]]);
    box("#99382c",8,58,55,3);box("#ddb260",8,60,55,1);
    line("#6e533e",15,43,55,43,2);
    box("#d9b15e",14,40,2,3);box("#d9b15e",54,40,2,3);
    // Warm tent doorway glow
    box("#362b2b",28,50,13,12);box("#c98643",31,54,7,7);box("#f0bd6b",33,56,3,4);
    // Right officer tent
    shape("#d4c3a2",[[142,61],[149,47],[177,47],[184,61]]);
    shape("#b09b7c",[[171,47],[177,47],[184,61],[174,61]]);
    box("#99382c",143,58,40,2);box("#382c2c",156,52,9,9);box("#c58545",159,55,4,5);
    // Tall command banner (帅旗)
    warBanner(22,12,33,"#a8362a","#e6bb64");
    warBanner(186,19,29,"#b88836","#f0d48a");
    path("#a68f6d");
    // Glowing tripod iron braziers (篝火盆)
    for(const [bx,by] of [[65,61],[138,60]]) {
      box("#f5a64728",bx-8,by+4,21,5);
      box("#3c3d44",bx,by,7,3);box("#565860",bx+1,by,5,1);
      line("#35363d",bx+1,by+3,bx-1,by+8);line("#35363d",bx+5,by+3,bx+7,by+8);
      box("#d95929",bx+1,by-2,5,2);box("#f5ad45",bx+2,by-3,3,2);box("#fff0ab",bx+3,by-3,1,1);
    }
  }
  function riverFort() {
    // Yangtze river stockade & ancient Chinese war-ships (江岸水寨)
    box("#46727c",0,43,W,31);
    scatter(["#75a3a5","#9ec2bc","#355b65","#b5ccb9"],125,0,44,W,28,9);
    // Ancient Chinese ribbed-sail war-ships (楼船 / 战船)
    function warShip(x,y,scale=1) {
      const w=Math.round(34*scale), h=Math.round(5*scale);
      shape("#513d34",[[x,y],[x+w,y],[x+w-4,y+h],[x+5,y+h]]);
      box("#846148",x+5,y-Math.round(4*scale),w-12,Math.round(4*scale));
      box("#6b4c39",x+Math.round(w*.5),y-Math.round(20*scale),1,Math.round(20*scale));
      const sx=x+Math.round(w*.22), sw=Math.round(w*.45), sh=Math.round(14*scale), sy=y-Math.round(18*scale);
      box("#d8b274",sx,sy,sw,sh);box("#b98c53",sx+sw-3,sy,3,sh);
      for(let by=sy+3;by<sy+sh;by+=3) box("#825b37",sx,by,sw,1);
      box("#b83f30",x+Math.round(w*.5)+1,y-Math.round(20*scale),5,2);
    }
    warShip(20,57,1);
    warShip(124,52,.78);
    // Left river palisade & hanging river lantern
    for(let x=2;x<34;x+=5) { box("#5e4636",x,52+(x%3),3,22); box("#7f6149",x,52+(x%3),1,22); }
    box("#4a372a",0,58,35,2);
    box("#513d30",34,47,2,25);box("#e7b65b",31,51,4,5);box("#fff0b5",32,52,2,3);
    // Right timber water-fort watchtower (水寨望楼)
    const fx=155, fw=46;
    for(const px of [fx+4,fx+16,fx+30,fx+40]) { box("#5a4233",px,48,3,26); box("#7a5c47",px,48,1,26); }
    box("#48362a",fx+2,50,fw-4,3);
    box("#6b4d3a",fx+5,34,fw-10,16);
    for(let px=fx+6;px<=fx+fw-8;px+=8) box("#964031",px,34,2,16);
    box("#9c4233",fx+3,47,fw-6,3);box("#d8ad5d",fx+3,47,fw-6,1);
    box("#2f2829",fx+16,37,14,7);box("#e5b564",fx+18,38,10,5);
    hanRoof(fx,34,fw,7);
    warBanner(fx-4,18,32,"#b63f30","#e4b760");
    // Foreground weathered timber jetty / quay
    ground("#8e7558",["#755f47","#ab9170","#624f3c"],71);
    for(let y=73;y<H;y+=5) box("#68533f",0,y,W,1);
    for(let x=6;x<W;x+=19) { box("#594435",x,67,4,8); box("#c9ab80",x,67,4,1); }
    box("#765c45",0,69,W,2);
  }
  function space() {
    box("#354456",0,0,W,H);box("#172942",7,5,W-14,49);
    if(scene==="underground"){
      for(let x=7;x<199;x+=12){const h=9+rand(30);box("#496276",x,53-h,9,h);for(let y=54-h;y<51;y+=5)box("#a8dace",x+2,y,4,1);}
    } else {
      scatter(["#dbe0cb","#8eaab8","#e3c3a7"],120,8,7,191,42,1);
      for(let y=0;y<20;y++){const w=Math.round(Math.sqrt(1-((y-10)/10)**2)*16);box(y<10?"#cea37d":"#b18772",154-w,13+y,w*2,1);}
      line("#c7b79c",130,36,179,16,2);
    }
    for(const x of [4,60,133,201]){box("#566b77",x,3,3,51);box("#8c9e9c",x,5,1,46);}
    ground("#607481",["#728994","#536477"],59);
    for(let x=-20;x<248;x+=29)line("#455c6a",104+(x-104)*.44,60,x,94,1);
    for(const x of [2,153]){shape("#344959",[[x+4,46],[x+46,46],[x+53,56],[x,56]]);box("#475b68",x+2,56,48,12);
      for(let i=0;i<4;i++){box("#80bcbc",x+5+i*10,49,7,3);box("#e7b27c",x+5+i*10,54,3,1);}}
    if(scene==="habitat")for(let x=12;x<60;x+=8){box("#ac9474",x,60,7,4);tree(x+3,60,10);}
  }
  ctx.save();
  if(mirrors){ctx.translate(W,0);ctx.scale(-1,1);}
  sky();
  ground(sand?"#c5a275":"#94a076",sand?["#af906a","#dcc299"]:["#7c916d","#aab484"]);
  switch(scene) {
    case "study": case "school": case "lab": case "train": case "kitchen": case "library": interior(scene); break;
    case "bridge": case "underground": case "spaceport": case "habitat": space(); break;
    case "city": case "shops": street(); break;
    case "forest": case "dish": {
      ground("#a5b5b4",["#c5d2c9","#879c9e"]);
      for(let x=-3;x<W;x+=9+rand(5))tree(x,52+rand(9),14+rand(16),false,true);
      house(133,62,56,15,"brick");
      if(scene==="dish"){
        line("#566571",36,64,47,34,3);line("#697b82",57,64,43,36,3);
        shape("#b9c8c2",[[15,18],[64,39],[53,43],[38,40],[24,33]]);
        line("#e2ddd0",15,18,63,38,2);line("#b5c3c0",36,27,41,15);line("#d0d4c9",41,15,54,34);
      }
      break;
    }
    case "factory": case "mine": {
      house(125,62,68,18,"brick"); path();
      if(scene==="mine"){
        for(const x of [15,41])line("#544e46",x,64,31,20,3);
        line("#494b46",31,19,53,39,2);box("#685547",21,26,21,3);
        for(let y=33;y<62;y+=7){line("#7c6651",23,y,39,y+5);line("#685749",39,y,23,y+5);}
        for(let i=0;i<2;i++){const x=47+i*13;box("#505052",x,58,11,6);box("#363c3d",x+2,64,2,2);box("#363c3d",x+8,64,2,2);}
      }else{box("#975e4c",27,17,8,43);for(let y=20;y<56;y+=8)box("#cfa887",27,y,8,2);house(5,63,60,17,"brick");}
      break;
    }
    case "fields": case "courtyard": case "loess": {
      if(scene==="loess"){
        hills(61,11,"#c49969");
        for(const x of [14,43,139,168]){
          shape("#c0a27a",[[x-5,57],[x-2,41],[x+4,36],[x+14,36],[x+22,42],[x+22,58]]);
          shape("#705a46",[[x,58],[x,45],[x+4,41],[x+10,41],[x+15,45],[x+15,58]]);windowAt(x+3,46,8,8,"#b3b5a1");}
      } else {
        house(5,59,51,18,scene==="fields"?"tile":"earth");house(145,61,53,17,"earth");
      }
      for(let i=0;i<6;i++)line(scene==="fields"?"#6a885c":"#a98962",-10+i*14,94,67+i*4,58,2);
      path();tree(178,66,25);break;
    }
    case "steppe": case "oasis": {
      for(const [x,y] of [[15,56],[141,49],[163,62]]) {
        shape("#dfcfaa",[[x,y-6],[x+9,y-14],[x+17,y-15],[x+28,y-6],[x+28,y+2],[x,y+2]]);
        box("#a97d5e",x,y-5,28,2);box("#84624f",x+11,y-5,6,7);
      }
      if(scene==="oasis") {water(46);quay();palm(32,57);palm(161,60);}
      else {for(let x=5;x<W;x+=11)box("#aaba86",x,62+rand(26),2,2);}
      break;
    }
    case "nile": case "coast": case "dock": case "canal": case "venice": {
      if(scene==="venice"){for(let i=0;i<5;i++)house(i*44,46,40,21+rand(9),"brick");}
      else if(scene==="canal" || scene==="dock") {house(2,48,49,16,setting.outfit==="jacket"?"brick":"tile");house(150,47,56,13,"tile");}
      else if(scene==="coast"){house(139,47,34,13,"stone");}
      water();boat(18,61);boat(137,54,scene==="dock");quay();
      if(scene==="nile"){palm(23,51);palm(172,50);}
      break;
    }
    case "castle": {
      castle();path();tree(117,61,18,false,true);break;
    }
    case "han-gate": case "gate": {
      hanGate();break;
    }
    case "camp": {
      camp();break;
    }
    case "river-fort": {
      riverFort();break;
    }
    case "market": case "piazza": case "cottage": {
      for(const x of [-12,45,125,176])house(x,59+rand(4),46,17+rand(8),scene==="piazza"?"brick":scene==="cottage"?"stone":"tile");
      path();tree(188,70,23);break;
    }
    case "court": {
      // Imperial Han/Chinese palace courtyard with upturned eaves, vermilion pillars & carved balustrade
      ground("#c3b599",["#b0a285","#d8ccb0","#9d8f74"],58);
      // Flanking vermilion palace halls with sweeping glazed roofs
      for(const [px,pw] of [[4,66],[138,66]]) {
        box("#d8cdb2",px+2,55,pw-4,5);box("#a89d84",px,59,pw,2);
        box("#523a35",px+4,35,pw-8,20);
        for(let x=px+6;x<=px+pw-8;x+=11){box("#9e3e30",x,35,3,20);box("#c25944",x,35,1,20);}
        box("#c99d52",px+2,33,pw-4,2);box("#4a332b",px+2,35,pw-4,1);
        for(const wx of [px+18,px+32,px+46]){box("#392a28",wx,39,7,9);box("#e6bc70",wx+1,40,5,7);box("#7d5239",wx+3,40,1,7);}
        hanRoof(px,34,pw,9);
      }
      // Distant central palace hall behind the courtyard
      box("#6a4e45",76,42,56,16);
      for(let x=80;x<=126;x+=11)box("#9c3f31",x,42,2,16);
      hanRoof(74,42,60,7);
      // White carved stone balustrade & ceremonial stone avenue
      box("#ded5be",0,58,76,3);box("#b8ae96",0,61,76,1);
      box("#ded5be",132,58,76,3);box("#b8ae96",132,61,76,1);
      for(let x=6;x<74;x+=12)box("#eee7d4",x,56,2,5);
      for(let x=136;x<204;x+=12)box("#eee7d4",x,56,2,5);
      path("#d3c6aa");
      // Courtyard palace lanterns
      for(const lx of [69,137]){box("#5c4333",lx,47,1,11);box("#c24331",lx-1,49,3,4);box("#f5cf7a",lx,50,1,2);}
      break;
    }
    case "tomb":{
      box("#575961",0,0,W,H);hills(57,19,"#414750");ground("#70736d",["#5f635e","#939287"],61);
      stonework(6,20,70,43);stonework(153,22,50,41);box("#343e45",19,32,38,31);box("#8f9891",17,30,42,4);
      for(const x of [11,64,164]){box("#8b7056",x,44,2,9);box("#f4c378",x-1,40,4,5);}break;
    }
    case "island": case "orchard": case "mountain": {
      if(scene==="island")water(39);
      ground("#879978",["#758969","#afbd83"],57);path();
      for(const [x,y,size] of [[10,60,34],[41,53,27],[153,53,29],[183,64,38]]) {
        tree(x,y,size,scene==="island",scene==="mountain");
        if(scene==="orchard")scatter(["#b75141","#de7861"],14,x-7,y-size*.85,14,9,2);
      }
      break;
    }
  }
  if(setting.ox){
    const x=134,y=68;
    shape("#665447",[[x,y],[x+5,y-5],[x+20,y-5],[x+24,y-2],[x+25,y+4],[x+17,y+7],[x+5,y+5]]);
    box("#927252",x+5,y-4,14,4);box("#735a49",x+21,y+1,7,5);
    for(const dx of [4,9,17,21])box("#544c42",x+dx,y+4,2,7);
    line("#d7c6a0",x+24,y+1,x+26,y-2);line("#725643",x+2,y-2,x-2,y+5);
  }
  if(["steppe","fields","orchard","island","mountain","loess","forest","dish"].includes(scene)){
    for(let i=0;i<30;i++){
      const x=(i%2?145:0)+rand(63),y=62+rand(32),h=2+rand(3);
      const color=night?"#778e8b":sand?"#a08b62":"#698765";
      line(color,x,y,x-1,y-h);box(color,x+1,y-1,2,1);box(night?"#d2d7c5":"#c3bf8a",x-2,y-h,2,1);
    }
  }
  ctx.restore();
  function palm(x,y){
    line("#80694d",x,y,x+3,y-22,2);
    for(const [dx,dy] of [[-13,2],[-10,-4],[-4,-7],[7,-6],[15,0],[11,4]])
      shape("#586f51",[[x+3,y-22],[x+3+dx*.5,y-26+dy],[x+3+dx,y-21+dy]]);
  }
}
