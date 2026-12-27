// Fisica dell'auto, ricavata dall'auto della versione Unreal: motore con curva di coppia e cinque marce, trazione posteriore (le altre auto hanno la loro: js/assetti.js),
// gomme con aderenza limitata, peso che si sposta sulle quattro sospensioni. I valori comuni alle due versioni sono in AUTO:
// se si cambiano qui vanno cambiati anche in GTT-Prova-Unreal (strumenti/livello.py), e viceversa.
// Dentro si ragiona in metri, newton e radianti; il gioco usa unità da 1/3 di metro. x avanti, y a destra.
(()=>{
  const AUTO={
    massa:1500,passo:2.64,carreggiata:1.8,baricentro:.55,raggio:.35,
    coppia:[[0,.5],[1000,.5],[1500,.73],[2000,.83],[2500,.92],[3000,.97],[3500,1],[4000,1],[4500,.98],[5000,.97],[5500,.93],[6000,.9],[6500,.55],[7000,.12],[7600,0]],
    coppiaMax:600,giriMin:900,giriMax:7000,cambioSu:6000,cambioGiu:2600,tempoCambio:.2,rendimento:.9,
    marce:[4.25,2.52,1.66,1.22,1],retro:4.04,finale:4.15,frenoMotore:.2,
    sterzoMax:35*Math.PI/180,sterzoVel:[[0,1],[5,.88],[12,.58],[20,.4],[35,.28],[60,.2]], // m/s, quota di sterzo
    gommaAnt:2.15,gommaPost:2.4,rigidezza:7.5,forma:1.45, // aderenza (quanti g regge) e forma della curva
    freno:31000,ripartizione:.62,frenoMano:15000,
    aria:.55,rotolamento:180,molla:25000,smorz:.42,barra:150000,corsa:.1
  };
  const G9=9.81,U=3,PASSO=1/240,clamp=(v,a,b)=>v<a?a:v>b?b:v;
  const curva=(t,x)=>{if(x<=t[0][0])return t[0][1];for(let i=1;i<t.length;i++)if(x<=t[i][0]){const a=t[i-1],b=t[i];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);}return t[t.length-1][1];};
  const nuovo=()=>({r:0,gas:0,freno:0,mano:0,volante:0,marcia:1,cambio:0,giri:900,ruota:0,z:0,vz:0,be:0,vbe:0,ro:0,vro:0,ax:0,ay:0,suolo:[0,0,0,0],slitta:0});
  const verso=(v,t,su,giu,dt)=>{const k=Math.abs(t)>Math.abs(v)&&t*v>=0?su:giu;return v+clamp(t-v,-k*dt,k*dt);};

  // o: gas, freno, retro, mano, sinistra/destra già sommate in volante; mezzo {massa,motore,freno,sterzo,tenuta,passo,massima}; aderenza, pendenza (m/s²)
  function passo(s,vx,vy,o,dt){
    const A=AUTO,m=o.mezzo,M=A.massa*m.massa,L=A.passo*m.passo,P=m.assetto,a=L*(P?1-P.peso:.5),b=L-a,Iz=M*(L*L+3.2)/10.5;
    s.gas=verso(s.gas,o.gas,6,10,dt);s.freno=verso(s.freno,o.freno,6,10,dt);s.mano=verso(s.mano,o.mano,12,12,dt);
    s.volante=verso(s.volante,o.volante,o.volante*s.volante<0?8:3.6,7,dt);
    const av=Math.abs(vx),q=Math.sign(s.volante)*Math.pow(Math.abs(s.volante),1.6);
    // Controsterzo automatico leggero: in derapata le ruote seguono un po' la direzione di marcia.
    const deriva=vx>6?Math.atan2(vy,vx):0;
    const d=clamp(q*A.sterzoMax*m.sterzo*curva(A.sterzoVel,av)*o.volanteMeteo+clamp(deriva,-.5,.5)*(o.aiuto?.75:.25),-.72,.72);
    // carichi sulle ruote: 0 ant sx, 1 ant dx, 2 post sx, 3 post dx
    const h=A.baricentro*m.alto,t=A.carreggiata,W=M*G9,k=A.molla*m.massa,c=2*A.smorz*Math.sqrt(k*M/4),N=[0,0,0,0];
    for(let i=0;i<4;i++){
      const px=i<2?a:-b,py=i%2?t/2:-t/2,comp=s.suolo[i]-(s.z+px*s.be-py*s.ro),vel=-(s.vz+px*s.vbe-py*s.vro);
      N[i]=Math.max(0,W/2*(i<2?b:a)/L+k*comp+c*vel); // da ferma: chi ha il motore davanti pesa davanti
    }
    const Nf=N[0]+N[1],Nr=N[2]+N[3],muF=A.gommaAnt*m.tenuta*o.aderenza,muR=A.gommaPost*m.tenuta*o.aderenza*(1-.4*s.mano);
    // motore e cambio
    const fin=A.finale*46/m.massima,rap=o.retro?A.retro:A.marce[s.marcia-1];
    const giri=clamp(av/A.raggio*rap*fin*9.549,A.giriMin,A.giriMax+500);
    if(s.cambio>0)s.cambio-=dt;
    else if(!o.retro){
      if(giri>(P?.motore==="d"?4600:A.cambioSu)&&s.marcia<5&&s.gas>.1){s.marcia++;s.cambio=P?.motore==="e"?0:A.tempoCambio;}
      else if(giri<(P?.motore==="d"?1900:A.cambioGiu)&&s.marcia>1){s.marcia--;s.cambio=A.tempoCambio*.5;}
    }
    s.giri+=(Math.max(giri,s.gas>.1&&av<6?A.giriMin+2600*s.gas:0)-s.giri)*Math.min(1,dt*14);
    const tiro=s.cambio>0?0:s.gas*(P?P.coppia:A.coppiaMax)*m.motore*curva(P?window.GttAssetti.curve[P.motore]:A.coppia,giri)*rap*(P?fin:A.finale)*A.rendimento/A.raggio;
    const Fx=(o.retro?-1:1)*tiro,avanti=P?P.davanti:0; // quota di coppia alle ruote davanti: 0 posteriore, 1 anteriore, in mezzo integrale
    const fermo=Math.sign(vx)*Math.min(1,av/.5);
    const fm=fermo*(1-s.gas)*A.frenoMotore*A.coppiaMax*rap*(o.retro?.5:1)*1.4*m.massa;
    const fr=s.freno*A.freno*m.freno*m.massa*o.frenata;
    let FxF=(Fx-fm)*avanti-fermo*fr*A.ripartizione,FxR=(Fx-fm)*(1-avanti)-fermo*(fr*(1-A.ripartizione)+s.mano*A.frenoMano*m.massa);
    // gomme: la spinta e la tenuta laterale si dividono la stessa aderenza
    const u=Math.max(av,2.2),seg=vx<0?-1:1;
    const aF=Math.atan2(vy+a*s.r,u)-d*seg,aR=Math.atan2(vy-b*s.r,u);
    const mF=muF*Nf,mR=muR*Nr;const chiestoF=Math.abs(FxF);FxF=clamp(FxF,-mF*.96,mF*.96);
    const chiesto=Math.abs(FxR);FxR=clamp(FxR,-mR*.94,mR*.94);s.ruota=Math.max(mR>0?clamp(chiesto/mR-1,0,2):0,avanti&&mF>0?clamp(chiestoF/mF-1,0,2):0);
    const lat=(al,mu,n,x)=>-mu*n*Math.sin(A.forma*Math.atan(A.rigidezza*al))*Math.sqrt(Math.max(.06,1-(x/(mu*n+1))**2));
    const FyF=lat(aF,muF,Nf,FxF),FyR=lat(aR,muR,Nr,FxR);
    s.slitta=Math.max(Math.abs(aR)-.13,0)+Math.max(Math.abs(aF)-.2,0)*.5;
    const cd=Math.cos(d),sd=Math.sin(d),res=A.aria*vx*av+A.rotolamento*fermo*m.massa+(o.fango?M*1.15*fermo+M*.045*vx:0);
    const X=FxF*cd-FyF*sd*seg+FxR-res,Y=FyF*cd+FxF*sd+FyR;
    const ax=X/M,ay=Y/M;
    s.r+=(a*(FyF*cd+FxF*sd)-b*FyR)/Iz*dt;
    // Da quasi fermi le gomme rotolano senza scivolare: niente vibrazioni nei parcheggi.
    const lento=clamp(1-av/4,0,1);
    if(lento>0){s.r+=(vx*Math.tan(d)/L-s.r)*Math.min(1,lento*20*dt);vy*=1-Math.min(1,lento*16*dt);}
    if(o.aiuto&&!s.mano&&Math.abs(deriva)>.55)s.r+=clamp(deriva,-1.2,1.2)*3.2*dt; // recupero dal testacoda
    s.r*=1-Math.min(1,(.35+(o.aiuto?.5:0)+s.mano*2.4)*dt);
    const nx=vx+(ax+vy*s.r+o.gx)*dt,ny=vy+(ay-vx*s.r+o.gy*(1-lento))*dt;
    vx=(s.freno>.2||(!s.gas&&av<.25))&&nx*vx<=0&&!s.gas?0:nx;vy=ny;
    // cassa sulle molle
    s.ax+=(ax-s.ax)*Math.min(1,dt*30);s.ay+=(ay-s.ay)*Math.min(1,dt*30);
    let Fz=-W,Mb=M*ax*h,Mr=-M*ay*h;
    for(let i=0;i<4;i++){const px=i<2?a:-b,py=i%2?t/2:-t/2;Fz+=N[i];Mb+=N[i]*px;Mr-=N[i]*py;}
    const Ib=M*L*L/9,Ir=M*.36;
    s.vz+=Fz/M*dt;s.z=clamp(s.z+s.vz*dt,-A.corsa,A.corsa*1.4);
    s.vbe+=Mb/Ib*dt;s.be=clamp(s.be+s.vbe*dt,-.13,.13);
    s.vro+=(Mr-A.barra*m.massa*s.ro-5200*m.massa*s.vro)/Ir*dt;s.ro=clamp(s.ro+s.vro*dt,-.15,.15);
    s.d=d;return [vx,vy];
  }
  // Avanza il mezzo p di dt secondi. vf e vs sono in unità di gioco; restituisce le nuove, e aggiorna p.angle.
  function guida(p,vf,vs,o,dt){
    const s=p.fis||(p.fis=nuovo());
    // Un gradino (marciapiede) sotto una ruota arriva alla molla in pochi centesimi.
    if(o.suolo)for(let i=0;i<4;i++)s.suolo[i]+=clamp(o.suolo[i]-s.suolo[i],-1.6*dt,1.6*dt);
    let x=vf/U,y=vs/U,left=Math.min(dt,.1),svolta=0;
    while(left>1e-6){const k=Math.min(PASSO,left);[x,y]=passo(s,x,y,o,k);svolta+=s.r*k;left-=k;}
    p.angle+=svolta;p.steer=s.volante;
    if(!Number.isFinite(x+y+s.r+s.z+s.be+s.ro)){p.fis=nuovo();x=y=0;}
    return [x*U,y*U];
  }
  // Urto fuori dal centro: la botta fa anche girare l'auto. braccio = distanza dal baricentro (unità), dv = velocità persa.
  function colpo(p,braccio,dv){if(p.fis)p.fis.r=clamp(p.fis.r+clamp(braccio/U,-2.2,2.2)*(dv/U)*.32,-3,3);}
  const ferma=p=>{if(p.fis)p.fis=nuovo();};
  window.GttFisica={AUTO,guida,colpo,ferma,nuovo,U};
})();
