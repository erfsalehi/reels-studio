// Scene-specific ambience. Cue positions are fractions of the recorded phrase,
// kept separate from the per-word hits, so a retake can change the pace.
export function atmosphere(scene, time, dsp) {
  const { signal, add, air, pluck, thump, wav, random } = dsp;
  const { sin, PI, exp } = Math,
    tau = 2 * PI;
  const track = signal(time.total_s);
  const tone = (s, hz, len, v, fall = 0) =>
    add(track, s, len, (t, x) => v * exp(-fall * x) * sin(PI * x) ** 0.43 * sin(tau * hz * t));
  const noise = (s, len, gain, k = 0.08) => air(track, s, len, gain, k);
  const drum = (s, hz, v) => thump(track, s, hz, v);
  const bell = (s, hz, v = 0.054) => {
    for (const r of [1, 2.01, 2.73, 3.8]) tone(s, hz * r, 1.34, v / r, 7);
  };
  const birds = (s, v = 0.013) => {
    for (let k = 0; k < 4; k++)
      add(track, s + 0.099 * k, 0.088, (t, x) => v * sin(PI * x) * sin(tau * (2220 + k * 186 + 315 * x) * t));
  };
  const gust = (s, v = 0.15) => noise(s, 0.64, v, 0.06);
  const water = (s, len, v = 0.16) => {
    noise(s, len, v, 0.11);
    for (let i = 0; i < len * 8; i++) {
      const hz = 355 + random() * 260;
      add(track, s + i * 0.124, 0.118, (t, x) => v * 0.018 * exp(-4 * x) * sin(PI * x) * sin(tau * (hz + 166 * t) * t));
    }
  };
  const tick = (s, len, v = 0.096) => {
    for (let j = 0; j < len; j++) drum(s + j, 594 - 121 * (j % 2), v);
  };
  const wheel = (s, len, step = 0.19, v = 0.068) => {
    for (let j = 0; j * step < len; j++) {
      drum(s + j * step, 197 + random() * 25, v);
      drum(s + j * step + 0.044, 351, v * 0.56);
    }
  };
  const step = (s, len) => {
    for (let j = 0; j * 0.31 < len; j++) {
      drum(s + j * 0.31, 112, 0.087);
      noise(s + j * 0.31, 0.11, 0.08, 0.28);
    }
  };
  const whistle = (s, len, hz) => {
    for (let k of [1, 1.28, 1.55])
      add(track, s, len, (t, x) => (0.047 / k) * sin(PI * x) ** 0.6 * sin(tau * (hz + 15 * sin(x * PI)) * k * t));
  };
  const at = (i, x) => time.beats[i].start_s + (time.beats[i].frames / time.fps) * x;
  const T = time.total_s;
  for (let a = 0; a < T; a += 5.82) noise(a, 7.56, 0.072, 0.041);
  switch (scene) {
    case "fenjan": {
      // These small, separate Foley hits keep the water clock audible through the score.
      water(at(1,0),at(2,0)-at(1,0),.126);
      bell(at(2,.62),842,.036);
      water(at(3,.34),3.7,.095);
      for (const [i,u] of [[3,.91],[7,.385]]) {
        const a=at(i,u);
        drum(a,164,.19);
        bell(a,503,.049);
        water(a,.48,.133);
      }
      water(at(4,.634),.76,.107);
      tick(at(5,.01),4,.047);
      for (const [s,e] of [[at(0,.69),at(1,0)],[at(5,.79),at(6,.65)]])
        for(let a=s;a<e;a+=.39)add(track,a,.092,(t,x)=>.035*sin(PI*x)*sin(tau*(495+433*x)*t));
      water(at(6,.67),2,.15);
      water(at(7,.6),2,.159);
      birds(at(8,0),.015);
      step(at(8,0),1.2);
      bell(at(8,.846),943,.04);
      break;
    }
    case "chaparRelay":
    case "chapar": {
      const relay = scene === "chaparRelay";
      // Four beats in each gallop cycle, with an airborne pause before landing.
      function hooves(start, stop, gain) {
        for(let i=start;i<stop;i+=.56) {
          for(const [j,dt] of [.01,.107,.232,.322].entries()){
            const v=gain*Math.min(1,(stop-i)/.57);
            drum(i+dt,111+j*28+random()*11,v);
            drum(i+dt+.022,335+random()*35,v*.47);
            noise(i+dt,.123,v*.48,.46);
          }
        }
      }
      hooves(.08,at(1,.74),.135);
      gust(.13,.12);birds(at(1,.15),.012);
      water(at(1,.819),1.85,.108);step(at(2,.33),relay?1.12:1.7);
      noise(at(2,.7),.32,.19,.3);drum(at(2,.852),130,.2);
      for(let j=0;j<2;j++) {
        const s=at(3,relay?.55:.46)+j*1.52;
        add(track,s,.73,(t,x)=>.035*sin(PI*x)*sin(tau*(93+34*x)*t+1.6*sin(tau*26*t)));
        noise(s+.76,.43,.075,.11);
      }
      gust(at(4,.05));step(at(4,.23),1.44);
      if(relay){
        bell(at(4,.853),845,.039);
        hooves(at(4,.93),at(5,.25),.11);
        bell(at(5,.61),655,.034);
        hooves(at(6,0),at(7,.38),.117);
        gust(at(6,.39),.082);gust(at(6,.55),.082);
        birds(at(7,.33));noise(at(7,.72),.4,.15,.23);
        for(let i=0;i<5;i++)bell(at(8,.63+i*.06),440*2**(i/6),.028);
        drum(time.vo_end_s-.06,273,.115);
        break;
      }
      bell(at(4,.654),845);hooves(at(4,.76),at(5,.206),.134);
      for(let i=0;i<5;i++)bell(at(5,.321+i*.087),430*2**(i/6),.037);
      hooves(at(5,.66),at(7,.278),.132);
      gust(at(6,.38));gust(at(6,.63));birds(at(7,.32));
      noise(at(7,.842),.64,.26,.23);bell(at(8,.246),1060,.044);
      drum(at(8,.57),170,.12);bell(at(8,.813),1311,.036);
      drum(time.vo_end_s-.04,290,.16);
      break;
    }
    case "aftab": {
      function china(s) {
        bell(s, 1128, .075);
        bell(s + .072, 1510, .04);
        drum(s, 258, .14);
      }
      china(.35);
      noise(at(0,.35), .52, .12, .17);
      bell(at(0,.795), 554, .049);
      gust(at(1,.031), .14);
      birds(at(1,.3), .015);
      china(at(1,.54));
      step(at(2,.071), 1.98);
      bell(at(2,.58), 831);
      gust(at(2,.73));
      water(at(2,.94), .99, .103);
      china(at(3,.23));
      gust(at(3,.44), .104);
      drum(at(3,.86), 115, .19);
      step(at(4,.003), 1.06);
      step(at(4,.42), 1.18);
      wheel(at(5,.105), 1.06, .128, .093);
      tick(at(5,.41), 3);
      birds(at(6,.025));
      step(at(6,.124), 1.64);
      for(let j=0;j<3;j++)bell(at(6,.628)+j*.34,554*2**(j/3),.038);
      step(at(7,0), 1.03);
      drum(at(7,.138), 96, .18);
      noise(at(7,.431), .26, .12, .28);
      china(at(7,.715));
      china(time.vo_end_s+.018);
      break;
    }
    case "sunseat": {
      const glass=(s)=>{bell(s,1095,.085);bell(s+.09,1440,.056);drum(s,305,.14)};
      glass(.26);glass(at(0,.27));step(at(0,.7),1.25);
      gust(at(1,.03),.17);noise(at(1,.19),3.7,.1,.047);birds(at(1,.52),.007);
      bell(at(2,.35),740);bell(at(2,.43),1109);gust(at(2,.63));water(at(2,.89),.55,.085);
      glass(at(3,.09));noise(at(3,.42),2.6,.056,.09);drum(at(3,.9),108,.24);
      step(at(4,.01),1.37);step(at(4,.31),1.4);wheel(at(4,.62),1.86,.137,.084);
      tick(at(5,.11),4);birds(at(5,.6));step(at(5,.65),1.94);
      for(let j=0;j<3;j++){bell(at(6,.265)+j*.34,554*2**(j/3));drum(at(6,.65)+j*.4,112,.132)}
      step(at(6,.82),1.24);drum(at(7,.12),109,.18);noise(at(7,.58),.21,.17,.35);
      glass(time.vo_end_s-.08);break;
    }
    case "falls":
      for (let s = 0; s < T; s += 2.9) water(s, 4.2, s < 13 ? 0.096 : 0.062);
      tick(0.19, 4);
      bell(at(0, 0.29), 615);
      noise(at(0, 0.72), 1.2, 0.15, 0.46);
      birds(at(1, 0.21));
      gust(at(1, 0.66));
      bell(at(2, 0.2), 1440);
      step(at(2, 0.35), 2.4);
      water(at(3, 0.41), 4.8);
      noise(at(4, 0.25), 1.67, 0.105, 0.51);
      wheel(at(5, 0.45), 4, 0.24);
      wheel(at(6, 0.65), 2.2);
      wheel(at(7, 0.29), 2.4, 0.17);
      bell(at(7, 0.17), 758);
      drum(at(8, 0.32), 105, 0.26);
      break;
    case "tideoven":
      for (let s = 0.28; s < T; s += 4.4) {
        water(s, 5.5, 0.098);
        gust(s + 1.5, 0.1);
      }
      birds(1.2);
      whistle(at(0, 0.65), 1.6, 176);
      wheel(at(1, 0.25), 2.2);
      drum(at(2, 0.58), 88, 0.17);
      wheel(at(3, 0.53), 2, 0.15);
      bell(at(3, 0.83), 472);
      drum(at(4, 0.46), 112, 0.17);
      wheel(at(5, 0.49), 2.7, 0.29);
      wheel(at(6, 0.52), 2.1, 0.145);
      step(at(7, 0.1), 2.49);
      birds(at(7, 0.17));
      noise(at(7, 0.88), 0.51, 0.18, 0.3);
      tick(at(8, 0.12), 5);
      break;
    case "spiral":
      for (let i of [0, 2, 7, 8]) {
        const len = time.beats[i].frames / 30;
        wheel(at(i, 0), len - 0.34, i === 2 ? 0.106 : 0.194, 0.111);
        noise(at(i, 0.08), len * 0.74, 0.14, 0.059);
        for (let j = 0; j < len * 0.98; j++) noise(at(i, 0.01) + j * 0.91, 0.38, 0.119, 0.122);
      }
      whistle(0.22, 1.8, 341);
      bell(at(1, 0.25), 414);
      bell(at(1, 0.44), 538);
      gust(at(3, 0.3));
      water(at(3, 0.53), 1.8);
      noise(at(4, 0.28), 1, 0.16, 0.28);
      wheel(at(5, 0.29), 2.5, 0.18);
      for (let j = 0; j < 4; j++) bell(at(5, 0.49) + j * 0.43, 380 + 65 * j);
      whistle(at(7, 0.15), 1.6, 292);
      whistle(at(7, 0.76), 1.45, 316);
      break;
    case "yalda":
      noise(0, at(2, 0.05), 0.146, 0.045);
      step(at(1, 0.06), 3.7);
      birds(at(2, 0.23));
      wheel(at(2, 0.54), 2.1, 0.36);
      bell(at(2, 0.87), 1011);
      noise(at(3, 0.58), 4.8, 0.133, 0.05);
      water(at(4, 0.32), 4.2);
      noise(at(4, 0.54), 2, 0.128, 0.08);
      water(at(5, 0.34), 4.9, 0.13);
      for (let j = 0; j < 4; j++) bell(at(6, 0.32) + 0.37 * j, 523 + 131 * j);
      noise(at(7, 0.43), 0.83, 0.08, 0.31);
      drum(at(8, 0.82), 131, 0.24);
      break;
    case "cake":
      water(0.16, 4.3, 0.203);
      drum(at(0, 0.38), 74, 0.235);
      noise(at(0, 0.38), 0.62, 0.24, 0.46);
      birds(at(1, 0.32));
      wheel(at(2, 0.2), 2.7, 0.2);
      water(at(2, 0.68), 1.23, 0.26);
      bell(at(3, 0.45), 583);
      gust(at(3, 0.78), 0.39);
      gust(at(4, 0.38));
      drum(at(4, 0.65), 388, 0.138);
      wheel(at(5, 0), 4.1, 0.114, 0.079);
      noise(at(5, 0.6), 1.46, 0.096, 0.26);
      for (let j = 0; j < 32; j++) noise(at(6, 0.23) + 0.053 * j, 0.065, 0.096, 0.89);
      bell(at(7, 0.54), 792);
      break;
    case "bagel":
      for (let i of [0, 1, 2, 4, 5]) {
        tick(at(i, 0.04), 3);
        bell(at(i, 0.39), 704);
      }
      step(at(1, 0.2), 1.14);
      drum(at(3, 0.17), 191, 0.132);
      for (let k = 0; k < 8; k++) bell(at(4, 0.34) + k * 0.32, k % 2 ? 1841 : 1471, 0.038);
      wheel(at(5, 0.42), 2.16, 0.144);
      drum(at(5, 0.67), 335, 0.2);
      wheel(at(6, 0.06), 2.8, 0.117);
      birds(at(6, 0.76), 0.023);
      birds(at(7, 0.21), 0.024);
      bell(at(7, 0.31), 1471, 0.09);
      break;
    case "rain":
      bell(at(0, 0.42), 691);
      const scatter = (start, len, level) => {
        const total = Math.floor(len * 236);
        noise(start, len, level * 2.7, 0.34);
        for (let j = 0; j < total; j++) {
          const hz = 1700 + random() * 1354,
            a = (0.61 + 0.62 * random()) * level;
          add(
            track,
            start + ((j + 0.42 * random()) * len) / total,
            0.031 + random() * 0.008,
            (t, x) => a * exp(-7 * x) * (2.3 * random() + 0.21 * sin(tau * hz * t) + 0.1 * sin(tau * hz * 2.77 * t)),
          );
        }
      };
      scatter(at(1, 0.2), 1.45, 0.055);
      scatter(at(2, 0.36), 3.3, 0.042);
      scatter(at(3, 0.06), 2.8, 0.037);
      const thunder = (s) => {
        drum(s, 60, 0.29);
        noise(s, 1.92, 0.44, 0.032);
        drum(s + 0.43, 64, 0.16);
        for (let j = 0; j < 11; j++) tone(s + j * 0.036, 61 + 39 * random(), 1.42, 0.091, 3);
      };
      thunder(at(3, 0.46));
      wheel(at(5, 0.42), 3.4, 0.164);
      noise(at(6, 0.1), 6.2, 0.17, 0.28);
      thunder(at(6, 0.29));
      water(at(7, 0.34), 3.05, 0.14);
      break;
    case "bazaarLift": {
      birds(.24);
      bell(at(0,.237),811); bell(at(0,.465),491);
      gust(at(0,.616)); step(at(0,.683),1.82);
      wheel(at(1,.092),1.94,.152,.074);drum(at(1,.46),127,.27);
      for(const q of [.54,.646,.744])wheel(at(1,q),.61,.194,.085);
      noise(at(1,.824),.69,.13,.048);
      wheel(at(2,.305),1.6);wheel(at(2,.65),1.31,.119);
      for(let j=0;j<6;j++)drum(at(3,.106)+j*.17,134+18*j,.16);
      wheel(at(3,.231),1.58,.16);
      for(let j=0;j<12;j++) drum(at(3,.469)+j*.19,107+28*random(),.143);
      for(let j=0;j<2;j++)bell(at(3,.537)+.18*j,988,.046);
      birds(at(4,.13)); water(at(4,.31),5.4,.136);
      water(at(5,.37),1.72,.15);wheel(at(5,.65),1.83,.136,.096);
      water(at(6,.088),2.71,.19);wheel(at(6,.49),1.55);
      for(let i=0;i<3;i++)drum(at(6,.735)+.36*i,190-i*27,.137);
      noise(at(7,.162),.52,.166,.35);drum(at(7,.32),131,.24);
      bell(at(7,.795),1236,.057);
      add(track,at(7,.856),.9,(t,x)=>.065*sin(PI*x)*sin(tau*294*t+4*sin(48*t)+1.4*sin(89*t)));
      break;
    }
    case "elevator":
      birds(0.4);
      step(at(0, 0.59), 2.4);
      wheel(at(1, 0.15), 4, 0.18);
      drum(at(2, 0.71), 97, 0.25);
      for (let i = 0; i < 8; i++) drum(at(3, 0.24) + i * 0.285, 133 + random() * 43, 0.165);
      birds(at(4, 0.22));
      water(at(4, 0.31), 5);
      water(at(5, 0.27), 2.2);
      wheel(at(5, 0.39), 3.2, 0.175);
      water(at(6, 0.1), 2.82);
      bell(at(6, 0.8), 612);
      add(track, at(7, 0.77), 0.79, (t, x) => 0.09 * sin(PI * x) * sin(tau * 306 * t + 4 * sin(54 * t) + 2 * sin(t * 100)));
      break;
    case "echo":
      for (let i = 0; i < T; i += 2.4 + 0.84 * random()) birds(i + 0.15, 0.003);
      const melody = [293.66, 349.23, 392, 440, 523.25, 440, 392, 349.23, 293.66];
      const play = (s, notes, sp = 0.32, g = 0.15) =>
        notes.forEach((hz, j) => {
          pluck(track, s + sp * j, hz, g, 0.86);
          pluck(track, s + 0.251 + sp * j, hz, 0.28 * g, 1.09);
        });
      play(0.01, melody.slice(0, 4));
      play(at(0, 0.57), melody.slice(-3), 0.34, 0.235);
      for (const i of [0, 0.512, 1.4, 1.98]) {
        drum(at(1, 0.407) + i, 220, 0.146);
        noise(at(1, 0.407) + i, 0.078, 0.2, 0.77);
      }
      play(at(1, 0.72), melody.slice(-3));
      water(at(2, 0.54), 2.62);
      play(at(2, 0.79), melody.slice(-3));
      gust(at(3, 0.45));
      water(at(4, 0.29), 4.9, 0.122);
      wheel(at(4, 0.4), 4.67, 0.31);
      play(at(5, 0) + 4.15, melody.slice(-3), 0.77, 0.22);
      wheel(at(6, 0.57), 1.93, 0.285);
      play(at(7, 0.02), melody, 0.41, 0.175);
      play(at(7, 0.48), melody.slice(-3), 0.4, 0.193);
      break;
    default:
      throw Error("Missing ambience for " + scene);
  }
  for (let j = 0; j < track.length; j++) track[j] *= Math.min(1, j / 640, (track.length - j) / 20480);
  wav("ambient", track);
}
