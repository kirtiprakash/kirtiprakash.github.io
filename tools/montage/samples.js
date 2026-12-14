// Original, deterministic landscape illustrations for the interactive example.
// Generated only in memory. They never enter a user's first import.
export function illustration(index) {
  const surface = document.createElement("canvas");
  surface.width = 1200;
  surface.height = 900;
  const ctx = surface.getContext("2d", { willReadFrequently: true });
  ctx.scale(3, 3);
  let seed = 301 + index;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const navy = "#143347",
    deep = "#123937",
    ivory = "#fff1cc",
    coral = "#dd5030";
  function shape(color, d) {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(d));
  }
  function rect(c, x, y, w, h) {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  }
  function disk(color, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function sky(a, b) {
    const g = ctx.createLinearGradient(0, 0, 0, 240);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    rect(g, 0, 0, 400, 300);
  }
  function birds(x, y, n, col = navy) {
    for (let i = 0; i < n; i++) {
      const size = 0.48 + random() * 0.78;
      ctx.save();
      ctx.translate(x + 21 * i, y + random() * 30);
      ctx.scale(size, size);
      ctx.rotate(random() * 0.55 - 0.28);
      shape(col, "M-11 -5Q-3 -5 0 0Q4 -5 12 -4Q5 -3 0 3Q-5 -3 -11 -5");
      ctx.restore();
    }
  }
  function pine(x, y, h, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(h / 100, h / 100);
    rect(color, -1.6, -91, 3.2, 92);
    for (let j = 0; j < 11; j++) {
      const top = -101 + 7 * j,
        w = 2 + 1.4 * j;
      shape(color, `M0 ${top}l${-w} 18 ${w} -4 ${w} 4z`);
    }
    ctx.restore();
  }
  function forest(f, h, color, step) {
    for (let x = -4; x < 410; x += step * (0.6 + random())) pine(x, f(x) + 5, h * (0.55 + random() * 0.75), color);
    let path = "M0 300";
    for (let x = 0; x <= 400; x += 4) path += "L" + x + " " + f(x);
    shape(color, path + "V310H0Z");
  }
  function streaks(color, start, end, n, limit = 400, offset = 0) {
    for (let i = 0; i < n; i++) {
      let x = offset + random() * limit,
        y = start + (end - start) * random(),
        w = 2 + random() * 42;
      rect(color, x, y, w, random() * 1.5 + 0.25);
    }
  }
  function cloud(x, y, w, c = ivory) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w / 110, w / 110);
    shape(c, "M-15 0Q8 -3 16 -5Q22 -14 32 -12Q50 -32 68 -11Q85 -14 91 -5L118 0Z");
    ctx.restore();
  }
  if (index === 0) {
    sky("#f3cc99", "#ffeac0");
    disk("#e6522b", 278, 87, 56);
    streaks("#fbe1af", 62, 157, 20, 160);
    shape("#899794", "M0 150L65 162 135 151 240 191 335 129 400 134V300H0Z");
    shape("#35647a", "M-10 218L67 168 119 127 184 62 206 65 248 108 293 142 384 184 432 208V295H-10Z");
    shape("#1c445e", "M206 65L248 108 293 142 415 199V228L251 189 193 145 167 155 194 107 168 127Z");
    shape(
      "#fff1d6",
      "M59 173L120 126 184 62 206 65 248 108 300 148 247 127 216 102 224 124 202 98 198 133 189 103 153 153 167 118 109 169 150 115 119 139Z"
    );
    shape("#7396a4", "M184 62L206 65 247 109 215 89 207 98 191 78 175 93Z");
    shape("#f2b97b", "M126 127L184 62 192 70 173 82 155 113 157 101Z");
    shape("#2a5870", "M0 195L85 155 139 192 240 198 322 150 400 166V300H0Z");
    forest((x) => 195 + 24 * Math.sin((x - 50) / 90), 16, "#21465a", 3);
    rect("#6fa1a2", 0, 216, 400, 85);
    streaks("#dbd2ad", 216, 300, 65);
    forest((x) => 227 + 85 * Math.sin(x / 124), 36, navy, 4);
    pine(27, 289, 155, navy);
    pine(64, 285, 122, navy);
    pine(365, 312, 116, navy);
    birds(44, 46, 4);
  } else if (index === 1) {
    sky("#85b6ad", "#fff2c6");
    disk("#fff0c2", 155, 87, 41);
    shape("#87ada0", "M0 118L88 80 174 133 225 121 305 77 357 90 400 56V300H0Z");
    shape("#a5c0a8", "M0 142Q144 106 260 151L400 102V310H0Z");
    forest((x) => 107 + 80 * Math.sin(x / 178), 12, "#558b7e", 2.8);
    shape("#c2d3b2", "M0 180Q100 187 181 164T400 145V272H0Z");
    forest((x) => 228 - 0.25 * x + 13 * Math.sin(x / 89), 20, "#37766a", 3);
    shape("#8bb6a0", "M0 217Q145 172 325 204L400 208V300H0Z");
    forest((x) => 150 + x * 0.35, 29, "#205858", 3.8);
    forest((x) => 267 + 47 * Math.sin(x / 80), 39, "#113d3b", 5);
    for (let x = -5; x < 400; x += 19) pine(x, 320, 48 + random() * 50 + 75 * Math.cos(x / 60), "#0e3232");
    pine(48, 308, 220, "#103634");
    pine(84, 295, 136, "#103634");
    pine(361, 316, 165, "#103634");
    birds(205, 34, 5, deep);
  } else if (index === 2) {
    sky("#e6b266", "#fff2bb");
    disk("#fff1c6", 101, 100, 56);
    cloud(272, 55, 91);
    cloud(169, 88, 60);
    shape("#c1904d", "M0 146Q95 107 168 136T400 110V310H0Z");
    shape("#8c8c45", "M0 104Q158 149 243 169T400 156V310H0Z");
    shape("#e2a03d", "M0 184Q232 119 400 149V300H0Z");
    shape("#f4c459", "M0 151Q230 161 436 271V300H0Z");
    shape("#778438", "M0 280Q215 129 400 150V310H0Z");
    for (let i = 0; i < 15; i++) shape("#526d34", `M${-70 + i * 40} 310Q${100 + i * 18} 197 350 160Q${105 + i * 18} 211 ${-55 + i * 40} 310Z`);
    shape("#345d3b", "M0 170Q199 201 404 316H0Z");
    shape("#eca43e", "M0 201Q128 195 295 300H0Z");
    shape("#fff1b4", "M121 308Q339 247 253 210Q208 198 266 157Q220 201 277 209Q357 249 210 307Z");
    for (let i = 0; i < 7; i++) {
      const x = 54 + i * 24,
        y = 183 + 10 * Math.sin(i / 3);
      ctx.fillStyle = deep;
      ctx.beginPath();
      ctx.ellipse(x, y - 25, 6, 29 + (i % 3) * 4, 0, 0, Math.PI * 2);
      ctx.fill();
      rect(deep, x - 2, y - 9, 4, 14);
    }
    rect(ivory, 242, 130, 57, 26);
    rect("#dda05a", 282, 130, 18, 26);
    shape("#a94421", "M235 132L253 117H286L304 132Z");
    rect(deep, 259, 142, 8, 14);
    rect(deep, 274, 137, 5, 7);
    for (let i = 0; i < 3; i++) {
      let x = 315 + i * 16;
      ctx.fillStyle = deep;
      ctx.beginPath();
      ctx.ellipse(x, 126, 6, 27 + i * 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    birds(29, 42, 3);
  } else if (index === 3) {
    sky("#398bab", "#f3e8bf");
    cloud(45, 82, 113);
    cloud(168, 58, 53);
    cloud(335, 98, 98);
    rect("#227994", 0, 151, 400, 155);
    streaks("#a3d1cc", 151, 249, 102);
    shape("#fff2c8", "M0 282Q35 239 91 243T208 214L289 182 400 170V310H0Z");
    shape("#12475d", "M0 222Q87 257 178 232L244 203Q188 274 94 267Q34 259 0 295Z");
    shape("#153847", "M63 305L113 266 177 247 211 191 238 187 258 165 320 150 400 134V310Z");
    shape("#bc6940", "M153 256L230 184 273 166 236 192 208 249 205 218Z");
    shape("#c08b51", "M253 208L303 164 400 137V201L335 190 314 222 326 182Z");
    shape("#648044", "M188 202L247 160 333 141 400 118V175L325 172Z");
    shape(ivory, "M265 164L277 62 298 62 311 164Z");
    shape("#c5c8af", "M285 65L298 65 311 164H289Z");
    shape(coral, "M273 91H301L303 110H271ZM269 128H306L308 145H267Z");
    rect(navy, 269, 57, 37, 7);
    rect(navy, 275, 38, 25, 19);
    rect(ivory, 280, 41, 15, 13);
    shape(coral, "M269 38L287 24 306 38Z");
    rect(navy, 286, 16, 2, 10);
    rect(navy, 284, 116, 6, 8);
    rect(navy, 285, 150, 7, 14);
    birds(96, 90, 4);
    birds(30, 24, 2);
  } else if (index === 4) {
    sky("#e7754a", "#ffcf80");
    disk("#fff0b7", 245, 91, 52);
    shape(
      "#ca5734",
      "M0 142H51L79 129 84 84 91 82 94 73 132 73 141 120 157 134 180 138 211 165 298 138 309 124 322 115 326 84 358 82 367 131 405 121V310H0Z"
    );
    shape("#9c3827", "M0 145L75 158 109 141 124 131 129 79 141 120 155 134 183 138 215 170 300 160 339 108 341 83 358 82 367 131 409 121V300H0Z");
    shape("#ed9148", "M0 161Q170 185 400 155V300H0Z");
    streaks("#a93726", 182, 220, 38);
    shape("#b53c21", "M0 288Q245 190 400 204V300H0Z");
    shape("#ffbd64", "M176 178Q335 174 269 190T243 234Q261 248 150 300H52Q225 256 213 234Q189 200 258 188T176 178Z");
    shape("#543137", "M0 208Q120 270 186 310H0ZM158 302Q230 247 400 216V310H0Z");
    function cactus(x, y, s) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      ctx.strokeStyle = "#2a3031";
      ctx.lineCap = "round";
      ctx.lineWidth = 13;
      ctx.stroke(new Path2D("M0 0V-113M0 -45Q-30 -45 -30 -62V-84M0 -28Q24 -26 24 -46V-58"));
      ctx.restore();
    }
    cactus(59, 254, 1.23);
    cactus(338, 265, 0.9);
    cactus(375, 248, 0.43);
    birds(166, 38, 3);
  } else {
    sky("#74afba", "#ffedbf");
    cloud(32, 73, 80);
    cloud(267, 54, 119);
    shape("#65939a", "M0 176L133 68 204 136 301 98 400 157V300H0Z");
    shape("#f7e9c9", "M75 115L133 68 187 121 148 98 153 111 126 91 117 103 119 92Z");
    shape("#307380", "M0 90L59 102 138 162 209 181 293 129 400 95V300H0Z");
    shape("#164958", "M0 83L74 147 174 189H233L315 142 400 113V300H0Z");
    rect("#248e8e", 0, 185, 400, 119);
    streaks("#7bc1ab", 185, 300, 100);
    streaks("#f4dea5", 212, 299, 34, 42, 192);
    shape("#fff5d3", "M212 111L212 211H156ZM217 133L248 211H217Z");
    shape("#e2904c", "M217 135L249 211H235Z");
    rect("#253d43", 213, 108, 2.5, 114);
    shape("#132e3c", "M145 216H259L241 229H168Z");
    shape(coral, "M214 112L187 116 214 120Z");
    birds(182, 54, 3);
    forest((x) => 250 + 108 * Math.sin(x / 118), 21, deep, 4);
    pine(25, 320, 166, deep);
    pine(51, 300, 94, deep);
    pine(360, 315, 106, deep);
    pine(392, 315, 148, deep);
  }
  // A single grain pass gives the colour fields a printed finish.
  const pixels = ctx.getImageData(0, 0, 1200, 900),
    data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    const noise = (random() - 0.5) * 29;
    data[i] += noise;
    data[i + 1] += noise;
    data[i + 2] += noise;
  }
  ctx.putImageData(pixels, 0, 0);
  return surface;
}
