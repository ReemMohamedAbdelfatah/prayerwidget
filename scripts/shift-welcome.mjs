/**
 * Shift Welcome.svg paths to center them like Excited.svg
 * Excited center X: 620.7, Welcome center X: 562.7 → shift right by 58
 */
import { readFileSync, writeFileSync } from "fs";
import { join } from "path";

const SRC = join(
  import.meta.dirname,
  "..",
  "assets",
  "animateMascot",
  "Welcome.svg",
);
const SHIFT_X = 620.7 - 562.7; // ~58

const CMD_PARAMS = {
  M: ["x", "y"],
  L: ["x", "y"],
  T: ["x", "y"],
  H: ["x"],
  V: ["y"],
  C: ["x", "y", "x", "y", "x", "y"],
  S: ["x", "y", "x", "y"],
  Q: ["x", "y", "x", "y"],
  A: ["x", "y", "rot", "flag", "flag", "x", "y"],
  Z: [],
};

function shiftPathData(d) {
  const tokens = [];
  const re =
    /([MmLlHhVvCcSsQqTtAaZz])|([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/g;
  let match;
  while ((match = re.exec(d)) !== null) {
    if (match[1]) tokens.push({ type: "cmd", value: match[1] });
    else tokens.push({ type: "num", value: parseFloat(match[2]) });
  }

  let result = "";
  let i = 0;
  while (i < tokens.length) {
    const tok = tokens[i];
    if (tok.type === "cmd") {
      const cmd = tok.value;
      const upperCmd = cmd.toUpperCase();
      const isRelative = cmd !== upperCmd;
      result += cmd;
      i++;

      const paramSpec = CMD_PARAMS[upperCmd];
      if (!paramSpec || paramSpec.length === 0) continue;

      while (i < tokens.length && tokens[i].type === "num") {
        for (
          let p = 0;
          p < paramSpec.length && i < tokens.length && tokens[i].type === "num";
          p++
        ) {
          const val = tokens[i].value;
          const axis = paramSpec[p];
          let shifted = val;
          // Only shift absolute X coordinates
          if (axis === "x" && !isRelative) {
            shifted = val + SHIFT_X;
          }
          if (p > 0) result += p % 2 === 0 ? " " : ",";
          result += Number(shifted.toFixed(6));
          i++;
        }
        if (i < tokens.length && tokens[i].type === "num") result += " ";
      }
    } else {
      i++;
    }
  }
  return result;
}

let svg = readFileSync(SRC, "utf-8");
svg = svg.replace(/\bd="([^"]*)"/g, (match, dAttr) => {
  return `d="${shiftPathData(dAttr)}"`;
});
writeFileSync(SRC, svg, "utf-8");
console.log(`Done! Shifted Welcome.svg by +${SHIFT_X.toFixed(1)}px on X axis`);
