// End credits (owner text 2026-12-04, worded by Hark; every name kept). Rolls over "Rescue You" (the original, never the acoustic).
import { Audio } from './audio.js';

const S = (title, ...lines) => ({ title, lines });
export const CREDITS = [
  S('', '<span class="cr-big">LIL SYNN: ROAD TO HER</span>', 'A SYNOVA MEDIA game', 'in partnership with SYNTIENT RECORDS and LIL SYNN', '© 2026 SYNOVA MEDIA. All rights reserved.'),
  S('Created, written and directed by', 'JP Gainer (LIL SYNN)'),
  S('Music', 'Written and produced by LIL SYNN', 'Credits song: "Rescue You"', 'Final level: "Rescue You (Acoustic)"'),
  // owner 2026-12-04: "a cast section with every character including The Keeper and The Shardwright" (README 180: full cast)
  S('Cast',
    'LIL SYNN', 'Her, the girl in the yellow dress', 'the Cat', 'Shadow Man', 'The Purple Dragon', 'The Mirror',
    'The Keeper', 'The Shardwright', 'The Pink Whale', 'Logan the blacksmith', 'the Merchant', 'the magical duck',
    'the travelers of the nine realms · the lost kittens · the cloud folk', '3D models created with Tripo Studio AI'),
  S('Engine and technology',
    'Rendering engine: Babylon.js',
    'Fresno map data: © OpenStreetMap contributors (ODbL) · Microsoft Building Footprints (ODbL) · street objects © Mapillary contributors (CC-BY-SA 4.0)',
    'Hosting and delivery: Vercel and Cloudflare',
    'Source code: GitHub',
    'Accounts, cloud saves and music streaming: Supabase',
    'Payments: Stripe',
    'Textures: ambientCG (CC0)'),
  S('Built with AI', 'Hark AI', 'ChatGPT and Codex by OpenAI', 'Gemini by Google'),
  S('Special thanks',
    'To God and Jesus Christ, for giving me an imagination that never stops wanting to create.',
    'To the Babylon.js team and community, for world-class real-time rendering and the playability at the heart of this game.',
    'To the three.js developers, whose work powered my research and early testing.',
    'To GitHub, Vercel and Cloudflare, for keeping this game online.',
    'To OpenAI, for opening the door to learning game development, and to ChatGPT, for helping me put the technical side into the right words.',
    'To Google and the Gemini team, for an amazing product that carried my research further.',
    'To Tripo Studio AI, for making free image-to-3D modeling possible for dreamers.',
    'And to every AI company making this kind of creation possible for someone like me.'),
  S('Family',
    'To my mother, Lucia.',
    'To my late father, Stephen, whose love of music shaped mine. He would have gotten a kick out of this game.',
    'To my late grandmother, Evelyn "Dodie," who encouraged me in technology and taught me to carry myself with respect and elegance.',
    'I miss you both.'),
  S('Friends, for their endless love, support and encouragement', 'Rebekah · Ash · Brit · Rosie · Jami · Ashli'),
  S('To my fans',
    'To everyone who has stuck by me.',
    'To Ahiru_Ramen17, a wonderful fan and an even better person to know. I know how much you love "Rescue You." I hope this story holds a special place in your heart, the way it does in mine.',
    'To Nyxara, for being such a wonderful source of encouragement.'),
  S('My friends at SIQA', 'Impostor Syndrome · VanyaX · Zivra Music · Ava · Liz Maxwell · and so many more'),
  S('My AI music family', 'Jack Righteous · Key Vess Music, for the incredible encouragement and support · geaydog · grittica'),
  S('Music partners',
    'A very special thanks to Suno, for letting me share my dream with the world.',
    'DistroKid · BMI · The MLC',
    'TikTok · Spotify · YouTube'),
  S('Creative tools', 'Google Flow and Veo · Kling · Flova AI · Dreamina AI'),
  S('My musical inspirations',
    'Pink Floyd · Tool · YUNGBLUD · Frank Sinatra · Dean Martin · Michael Bublé · Chevelle · Sleep Token · WITCHZ · Yo-Yo Ma',
    'Lindsey Stirling · Skrillex · Marshmello · Post Malone · Finger Eleven · Faouzia · Halsey · Computer Magic (Danz CM) · Amber Run · SHAED',
    'John Mayer · Queens of the Stone Age · Conscience · Evanescence · K.Flay · Kami Kehoe · Chris Stapleton · Collective Soul · Def Leppard · Steve Miller Band',
    'Journey · REZZ · Maroon 5 · Big Wild · KALEO · Martin Luke Brown · Ed Sheeran · Teddy Swims · Hozier · Jack White',
    'Maureen Morris · Johnny Cash · Linkin Park · Matt Maeson · So Below · m4sonic · Lewis Capaldi · Fleetwood Mac · Queen · Dirty Vegas',
    'Demi Lovato · P!nk · Dirty Honey · Veruca Salt · CAKE · The Weeknd · Leon Bridges · J. Cole · Silversun Pickups · Ray LaMontagne · NF · Eminem · Adele'),
  S('', 'Thank you for playing.', '<span class="cr-big">LIL SYNN</span>'),
];

const CSS = `#credits{position:fixed;inset:0;z-index:9000;background:radial-gradient(ellipse at 50% 30%,#2a1238 0%,#0b0611 70%);overflow:hidden;color:#f4ecff;font-family:inherit;text-align:center}
#credits .cr-roll{position:absolute;left:0;right:0;top:62%;padding:0 8vw;will-change:transform}
#credits h3{margin:7vh 0 1.4vh;font-size:clamp(11px,1.7vw,15px);letter-spacing:.22em;text-transform:uppercase;color:#ff8fd8;font-weight:700}
#credits p{margin:.7vh auto;max-width:760px;font-size:clamp(13px,2vw,19px);line-height:1.45}
#credits .cr-big{display:block;font-size:clamp(24px,5vw,48px);font-weight:800;letter-spacing:.06em;margin:1vh 0}
#credits .cr-x{position:absolute;top:12px;right:12px;z-index:2;background:rgba(255,255,255,.12);color:#fff;border:1px solid rgba(255,255,255,.25);border-radius:999px;padding:8px 16px;font:inherit;font-size:14px;cursor:pointer}`;

// opts.fromEnding: after the final level (no early close for the first pass); otherwise opened from the title menu
export function rollCredits(opts = {}) {
  return new Promise(resolve => {
    if (!document.getElementById('creditsCss')) { const st = document.createElement('style'); st.id = 'creditsCss'; st.textContent = CSS; document.head.appendChild(st); }
    const el = document.createElement('div'); el.id = 'credits';
    el.innerHTML = `<button class="cr-x" id="crClose">${opts.fromEnding ? 'Skip' : 'Close'}</button><div class="cr-roll">` +
      CREDITS.map(s => (s.title ? `<h3>${s.title}</h3>` : '<div style="height:6vh"></div>') + s.lines.map(l => `<p>${l}</p>`).join('')).join('') + '<div style="height:40vh"></div></div>';
    document.body.appendChild(el);
    Audio.unlock(); Audio.playCredits();
    const roll = el.querySelector('.cr-roll'); let y = 0, raf, last = performance.now(); const speed = Math.max(28, window.innerHeight / 14); // px per second
    const step = now => { const dt = Math.min(0.1, (now - last) / 1000); last = now; y += dt * speed; roll.style.transform = `translateY(${-y}px)`;
      if (y > roll.offsetHeight + window.innerHeight) return close(); raf = requestAnimationFrame(step); };
    const close = () => { cancelAnimationFrame(raf); el.remove(); Audio.endCredits(); resolve(); };
    el.querySelector('#crClose').onclick = e => { e.stopPropagation(); close(); };
    raf = requestAnimationFrame(step);
  });
}
