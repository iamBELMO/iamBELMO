import React from 'react';
export default function Car({guard}:{guard:boolean}){return <svg viewBox="0 0 490 290" aria-label="سيارة بمحركين" className="car">
<defs>
<linearGradient id="tire" x2="0" y2="1"><stop stopColor="#596373"/><stop offset=".25" stopColor="#222c38"/><stop offset=".75" stopColor="#10151d"/><stop offset="1" stopColor="#394251"/></linearGradient>
<linearGradient id="plate"><stop stopColor="#98ffff"/><stop offset=".35" stopColor="#308d9c"/><stop offset="1" stopColor="#144150"/></linearGradient>
<linearGradient id="steel" x2=".95" y2=".1"><stop stopColor="#71808d"/><stop offset=".35" stopColor="white"/><stop offset=".64" stopColor="#82939d"/><stop offset="1" stopColor="#e2fbff"/></linearGradient>
<pattern id="knurl" width="4" height="4" patternUnits="userSpaceOnUse"><circle r=".95" cx="2" cy="2" fill="#687284"/></pattern>
<g id="wheel"><rect x="-28" y="-49" width="60" height="98" rx="16" fill="url(#tire)"/>{Array.from({length:12},(_,i)=><path key={i} d={'M-28 '+(-43+i*7.8)+'l26 3'} stroke="#090e17" strokeWidth="4"/>)}<ellipse cx="21" rx="32" ry="49" fill="#10151b" stroke="#556074" strokeWidth="2"/><ellipse cx="21" rx="23" ry="36" fill="#f5b634"/><ellipse cx="23" rx="18" ry="30" fill="#875818" stroke="#ffd75f" strokeWidth="4"/>{[0,60,120].map(i=><path key={i} d="M4 0H42" transform={'translate(23) scale(1 1.55) rotate('+i+') translate(-23)'} stroke="#ffcd42" strokeWidth="5"/>)}<ellipse cx="23" rx="6" ry="9" fill="url(#steel)"/></g>
</defs>
<ellipse cx="253" cy="216" rx="170" ry="36" opacity=".37"/>
<g transform="translate(229 151) rotate(-16)"><use href="#wheel" x="-60" y="-58"/>
<g transform="matrix(1 .23 -.56 .57 0 -36)">
<rect x="-139" y="-88" width="282" height="180" rx="44" fill="#163644" stroke="#55a7bf" strokeWidth="3"/><rect x="-139" y="-100" width="282" height="180" rx="44" fill="url(#plate)" stroke="#b1faff" strokeWidth="2"/>
{[-72,52].map(y=><g key={y}><rect x="-93" y={y} width="98" height="26" rx="4" fill="#ffbe38"/><rect x="-33" y={y} width="30" height="26" fill="url(#steel)"/></g>)}
<rect x="-100" y="-45" width="119" height="84" rx="7" fill="#101920" stroke="#708491" strokeWidth="3"/><rect x="-66" y="-30" width="49" height="54" fill="url(#steel)"/><rect x="-108" y="-16" width="25" height="26" fill="url(#steel)"/>
{[-38,31].map(y=>Array.from({length:14},(_,i)=><circle key={y+'-'+i} cx={-91+7.5*i} cy={y} r="2.6" fill="#ffc75a"/>))}
<rect x="35" y="-37" width="42" height="63" fill="#2451b9"/><rect x="46" y="-21" width="21" height="33" fill="#0c1520"/>
{['#ff6753','#ffc44c','#71ffda'].map((c,i)=><path key={c} d={'M-40 '+(31-i*4)+'q60 '+(98-i*15)+' 100 -10T120 -19'} stroke={c} strokeWidth="4" fill="none"/>)}
</g><use href="#wheel" x="-95" y="8"/>
{guard&&<g transform="translate(115 -60) skewY(-20)"><rect x="-48" y="-32" width="108" height="65" rx="5" fill="#1d57ad" stroke="#6ca8ec" strokeWidth="2"/>{[-21,31].map(x=><g key={x}><rect x={x-4} y="-24" width="24" height="48" fill="url(#steel)"/><ellipse cx={x+18} rx="20" ry="24" fill="#16202a" stroke="url(#steel)" strokeWidth="5"/><ellipse cx={x+18} rx="16" ry="20" fill="url(#knurl)"/></g>)}</g>}
</g></svg>}
