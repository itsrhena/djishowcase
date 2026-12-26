// Composite the supplied white-background clip onto a dark studio backdrop.
// Usage: node tools/video/prepare-dark-landing.js path/to/ffmpeg [--preview]
const path = require('node:path');
const os = require('node:os');
const { spawn, spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const ffmpeg = process.argv[2] || process.env.FFMPEG_PATH || 'ffmpeg';
const preview = process.argv.includes('--preview');
const source = path.join(root, 'assets/video/dji-studio-source.webm');
const width = preview ? 960 : 1280, height = width * 9 / 16, count = width * height;
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
// Silhouettes traced in the 960 × 540 source view. The cut occurs at frame 41.
// Interpolated distance fields keep the outline continuous between keyframes.
const outlines = {
  0: '0,310 135,240 140,161 133,149 134,97 140,83 156,78 210,77 227,90 230,128 248,152 273,180 321,136 389,87 435,73 475,76 506,94 514,118 495,149 563,186 590,191 661,173 681,187 695,216 695,260 682,288 641,325 675,321 710,338 720,370 718,402 702,431 683,451 880,540 0,540',
  30: '0,306 188,225 190,153 184,143 186,97 193,80 212,73 256,78 278,92 280,131 300,157 314,170 354,132 416,94 470,82 510,87 534,104 537,128 519,151 585,190 608,200 671,186 691,199 702,225 700,267 685,295 649,327 683,330 715,348 725,378 722,409 705,437 689,455 875,540 0,540',
  35: '0,259 33,260 56,266 125,246 390,184 396,160 389,149 391,124 405,107 432,102 461,112 469,130 462,151 450,163 503,141 550,130 585,132 612,149 617,172 611,190 583,207 623,237 674,234 694,243 706,270 706,294 719,327 704,345 675,360 701,368 721,387 724,415 712,448 686,469 746,540 0,540',
  37: '0,122 72,153 134,212 250,199 252,161 244,151 246,118 258,91 290,77 322,88 334,112 326,143 340,169 397,127 465,98 513,97 552,116 562,139 555,158 537,174 589,209 677,201 697,216 704,242 704,277 722,310 698,327 665,341 695,352 721,370 726,401 712,438 681,456 815,540 0,540',
  39: '202,148 211,110 231,92 253,98 267,115 262,135 309,208 389,210 480,221 560,210 630,208 667,220 681,250 696,223 696,206 719,198 745,207 748,230 763,247 755,276 729,344 704,339 717,279 668,300 698,318 702,358 681,385 649,411 642,444 619,467 572,470 520,452 522,540 466,540 463,459 439,470 411,469 384,430 242,415 205,418 190,398 183,364 0,383 0,347 178,315 180,284 186,251 242,211 222,164',
  40: '353,103 383,99 402,113 399,139 386,150 389,193 472,199 550,216 638,232 663,249 668,274 766,256 770,244 793,242 810,251 812,275 822,289 815,322 802,377 787,378 775,370 775,312 666,329 681,345 677,380 649,400 639,422 614,455 582,459 562,442 532,456 485,442 465,422 424,540 336,540 341,509 358,496 408,396 350,379 286,370 254,355 238,324 70,316 44,302 20,300 7,286 12,259 30,245 53,246 70,258 231,270 244,243 272,217 320,200 351,196 352,149 342,138 342,117',
  41: '454,119 481,116 505,128 506,148 493,173 477,205 535,215 591,226 626,240 642,258 643,282 627,300 775,302 779,283 804,276 825,282 833,302 844,316 841,343 818,405 803,405 812,351 650,340 655,358 644,387 626,400 609,421 583,443 549,447 527,432 508,420 470,405 446,380 308,506 284,540 246,540 255,484 255,445 272,437 398,333 343,305 317,343 303,337 302,305 284,286 137,276 100,263 93,244 96,215 108,204 134,201 146,212 148,230 281,245 308,220 359,200 390,194 451,204 465,160 453,147',
  42: '525,134 551,127 570,137 572,154 557,180 540,198 506,225 562,235 602,249 620,270 619,299 775,317 783,301 806,296 826,305 826,321 841,333 840,350 819,422 804,424 810,358 629,337 630,360 623,382 602,399 581,420 555,438 525,437 488,412 476,421 435,415 410,390 244,465 238,540 205,540 204,465 207,439 385,341 356,325 335,290 321,273 158,239 153,218 153,191 171,183 195,188 200,213 317,234 365,211 470,194 506,222 540,185 525,166',
  43: '564,148 588,143 611,153 611,174 599,193 520,231 572,250 602,269 602,294 772,320 771,312 793,306 812,316 817,335 830,352 812,432 797,433 804,365 614,333 611,365 594,388 565,393 551,414 526,426 495,423 471,403 445,405 420,389 413,345 214,426 213,506 193,507 187,425 195,404 210,393 406,309 401,274 383,266 220,220 201,209 198,190 211,177 231,177 243,190 244,203 344,229 385,209 447,197 519,211 564,181',
  45: '249,170 271,165 289,175 290,193 375,219 403,203 465,199 510,201 549,215 608,184 611,165 635,156 651,166 652,187 640,204 560,247 565,265 579,280 579,300 751,331 749,320 775,315 794,324 798,343 808,358 798,441 782,442 786,380 584,337 582,370 559,384 538,385 520,407 494,415 467,407 447,387 420,389 404,375 398,337 204,402 200,469 182,470 175,384 179,374 192,359 198,342 221,340 234,354 395,304 394,270 390,252 287,207 253,201 246,187',
  50: '285,165 312,163 327,176 326,191 391,216 417,203 465,200 516,201 548,216 632,190 635,165 660,160 677,169 677,190 665,202 566,244 565,265 579,279 576,304 739,334 733,322 760,318 775,325 778,347 791,361 787,444 774,445 769,390 572,336 568,375 546,379 523,376 515,398 490,407 466,400 443,377 420,379 401,375 394,336 197,390 194,445 181,445 173,360 185,352 192,329 218,327 232,340 393,303 395,270 394,249 312,202 289,196 282,182',
  60: '285,165 312,163 327,176 326,191 391,216 417,203 465,200 516,201 548,216 632,190 635,165 660,160 677,169 677,190 665,202 566,244 565,265 579,279 576,304 739,334 733,322 760,318 775,325 778,347 791,361 787,444 774,445 769,390 572,336 568,375 546,379 523,376 515,398 490,407 466,400 443,377 420,379 401,375 394,336 197,390 194,445 181,445 173,360 185,352 192,329 218,327 232,340 393,303 395,270 394,249 312,202 289,196 282,182'
};
function distanceField(outline) {
  const points = outline.split(' ').map(pair => pair.split(',').map(Number));
  const mask = new Uint8Array(count), scale = width / 960;
  for (let y = 0; y < height; y++) {
    const crossings = [], py = (y + .5) / scale;
    for (let j = 0, k = points.length - 1; j < points.length; k = j++) {
      const [x1,y1] = points[k], [x2,y2] = points[j];
      if ((y1 > py) !== (y2 > py)) crossings.push((x1 + (py-y1)*(x2-x1)/(y2-y1))*scale);
    }
    crossings.sort((a,b) => a-b);
    for (let j=0; j+1<crossings.length; j+=2) {
      const start=Math.max(0,Math.ceil(crossings[j])), end=Math.min(width,Math.ceil(crossings[j+1]));
      mask.fill(1, y*width+start, y*width+end);
    }
  }
  function distances(target) {
    const d = new Float32Array(count);
    for (let i=0;i<count;i++) d[i] = mask[i] === target ? 0 : 1e5;
    const diag = Math.SQRT2;
    for (let y=0;y<height;y++) for (let x=0;x<width;x++) {
      const i=y*width+x; let v=d[i];
      if(x) v=Math.min(v,d[i-1]+1);
      if(y) { v=Math.min(v,d[i-width]+1); if(x)v=Math.min(v,d[i-width-1]+diag); if(x+1<width)v=Math.min(v,d[i-width+1]+diag); }
      d[i]=v;
    }
    for (let y=height-1;y>=0;y--) for (let x=width-1;x>=0;x--) {
      const i=y*width+x; let v=d[i];
      if(x+1<width)v=Math.min(v,d[i+1]+1);
      if(y+1<height) {v=Math.min(v,d[i+width]+1); if(x)v=Math.min(v,d[i+width-1]+diag); if(x+1<width)v=Math.min(v,d[i+width+1]+diag);}
      d[i]=v;
    }
    return d;
  }
  const toInside=distances(1), toOutside=distances(0);
  for(let i=0;i<count;i++) toInside[i]=toOutside[i]-toInside[i];
  return toInside;
}
const keys=Object.keys(outlines).map(Number);
const fields=keys.map(key=>distanceField(outlines[key]));
const background=new Uint8Array(count*3);
for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
  const dx=(x/width-.75)/.57, dy=(y/height-.43)/.78, glow=Math.exp(-2.3*(dx*dx+dy*dy));
  const p=(y*width+x)*3;
  background[p]=Math.round(17+36*glow); background[p+1]=Math.round(21+45*glow); background[p+2]=Math.round(23+50*glow);
}
function composite(rgb, time) {
  const frame=time*25;
  let k=0;while(k+1<keys.length && keys[k+1]<=frame)k++;
  const next=Math.min(k+1,keys.length-1), mix=next===k?0:clamp((frame-keys[k])/(keys[next]-keys[k]));
  const fg=new Float32Array(count*4), aField=fields[k], bField=fields[next];
  for(let i=0;i<count;i++) {
    const p=i*3, q=i*4, r=rgb[p],g=rgb[p+1],b=rgb[p+2];
    const d=aField[i]*(1-mix)+bField[i]*mix-1;
    let hard=clamp((d+1)/2);
    const min=Math.min(r,g,b);
    if(d<15) { const interior=clamp(d/15); hard*=interior+(1-interior)*clamp((251-min)/14); }
    const soft=clamp((247-min)/140)*(1-hard);
    const alpha=hard+soft;
    // Soft rotor pixels are decontaminated from the white studio backdrop.
    const softA=1-hard>0?soft/(1-hard):0;
    fg[q]=r*hard+(softA?clamp((r-(1-softA)*247)/softA,0,255)*soft:0);
    fg[q+1]=g*hard+(softA?clamp((g-(1-softA)*247)/softA,0,255)*soft:0);
    fg[q+2]=b*hard+(softA?clamp((b-(1-softA)*247)/softA,0,255)*soft:0);
    fg[q+3]=alpha;
  }
  const output=Buffer.from(background);
  const t=clamp(time), ease=t*t*(3-2*t), scale=1-.40*ease, center=.52+.20*ease;
  const left=(center-scale/2)*width, top=(1-scale)*height/2;
  for(let y=Math.max(0,Math.ceil(top));y<Math.min(height,top+height*scale);y++) {
    const sy=clamp((y-top)/scale,0,height-1.001), y0=Math.floor(sy), fy=sy-y0;
    for(let x=Math.max(0,Math.ceil(left));x<Math.min(width,left+width*scale);x++) {
      const sx=clamp((x-left)/scale,0,width-1.001), x0=Math.floor(sx), fx=sx-x0;
      const i=(y0*width+x0)*4, j=i+4, m=i+width*4, n=m+4, q=(y*width+x)*3;
      const a=(1-fx)*(1-fy),b=fx*(1-fy),c=(1-fx)*fy,d=fx*fy;
      const feather=time<1.6?90:16;
      const edge=scale<.99?clamp(Math.min(sx,width-1-sx,sy,height-1-sy)/feather):1;
      const alpha=(fg[i+3]*a+fg[j+3]*b+fg[m+3]*c+fg[n+3]*d)*edge;
      for(let ch=0;ch<3;ch++) output[q+ch]=Math.round((fg[i+ch]*a+fg[j+ch]*b+fg[m+ch]*c+fg[n+ch]*d)*edge+output[q+ch]*(1-alpha));
    }
  }
  return output;
}
function run(args, input) {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { input, maxBuffer: 40e6 });
  if (r.error || r.status !== 0) throw r.error || new Error(r.stderr.toString());
  return r.stdout;
}
if (preview) {
  const frames = [0, 20, 40, 41, 42, 43, 45, 47, 50, 60, 90];
  const raw = run(['-i', source, '-vf', `select='${frames.map(n => `eq(n,${n})`).join('+')}',scale=${width}:${height}`, '-vsync', '0', '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1']);
  frames.forEach((frame, index) => {
    const data = raw.subarray(index * count * 3, (index + 1) * count * 3);
    const image = composite(data, frame / 25);
    const file = path.join(os.tmpdir(), `dji-dark-preview-${frame}.png`);
    run(['-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${width}x${height}`, '-i', 'pipe:0', '-frames:v', '1', file], image);
    console.log(file);
  });
} else {
  const decode = spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-i', source, '-vf', `scale=${width}:${height}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'], { stdio: ['ignore', 'pipe', 'inherit'] });
  const output = path.join(root, 'assets/video/dji-dark-landing.webm');
  const encode = spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${width}x${height}`, '-r', '25', '-i', 'pipe:0', '-an', '-c:v', 'libvpx-vp9', '-crf', '29', '-b:v', '0', '-deadline', 'good', '-cpu-used', '5', '-row-mt', '1', '-threads', '6', '-pix_fmt', 'yuv420p', output], { stdio: ['pipe', 'ignore', 'inherit'] });
  const { once } = require('node:events');
  const decodeDone = once(decode, 'close');
  const encodeDone = once(encode, 'close');
  (async () => {
    let pending = Buffer.alloc(0), frame = 0;
    for await (const chunk of decode.stdout) {
      pending = Buffer.concat([pending, chunk]);
      while (pending.length >= count * 3) {
        const image = composite(pending.subarray(0, count * 3), frame++ / 25);
        pending = pending.subarray(count * 3);
        if (!encode.stdin.write(image)) await once(encode.stdin, 'drain');
      }
    }
    encode.stdin.end();
    const [decodeCode] = await decodeDone;
    const [encodeCode] = await encodeDone;
    if (decodeCode || encodeCode) throw new Error(`ffmpeg failed ${decodeCode}, ${encodeCode}`);
    console.log(`Composited ${frame} frames.`);
    run(['-i', output, '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(root, 'assets/video/dji-dark-landing.mp4')]);
    run(['-ss', '2.4', '-i', output, '-frames:v', '1', path.join(root, 'assets/video/dji-dark-poster.png')]);
  })().catch(error => { console.error(error); process.exitCode = 1; });
}
