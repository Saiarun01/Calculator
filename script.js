/* =============================================================
   script.js — Classic Calculator Logic
   Pure vanilla JavaScript. No libraries needed.

   HOW IT WORKS (overview):
   ─────────────────────────
   The calculator stores three pieces of state:
     • currentInput  — what the user is currently typing ("123.4")
     • previousInput — the first number before an operator was pressed
     • operator      — the pending operator ("+", "-", "×", "÷")

   When the user presses "=", we call calculate() which reads those
   three values, does the maths, and writes the result back to
   currentInput so the user can keep chaining calculations.
   ============================================================= */


/* ---- GRAB DOM ELEMENTS ---- */
const displayEl    = document.getElementById('display');     // Main number area
const expressionEl = document.getElementById('expression');  // Small top row
const calcEl       = document.querySelector('.calculator');  // Outer shell (for error class)
const allBtns      = document.querySelectorAll('.btn');      // Every button


/* ---- CALCULATOR STATE ---- */
// We use a plain object so all state is in one place — easy to reset.
let state = {
  currentInput:   '0',     // What is shown on the display right now
  previousInput:  '',      // The number entered before an operator
  operator:       null,    // e.g. "+", "-", "×", "÷"
  justCalculated: false,   // true immediately after "=" is pressed
  justPressedOp:  false,   // true immediately after an operator is pressed
};


/* =========================================================
   DISPLAY HELPERS
   ========================================================= */

/**
 * updateDisplay()
 * Writes `state.currentInput` to the DOM and adjusts font size
 * automatically when the number is long.
 */
function updateDisplay() {
  const val = state.currentInput;
  displayEl.textContent = val;

  // Remove all shrink classes first
  displayEl.classList.remove('shrink-sm', 'shrink-xs', 'shrink-xxs');

  // Apply the appropriate shrink class based on string length
  const len = val.replace('-', '').length; // exclude the minus sign from count
  if      (len > 13) displayEl.classList.add('shrink-xxs');
  else if (len > 10) displayEl.classList.add('shrink-xs');
  else if (len >  8) displayEl.classList.add('shrink-sm');
}

/**
 * showExpression(text)
 * Updates the small expression row above the main display.
 */
function showExpression(text) {
  expressionEl.textContent = text;
}

/**
 * showError(message)
 * Displays an error message (e.g. "Divide by 0" or "Error")
 * and adds a red colour via the CSS error class.
 */
function showError(message) {
  state.currentInput = message;
  displayEl.textContent = message;
  calcEl.classList.add('display--error');
  // Remove operator highlight
  clearOperatorHighlight();
  state.operator      = null;
  state.previousInput = '';
  state.justCalculated = false;
  state.justPressedOp  = false;
}

/**
 * clearError()
 * Removes the red error styling when the user starts fresh.
 */
function clearError() {
  calcEl.classList.remove('display--error');
}


/* =========================================================
   OPERATOR BUTTON HIGHLIGHT
   ========================================================= */

/**
 * highlightOperator(value)
 * When an operator is pressed, its button gets the "is-active"
 * class (white face, orange text) so the user knows which op
 * is pending.
 */
function highlightOperator(value) {
  clearOperatorHighlight();
  allBtns.forEach(btn => {
    if (btn.dataset.action === 'operator' && btn.dataset.value === value) {
      btn.classList.add('is-active');
    }
  });
}

function clearOperatorHighlight() {
  document.querySelectorAll('.btn--operator').forEach(b => b.classList.remove('is-active'));
}


/* =========================================================
   CORE MATHS
   ========================================================= */

/**
 * calculate()
 * Performs the arithmetic using previousInput, operator, currentInput.
 * Returns the result as a string, or an error string.
 */
function calculate() {
  const a = parseFloat(state.previousInput);
  const b = parseFloat(state.currentInput);

  // Guard: both must be valid numbers
  if (isNaN(a) || isNaN(b)) return state.currentInput;

  let result;

  switch (state.operator) {
    case '+': result = a + b; break;
    case '-': result = a - b; break;
    case '×': result = a * b; break;
    case '÷':
      if (b === 0) return 'ERROR'; // Division by zero
      result = a / b;
      break;
    default:
      return state.currentInput;
  }

  // Limit floating-point noise: keep up to 10 significant digits,
  // then strip trailing zeros so "3.10000000" → "3.1".
  const formatted = parseFloat(result.toPrecision(10)).toString();
  return formatted;
}


/* =========================================================
   ACTION HANDLERS
   ========================================================= */

/**
 * handleNumber(digit)
 * Appends a digit to the current display value.
 */
function handleNumber(digit) {
  clearError();

  // Max display length — prevents overflow
  if (state.currentInput.replace('-', '').replace('.', '').length >= 12) return;

  if (state.currentInput === '0' || state.justPressedOp || state.justCalculated) {
    // Start fresh on the display
    state.currentInput = digit;
    state.justPressedOp  = false;
    state.justCalculated = false;
  } else {
    // Append the digit
    state.currentInput += digit;
  }

  updateDisplay();
}

/**
 * handleDecimal()
 * Adds a decimal point (only once per number).
 */
function handleDecimal() {
  clearError();

  // If we just calculated or pressed an op, start "0."
  if (state.justCalculated || state.justPressedOp) {
    state.currentInput  = '0.';
    state.justCalculated = false;
    state.justPressedOp  = false;
    updateDisplay();
    return;
  }

  // Only add a point if one doesn't exist yet
  if (!state.currentInput.includes('.')) {
    state.currentInput += '.';
    updateDisplay();
  }
}

/**
 * handleOperator(op)
 * Called when ÷, ×, −, or + is pressed.
 * If a previous operation is pending, it is evaluated first
 * (allows chaining like 3 + 4 × …).
 */
function handleOperator(op) {
  clearError();

  // If we pressed an operator right after another operator, just swap it
  if (state.justPressedOp && state.operator) {
    state.operator = op;
    highlightOperator(op);
    showExpression(`${formatExpression(state.previousInput)} ${op}`);
    return;
  }

  // If there's a pending calculation, resolve it first
  if (state.previousInput !== '' && !state.justCalculated && !state.justPressedOp) {
    const result = calculate();
    if (result === 'ERROR') {
      showError('Divide by 0');
      return;
    }
    state.currentInput = result;
    updateDisplay();
  }

  // Store current number as "previous" and prepare for next input
  state.previousInput  = state.currentInput;
  state.operator       = op;
  state.justPressedOp  = true;
  state.justCalculated = false;

  highlightOperator(op);
  showExpression(`${formatExpression(state.previousInput)} ${op}`);
}

/**
 * handleEquals()
 * Evaluates the expression and shows the result.
 */
function handleEquals() {
  // Nothing to calculate if no operator is pending
  if (state.operator === null || state.previousInput === '') return;

  clearError();

  const expr = `${formatExpression(state.previousInput)} ${state.operator} ${formatExpression(state.currentInput)} =`;
  const result = calculate();

  if (result === 'ERROR') {
    showExpression(expr);
    showError('Divide by 0');
    return;
  }

  showExpression(expr);

  state.currentInput   = result;
  state.previousInput  = '';
  state.operator       = null;
  state.justCalculated = true;
  state.justPressedOp  = false;

  clearOperatorHighlight();
  updateDisplay();
}

/**
 * handleClear()
 * Resets everything to the initial state.
 */
function handleClear() {
  clearError();
  state = {
    currentInput:   '0',
    previousInput:  '',
    operator:       null,
    justCalculated: false,
    justPressedOp:  false,
  };
  clearOperatorHighlight();
  showExpression('');
  updateDisplay();
}

/**
 * handleToggleSign()
 * Flips the sign of the current number (positive ↔ negative).
 */
function handleToggleSign() {
  if (state.currentInput === '0' || state.currentInput === 'ERROR' ||
      state.currentInput === 'Divide by 0') return;

  state.currentInput = state.currentInput.startsWith('-')
    ? state.currentInput.slice(1)       // remove minus
    : '-' + state.currentInput;          // prepend minus

  updateDisplay();
}

/**
 * handlePercent()
 * Converts the current number to a percentage (divides by 100).
 * e.g. 75 → 0.75
 */
function handlePercent() {
  if (state.currentInput === 'ERROR' || state.currentInput === 'Divide by 0') return;

  const num = parseFloat(state.currentInput);
  if (isNaN(num)) return;

  state.currentInput = parseFloat((num / 100).toPrecision(10)).toString();
  updateDisplay();
}

/**
 * handleBackspace()
 * Deletes the last character typed (keyboard Backspace key).
 */
function handleBackspace() {
  if (state.justCalculated || state.justPressedOp) return; // nothing to delete
  if (state.currentInput === 'ERROR' || state.currentInput === 'Divide by 0') {
    handleClear();
    return;
  }

  if (state.currentInput.length <= 1 ||
     (state.currentInput.length === 2 && state.currentInput.startsWith('-'))) {
    state.currentInput = '0';
  } else {
    state.currentInput = state.currentInput.slice(0, -1);
  }

  clearError();
  updateDisplay();
}

/**
 * formatExpression(value)
 * Prettifies a number for the expression row (keeps it readable).
 */
function formatExpression(value) {
  const num = parseFloat(value);
  if (isNaN(num)) return value;
  // Show up to 6 decimal places in the expression row
  return parseFloat(num.toPrecision(7)).toString();
}


/* =========================================================
   CLICK HANDLER — wires up all buttons
   ========================================================= */

/**
 * routeAction(action, value)
 * Central dispatcher: reads data-action and data-value from
 * whichever button was clicked, then calls the right handler.
 */
function routeAction(action, value) {
  switch (action) {
    case 'number':       handleNumber(value);    break;
    case 'decimal':      handleDecimal();        break;
    case 'operator':     handleOperator(value);  break;
    case 'equals':       handleEquals();         break;
    case 'clear':        handleClear();          break;
    case 'toggle-sign':  handleToggleSign();     break;
    case 'percent':      handlePercent();        break;
  }
}

// Attach a single click listener to all buttons
allBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const action = btn.dataset.action;
    const value  = btn.dataset.value || '';
    routeAction(action, value);
  });
});


/* =========================================================
   KEYBOARD SUPPORT
   ========================================================= */

/**
 * Maps keyboard keys to calculator actions.
 * Supported:
 *   0–9       → number
 *   + - * /   → operators
 *   .  or ,   → decimal
 *   Enter      → equals
 *   Backspace  → delete last char
 *   Escape     → clear
 */
document.addEventListener('keydown', (event) => {
  const key = event.key;

  // Visual feedback: find the matching button and briefly flash it
  function flashBtn(selector) {
    const btn = document.querySelector(selector);
    if (btn) {
      btn.classList.add('btn--flash');
      btn.style.filter = 'brightness(1.4)';
      setTimeout(() => { btn.style.filter = ''; }, 120);
    }
  }

  if (key >= '0' && key <= '9') {
    handleNumber(key);
    flashBtn(`[data-action="number"][data-value="${key}"]`);

  } else if (key === '.' || key === ',') {
    handleDecimal();
    flashBtn('[data-action="decimal"]');

  } else if (key === '+') {
    handleOperator('+');
    flashBtn('[data-value="+"]');

  } else if (key === '-') {
    handleOperator('-');
    flashBtn('[data-value="-"]');

  } else if (key === '*') {
    handleOperator('×');
    flashBtn('[data-value="×"]');

  } else if (key === '/') {
    event.preventDefault(); // stop browser quick-find
    handleOperator('÷');
    flashBtn('[data-value="÷"]');

  } else if (key === 'Enter' || key === '=') {
    handleEquals();
    flashBtn('[data-action="equals"]');

  } else if (key === 'Backspace') {
    handleBackspace();

  } else if (key === 'Escape') {
    handleClear();
    flashBtn('[data-action="clear"]');

  } else if (key === '%') {
    handlePercent();
    flashBtn('[data-action="percent"]');
  }
});


/* =========================================================
   INITIALISE
   ========================================================= */
// Render the initial "0" on first load
updateDisplay();