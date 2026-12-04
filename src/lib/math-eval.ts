/**
 * Safe recursive-descent arithmetic evaluator (no eval / Function).
 * Supports +, -, *, /, %, ^, parentheses, sqrt(), abs(), round().
 */
export function evaluateMathExpression(input: string): number | null {
  const cleaned = input
    .toLowerCase()
    .replace(/\bpi\b/g, String(Math.PI))
    .replace(/\s+/g, "");

  if (!cleaned || cleaned.length > 120) return null;
  if (!/^[0-9+\-*/%^().,a-z]+$/.test(cleaned)) return null;

  let pos = 0;

  function peek(): string {
    return cleaned[pos] ?? "";
  }

  function consume(ch?: string): string {
    const curr = cleaned[pos] ?? "";
    if (ch && curr !== ch) {
      throw new Error(`Expected '${ch}'`);
    }
    pos++;
    return curr;
  }

  function parseNumber(): number {
    const start = pos;
    let seenDot = false;
    while (pos < cleaned.length) {
      const c = cleaned[pos];
      if (c >= "0" && c <= "9") {
        pos++;
      } else if (c === "." && !seenDot) {
        seenDot = true;
        pos++;
      } else {
        break;
      }
    }
    if (pos === start) {
      throw new Error("Expected number");
    }
    return Number(cleaned.slice(start, pos));
  }

  function parsePrimary(): number {
    if (peek() === "(") {
      consume("(");
      const val = parseAddSub();
      consume(")");
      return val;
    }

    if (peek() === "+" || peek() === "-") {
      const sign = consume() === "-" ? -1 : 1;
      return sign * parsePrimary();
    }

    if (peek() >= "a" && peek() <= "z") {
      const start = pos;
      while (pos < cleaned.length && cleaned[pos] >= "a" && cleaned[pos] <= "z") {
        pos++;
      }
      const fn = cleaned.slice(start, pos);
      consume("(");
      const arg = parseAddSub();
      consume(")");
      switch (fn) {
        case "sqrt":
          return Math.sqrt(arg);
        case "abs":
          return Math.abs(arg);
        case "round":
          return Math.round(arg);
        case "sin":
          return Math.sin(arg);
        case "cos":
          return Math.cos(arg);
        default:
          throw new Error(`Unknown function ${fn}`);
      }
    }

    return parseNumber();
  }

  function parsePower(): number {
    const base = parsePrimary();
    if (peek() === "^") {
      consume("^");
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseMulDiv(): number {
    let left = parsePower();
    while (peek() === "*" || peek() === "/" || peek() === "%") {
      const op = consume();
      const right = parsePower();
      if ((op === "/" || op === "%") && right === 0) {
        throw new Error("Division by zero");
      }
      if (op === "*") left *= right;
      else if (op === "/") left /= right;
      else left %= right;
    }
    return left;
  }

  function parseAddSub(): number {
    let left = parseMulDiv();
    while (peek() === "+" || peek() === "-") {
      const op = consume();
      const right = parseMulDiv();
      if (op === "+") left += right;
      else left -= right;
    }
    return left;
  }

  try {
    const result = parseAddSub();
    if (pos !== cleaned.length || !Number.isFinite(result)) {
      return null;
    }
    return Number(result.toFixed(6));
  } catch {
    return null;
  }
}

export function extractMathCandidate(text: string): string | null {
  const normalized = text
    .replace(/what is|calculate|solve|compute|equals|\?/gi, "")
    .trim();
  if (!/[0-9]/.test(normalized) || !/[+\-*/%^()]|sqrt|abs|round/i.test(normalized)) {
    return null;
  }
  const res = evaluateMathExpression(normalized);
  return res !== null ? normalized : null;
}
