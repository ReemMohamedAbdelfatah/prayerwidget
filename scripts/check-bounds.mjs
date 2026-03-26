import { readFileSync } from "fs";
import { join } from "path";
const dir = join(import.meta.dirname, "..", "assets", "animateMascot");
function getPathBounds(svgContent) {
  const paths = [];
  const dRegex = /\bd="([^"]*)"/g;
  let m;
  while ((m = dRegex.exec(svgContent)) !== null) paths.push(m[1]);
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity;
  for (const d of paths) {
    const tokens = [];
    const re =
      /([MmLlHhVvCcSsQqTtAaZz])|([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/g;
    let match;
    while ((match = re.exec(d)) !== null) {
      if (match[1]) tokens.push({ type: "cmd", value: match[1] });
      else tokens.push({ type: "num", value: parseFloat(match[2]) });
    }
    let curX = 0,
      curY = 0,
      i = 0;
    function update(x, y) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    function nums(n) {
      const r = [];
      for (
        let j = 0;
        j < n && i < tokens.length && tokens[i].type === "num";
        j++
      ) {
        r.push(tokens[i].value);
        i++;
      }
      return r;
    }
    while (i < tokens.length) {
      if (tokens[i].type !== "cmd") {
        i++;
        continue;
      }
      const cmd = tokens[i].value;
      i++;
      if ("MLT".includes(cmd)) {
        while (i < tokens.length && tokens[i].type === "num") {
          const [x, y] = nums(2);
          curX = x;
          curY = y;
          update(curX, curY);
        }
      } else if ("mlt".includes(cmd)) {
        while (i < tokens.length && tokens[i].type === "num") {
          const [dx, dy] = nums(2);
          curX += dx;
          curY += dy;
          update(curX, curY);
        }
      } else if (cmd === "H") {
        while (i < tokens.length && tokens[i].type === "num") {
          curX = nums(1)[0];
          update(curX, curY);
        }
      } else if (cmd === "h") {
        while (i < tokens.length && tokens[i].type === "num") {
          curX += nums(1)[0];
          update(curX, curY);
        }
      } else if (cmd === "V") {
        while (i < tokens.length && tokens[i].type === "num") {
          curY = nums(1)[0];
          update(curX, curY);
        }
      } else if (cmd === "v") {
        while (i < tokens.length && tokens[i].type === "num") {
          curY += nums(1)[0];
          update(curX, curY);
        }
      } else if (cmd === "C") {
        while (i < tokens.length && tokens[i].type === "num") {
          const [x1, y1, x2, y2, x, y] = nums(6);
          update(x1, y1);
          update(x2, y2);
          curX = x;
          curY = y;
          update(curX, curY);
        }
      } else if (cmd === "c") {
        while (i < tokens.length && tokens[i].type === "num") {
          const [dx1, dy1, dx2, dy2, dx, dy] = nums(6);
          update(curX + dx1, curY + dy1);
          update(curX + dx2, curY + dy2);
          curX += dx;
          curY += dy;
          update(curX, curY);
        }
      } else if ("SQ".includes(cmd)) {
        while (i < tokens.length && tokens[i].type === "num") {
          const [cx, cy, x, y] = nums(4);
          update(cx, cy);
          curX = x;
          curY = y;
          update(curX, curY);
        }
      } else if ("sq".includes(cmd)) {
        while (i < tokens.length && tokens[i].type === "num") {
          const [dcx, dcy, dx, dy] = nums(4);
          update(curX + dcx, curY + dcy);
          curX += dx;
          curY += dy;
          update(curX, curY);
        }
      } else if (cmd === "A") {
        while (i < tokens.length && tokens[i].type === "num") {
          nums(5);
          const [x, y] = nums(2);
          curX = x;
          curY = y;
          update(curX, curY);
        }
      } else if (cmd === "a") {
        while (i < tokens.length && tokens[i].type === "num") {
          nums(5);
          const [dx, dy] = nums(2);
          curX += dx;
          curY += dy;
          update(curX, curY);
        }
      }
    }
  }
  return { minX, maxX, minY, maxY, width: maxX - minX, height: maxY - minY };
}
for (const file of ["Excited.svg", "Welcome.svg"]) {
  const svg = readFileSync(join(dir, file), "utf-8");
  const bounds = getPathBounds(svg);
  console.log(
    `${file}: X: ${bounds.minX.toFixed(1)}-${bounds.maxX.toFixed(1)} (w:${bounds.width.toFixed(1)}) Y: ${bounds.minY.toFixed(1)}-${bounds.maxY.toFixed(1)} (h:${bounds.height.toFixed(1)}) Center: (${((bounds.minX + bounds.maxX) / 2).toFixed(1)}, ${((bounds.minY + bounds.maxY) / 2).toFixed(1)})`,
  );
}
