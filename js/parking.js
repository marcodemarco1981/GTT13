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
  window.GttParking={rule};
})();
