// Match original OSM direction, including when a game road is reversed.
(()=>{
  const cells=new Map(),size=160;
  for(const road of window.GTT_PARKING_DATA?.roads||[]){
    for(let i=1;i<road.pts.length;i++){
      const a=road.pts[i-1],b=road.pts[i],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
      if(!len)continue;
      const seg={a,dx,dy,len,road};
      for(let x=Math.floor((Math.min(a[0],b[0])-12)/size);x<=Math.floor((Math.max(a[0],b[0])+12)/size);x++)
        for(let y=Math.floor((Math.min(a[1],b[1])-12)/size);y<=Math.floor((Math.max(a[1],b[1])+12)/size);y++){
          const key=x+","+y;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(seg);
        }
    }
  }
  function rule(x,y,dx,dy,side,name){
    let best=null,dist=12;
    const length=Math.hypot(dx,dy);if(!length)return null;
    for(const s of cells.get(Math.floor(x/size)+","+Math.floor(y/size))||[]){
      if(name&&s.road.name&&name!==s.road.name)continue;
      const dot=(dx*s.dx+dy*s.dy)/(length*s.len);
      if(Math.abs(dot)<.97)continue;
      const t=((x-s.a[0])*s.dx+(y-s.a[1])*s.dy)/(s.len*s.len);
      if(t<0||t>1)continue;
      const d=Math.hypot(x-s.a[0]-t*s.dx,y-s.a[1]-t*s.dy);
      if(d>=dist)continue;
      // World y increases south: +normal is geographic right.
      const key=side*(dot>0?1:-1)>0?"right":"left";
      best=s.road.sides[key]||null;dist=d;
    }
    return best;
  }
  // Sample the kerb inside each mapped polygon. Game roads have stylised
  // widths: tracing the original outline can paint across the centre line.
  function curbLines(area,roads,covered){
    const pts=area.pts,xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
    const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    function inside(x,y){
      let ok=false;
      for(let j=1;j<pts.length;j++){
        const [ax,ay]=pts[j-1],[bx,by]=pts[j];
        if((ay>y)!==(by>y)&&x<ax+(bx-ax)*(y-ay)/(by-ay))ok=!ok;
      }
      return ok;
    }
    const lines=[];
    for(const r of roads){
      if(r.lvl||r.cls==="pedestrian"||r.cls==="living_street"||r.w<18)continue;
      const half=r.w/2;
      if(r.maxX<x0-half||r.minX>x1+half||r.maxY<y0-half||r.minY>y1+half)continue;
      for(let i=1;i<r.pts.length;i++){
        const a=r.pts[i-1],b=r.pts[i],len=Math.hypot(b.x-a.x,b.y-a.y);
        if(len<10)continue;
        const tx=(b.x-a.x)/len,ty=(b.y-a.y)/len;
        for(const side of [-1,1]){
          const offset=side*Math.max(half-8,half*.57);
          let from=null;
          for(let s=0;s<=len+2;s+=2){
            const x=a.x+tx*s,y=a.y+ty*s;
            const free=s<=len&&inside(x-ty*side*(half-1),y+tx*side*(half-1))&&
              !(i===1&&r.w>=22&&s<22)&&!covered(x,y,r,5)&&
              !window.GttMobility?.stops.get(r)?.some(p=>p.side===side&&Math.abs(r._cum[i-1]+s-p.s)<38);
            if(free){from??=s;continue;}
            if(from!==null&&s-2-from>=10){
              const edge=(t,d)=>({x:a.x+tx*t-ty*d,y:a.y+ty*t+tx*d});
              lines.push([edge(from,side*(half-1)),edge(from,offset),edge(s-2,offset),edge(s-2,side*(half-1))]);
            }
            from=null;
          }
        }
      }
    }
    return lines;
  }
  window.GttParking={rule,curbLines};
})();
