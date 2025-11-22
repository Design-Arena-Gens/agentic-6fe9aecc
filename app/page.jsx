"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const DIGITS = ["7", "8", "9", "4", "5", "6", "1", "2", "3", "0", "."];
const OPS = ["/", "*", "-", "+"]; // internal operators

function formatNumber(n) {
  if (Number.isNaN(n) || !Number.isFinite(n)) return "??? ????";
  const parts = n.toString().split(".");
  parts[0] = Number(parts[0]).toLocaleString("ar-EG");
  return parts.join(".");
}

function toAscii(text) {
  if (typeof text !== "string") return "";
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 0x0660 && code <= 0x0669) {
      out += String(code - 0x0660);
    } else if (code >= 0x06f0 && code <= 0x06f9) {
      out += String(code - 0x06f0);
    } else if (code === 0x060c) {
      out += ",";
    } else {
      out += text[i];
    }
  }
  return out;
}

function opToDisplay(op) {
  if (op === "/") return "?";
  if (op === "*") return "?";
  return op ?? "";
}

export default function Page() {
  const [current, setCurrent] = useState("0");
  const [previous, setPrevious] = useState(null);
  const [op, setOp] = useState(null);
  const [expression, setExpression] = useState("");
  const resultRef = useRef(null);

  const canAppendDot = useMemo(() => !current.includes("."), [current]);

  useEffect(() => {
    const handleKey = (e) => {
      const key = e.key;
      if (/^[0-9]$/.test(key)) return appendDigit(key);
      if (key === ".") return dot();
      if (key === "/") return chooseOp("/");
      if (key === "*") return chooseOp("*");
      if (key === "+") return chooseOp("+");
      if (key === "-") return chooseOp("-");
      if (key === "Enter" || key === "=") return equals();
      if (key === "Backspace") return backspace();
      if (key.toLowerCase() === "c") return clearAll();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [current, previous, op]);

  function appendDigit(d) {
    setCurrent((prev) => (prev === "0" && d !== "." ? d : prev + d));
  }

  function dot() {
    if (canAppendDot) setCurrent((v) => v + ".");
  }

  function toggleSign() {
    setCurrent((v) => (v.startsWith("-") ? v.slice(1) : v === "0" ? v : "-" + v));
  }

  function percent() {
    const n = parseFloat(toAscii(current) || "0");
    setCurrent((n / 100).toString());
  }

  function clearAll() {
    setCurrent("0");
    setPrevious(null);
    setOp(null);
    setExpression("");
  }

  function backspace() {
    setCurrent((v) => (v.length <= 1 || (v.length === 2 && v.startsWith("-")) ? "0" : v.slice(0, -1)));
  }

  function chooseOp(nextOp) {
    if (op && previous != null) {
      const out = compute(previous, op, current);
      setPrevious(out);
      setCurrent("0");
      setOp(nextOp);
      setExpression(formatPreview(out, nextOp));
    } else {
      setPrevious(current);
      setCurrent("0");
      setOp(nextOp);
      setExpression(formatPreview(current, nextOp));
    }
  }

  function equals() {
    if (op && previous != null) {
      const out = compute(previous, op, current);
      setExpression(`${formatArabic(previous)} ${opToDisplay(op)} ${formatArabic(current)} =`);
      setCurrent(out);
      setPrevious(null);
      setOp(null);
      requestAnimationFrame(() => resultRef.current?.focus());
    }
  }

  function compute(aStr, operator, bStr) {
    const a = parseFloat(toAscii(aStr));
    const b = parseFloat(toAscii(bStr));
    let res = 0;
    switch (operator) {
      case "+": res = a + b; break;
      case "-": res = a - b; break;
      case "*": res = a * b; break;
      case "/": res = b === 0 ? NaN : a / b; break;
      default: res = b;
    }
    const limited = Math.round(res * 1e12) / 1e12;
    return String(limited);
  }

  function formatArabic(nStr) {
    const n = Number(nStr);
    if (!Number.isFinite(n)) return "??? ????";
    return formatNumber(n);
  }

  const preview = useMemo(() => {
    if (op && previous != null) return formatPreview(previous, op);
    return expression;
  }, [op, previous, expression]);

  function formatPreview(lhs, operator) {
    return `${formatArabic(lhs)} ${opToDisplay(operator)} `.trim();
  }

  return (
    <div className="container">
      <div className="card" role="application" aria-label="??? ?????">
        <div className="header">
          <div className="brand">??? ?????</div>
          <div style={{ opacity: 0.7, fontSize: 12 }}>???? ???? ????????</div>
        </div>
        <div className="display">
          <div className="expression" aria-live="polite">{preview}</div>
          <div
            className="result"
            tabIndex={-1}
            ref={resultRef}
            aria-live="polite"
            aria-atomic="true"
          >
            {formatArabic(current)}
          </div>
        </div>
        <div className="grid">
          <button className="btn danger" onClick={clearAll} title="???">???</button>
          <button className="btn" onClick={backspace} title="???">?</button>
          <button className="btn" onClick={percent} title="???? ?????">?</button>
          <button className="btn op" onClick={() => chooseOp("/")} title="????">?</button>

          {DIGITS.slice(0, 3).map((d) => (
            <button key={d} className="btn" onClick={() => appendDigit(d)}>{d}</button>
          ))}
          <button className="btn op" onClick={() => chooseOp("*")} title="???">?</button>

          {DIGITS.slice(3, 6).map((d) => (
            <button key={d} className="btn" onClick={() => appendDigit(d)}>{d}</button>
          ))}
          <button className="btn op" onClick={() => chooseOp("-")} title="???">-</button>

          {DIGITS.slice(6, 9).map((d) => (
            <button key={d} className="btn" onClick={() => appendDigit(d)}>{d}</button>
          ))}
          <button className="btn op" onClick={() => chooseOp("+")} title="???">+</button>

          <button className="btn" onClick={toggleSign} title="?????">?</button>
          <button className="btn span-2" onClick={() => appendDigit("0")}>0</button>
          <button className="btn" onClick={dot} disabled={!canAppendDot}>.</button>

          <button className="btn eq span-2" onClick={equals} title="?????">=</button>
        </div>
        <div className="footer">
          ????????: <kbd>0-9</kbd> <kbd>.</kbd> <kbd>+</kbd> <kbd>-</kbd> <kbd>*</kbd> <kbd>/</kbd> <kbd>=</kbd> <kbd>Enter</kbd> <kbd>Backspace</kbd> <kbd>C</kbd>
        </div>
      </div>
    </div>
  );
}
