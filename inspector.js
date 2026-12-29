import { playSound } from './sound-manager.js?v=20261228-1';

// ========================================
// INSPECTOR SOUNDS
// ========================================

const inspectorSounds = {
  select: new Audio('/assets/Audios/Select.ogg'),
  open: new Audio('/assets/Audios/SelectUP.ogg'),
  close: new Audio('/assets/Audios/SelectCLOSE.ogg')
};

Object.values(inspectorSounds).forEach(audio => {
  audio.preload = 'auto';
  audio.volume = 0.45;
});

function playInspectorSound(audio) {
  if (audio === inspectorSounds.select) {
    // Cancela a reprodução anterior do Select.
    audio.pause();
    audio.currentTime = 0;
  }

  playSound(audio);
}

let hoveredElement = null;
let inspectorActive = false;
let inspectorUI = null;
let highlight = null;
let tooltip = null;
let selectedElement = null;

const INSPECTOR_ATTR = 'data-inspector-ui';

const VOID_ELEMENTS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img',
  'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'
]);

function getSelector(element) {
  if (!(element instanceof Element)) return '';

  if (element.id) return `#${CSS.escape(element.id)}`;

  const parts = [];
  let current = element;

  while (current && current !== document.documentElement) {
    let selector = current.tagName.toLowerCase();

    if (current.id) {
      selector += `#${CSS.escape(current.id)}`;
      parts.unshift(selector);
      break;
    }

    if (current.classList.length) {
      selector += [...current.classList]
        .slice(0, 3)
        .map(name => `.${CSS.escape(name)}`)
        .join('');
    }

    const parent = current.parentElement;

    if (parent) {
      const siblings = [...parent.children].filter(
        sibling => sibling.tagName === current.tagName
      );

      if (siblings.length > 1) {
        selector += `:nth-of-type(${siblings.indexOf(current) + 1})`;
      }
    }

    parts.unshift(selector);
    current = current.parentElement;
  }

  return parts.join(' > ');
}

/* ========================================
   ELEMENT INFORMATION
======================================== */

function getElementInfo(element) {
  const rect = element.getBoundingClientRect();
  const style = getComputedStyle(element);

  return {
    tag: element.tagName.toLowerCase(),
    id: element.id || 'Nenhum',

    classes: element.classList.length
      ? [...element.classList].join(' ')
      : 'Nenhuma',

    width: Math.round(rect.width),
    height: Math.round(rect.height),
    top: Math.round(rect.top + window.scrollY),
    left: Math.round(rect.left + window.scrollX),

    display: style.display,
    position: style.position,
    color: style.color,
    background: style.backgroundColor,
    fontSize: style.fontSize,
    fontFamily: style.fontFamily,
    margin: style.margin,
    padding: style.padding,
    border: style.border
  };
}

/* ========================================
   HTML FORMATTER
======================================== */

function formatHTML(html) {
  const lines = html
    .replace(/>\s*</g, '>\n<')
    .split('\n');

  let depth = 0;

  return lines.map(line => {
    const value = line.trim();

    if (!value) return '';

    if (value.startsWith('</')) {
      depth = Math.max(0, depth - 1);
    }

    const formatted = `${'  '.repeat(depth)}${value}`;

    const openingTag = value.match(/^<([a-zA-Z][\w-]*)\b[^>]*>$/);
    const closingTag = value.startsWith('</');
    const selfClosing = value.endsWith('/>');

    if (
      openingTag &&
      !closingTag &&
      !selfClosing &&
      !VOID_ELEMENTS.has(openingTag[1].toLowerCase())
    ) {
      depth++;
    }

    return formatted;
  }).filter(Boolean).join('\n');
}

/* ========================================
   CSS INFORMATION
======================================== */

function getCSSInfo(element) {
  const rules = [];
  const checkedSheets = new Set();

  // CSS INLINE DO PRÓPRIO ELEMENTO
  if (element.style.cssText.trim()) {
    rules.push({
      selector: 'INLINE STYLE',
      css: element.style.cssText
    });
  }

  // VERIFICA SE UMA REGRA REALMENTE CORRESPONDE AO ELEMENTO
  function matchesElement(selector) {
    try {
      return element.matches(selector);
    } catch {
      return false;
    }
  }

  // PERCORRE AS REGRAS CSS
  function inspectRules(cssRules, context = []) {
    for (const rule of cssRules) {

      // Regras normais de CSS
      if (rule instanceof CSSStyleRule) {
        if (!matchesElement(rule.selectorText)) continue;

        if (rule.style.cssText.trim()) {
          rules.push({
            selector: [
              ...context,
              rule.selectorText
            ].join(' → '),
            css: rule.style.cssText
          });
        }

        continue;
      }

      // Media queries, supports, layers e outros agrupamentos
      if (rule.cssRules) {
        let nextContext = [...context];

        if (rule.conditionText) {
          nextContext.push(
            `@${rule.constructor.name.replace('CSS', '').replace('Rule', '').toLowerCase()} ${rule.conditionText}`
          );
        } else if (rule.name) {
          nextContext.push(`@layer ${rule.name}`);
        }

        inspectRules(rule.cssRules, nextContext);
      }

      // CSS importado
      if (rule.styleSheet) {
        inspectStyleSheet(rule.styleSheet, context);
      }
    }
  }

  // PERCORRE UMA STYLESHEET
  function inspectStyleSheet(sheet, context = []) {
    if (!sheet || checkedSheets.has(sheet)) return;

    checkedSheets.add(sheet);

    try {
      inspectRules(sheet.cssRules, context);
    } catch (error) {
      // Algumas stylesheets externas bloqueiam acesso via CSSOM.
    }
  }

  // ANALISA TODAS AS STYLESHEETS DA PÁGINA
  [...document.styleSheets].forEach(sheet => {
    inspectStyleSheet(sheet);
  });

  if (!rules.length) {
    return '// Nenhuma regra CSS encontrada para este elemento.';
  }

  // FORMATA O RESULTADO
  return rules.map(rule => {
    return `${rule.selector} {\n  ${rule.css
      .split(';')
      .map(property => property.trim())
      .filter(Boolean)
      .join(';\n  ')};\n}`;
  }).join('\n\n');
}

/* ========================================
   JAVASCRIPT / INTERACTIONS
======================================== */

function getJSInfo(element) {
  const lines = [];

  lines.push(`// Element: ${element.tagName.toLowerCase()}`);
  lines.push(`// Selector: ${getSelector(element)}`);
  lines.push('');

  const eventAttributes = [...element.attributes].filter(attribute =>
    attribute.name.toLowerCase().startsWith('on')
  );

  lines.push('// INLINE EVENT HANDLERS');

  if (eventAttributes.length) {
    eventAttributes.forEach(attribute => {
      lines.push(`${attribute.name}="${attribute.value}"`);
    });
  } else {
    lines.push('// Nenhum handler inline encontrado.');
  }

  lines.push('');
  lines.push('// JAVASCRIPT EVENT PROPERTIES');

  const eventNames = [
    'onclick',
    'ondblclick',
    'onmouseenter',
    'onmouseleave',
    'onmouseover',
    'onmouseout',
    'onmousedown',
    'onmouseup',
    'onkeydown',
    'onkeyup',
    'onfocus',
    'onblur',
    'oninput',
    'onchange',
    'onsubmit',
    'onload',
    'onerror'
  ];

  let foundProperties = false;

  eventNames.forEach(name => {
    const handler = element[name];

    if (typeof handler === 'function') {
      foundProperties = true;

      lines.push('');
      lines.push(`${name}:`);
      lines.push(handler.toString());
    }
  });

  if (!foundProperties) {
    lines.push('// Nenhuma propriedade de evento detectável.');
  }

  lines.push('');
  lines.push('// INTERACTION ATTRIBUTES');

  const interactionAttributes = [
    'role',
    'tabindex',
    'contenteditable',
    'draggable',
    'href',
    'target',
    'type',
    'disabled',
    'aria-label',
    'aria-expanded',
    'aria-controls'
  ];

  let foundAttributes = false;

  interactionAttributes.forEach(name => {
    if (element.hasAttribute(name)) {
      foundAttributes = true;

      lines.push(
        `${name}: ${JSON.stringify(element.getAttribute(name))}`
      );
    }
  });

  if (!foundAttributes) {
    lines.push('// Nenhum atributo de interação encontrado.');
  }

  if (element instanceof HTMLInputElement) {
    lines.push('');
    lines.push('// INPUT STATE');
    lines.push(`value: ${JSON.stringify(element.value)}`);
    lines.push(`checked: ${element.checked}`);
    lines.push(`disabled: ${element.disabled}`);
  }

  if (element instanceof HTMLButtonElement) {
    lines.push('');
    lines.push('// BUTTON STATE');
    lines.push(`disabled: ${element.disabled}`);
    lines.push(`type: ${element.type}`);
  }

  lines.push('');
  lines.push('// NOTA');
  lines.push('// Listeners registrados com addEventListener()');
  lines.push('// não podem ser inspecionados diretamente pela API DOM.');

  return lines.join('\n');
}

/* ========================================
   UI CREATION
======================================== */

function createInspectorUI() {
  const container = document.createElement('div');

  container.setAttribute(INSPECTOR_ATTR, '');
  container.id = 'eb-inspector';

  container.innerHTML = `
    <div class="eb-inspector__highlight"></div>
    <div class="eb-inspector__tooltip"></div>

    <section class="eb-inspector__panel">

      <header class="eb-inspector__header">
        <div>
          <span class="eb-inspector__eyebrow">EB / DEVELOPER TOOLS</span>
          <strong>Element Inspector</strong>
        </div>

        <button
          class="eb-inspector__close"
          type="button"
          aria-label="Fechar"
        >×</button>
      </header>

      <div class="eb-inspector__content">

        <div class="eb-inspector__empty">
          Selecione um elemento da página.
        </div>

        <div class="eb-inspector__details" hidden>

          <div class="eb-inspector__identity">
            <span class="eb-inspector__tag"></span>
            <span class="eb-inspector__id"></span>
          </div>

          <div class="eb-inspector__classes"></div>
          <div class="eb-inspector__dimensions"></div>

          <div class="eb-inspector__actions">
            <button type="button" data-copy="selector">
              Copiar seletor
            </button>

            <button type="button" data-copy="html">
              Copiar HTML
            </button>
          </div>

          <div class="eb-inspector__block">
            <span>HTML</span>
            <pre class="eb-inspector__html"></pre>
          </div>

          <div class="eb-inspector__block">
            <span>CSS</span>
            <pre class="eb-inspector__css"></pre>
          </div>

          <div class="eb-inspector__block">
            <span>JAVASCRIPT / INTERACTIONS</span>
            <pre class="eb-inspector__js"></pre>
          </div>

        </div>
      </div>

      <footer class="eb-inspector__footer">
        <span class="eb-inspector__status">Inspector pronto</span>
        <kbd>ESC</kbd>
      </footer>

    </section>
  `;
    // Libera o scroll nativo do navegador dentro do Inspector.
  container
    .querySelectorAll(
      '.eb-inspector__content, .eb-inspector__block'
    )
    .forEach(element => {
      element.setAttribute('data-lenis-prevent', '');
    });

  // Garante que os três cards sejam áreas roláveis independentes.
  container.querySelectorAll('.eb-inspector__block').forEach(card => {
    card.style.overflowY = 'auto';
    card.style.overflowX = 'auto';
    card.style.flex = '0 0 230px';
  });
  document.body.appendChild(container);

  inspectorUI = container;
  highlight = container.querySelector('.eb-inspector__highlight');
  tooltip = container.querySelector('.eb-inspector__tooltip');

  const panel = container.querySelector('.eb-inspector__panel');

  panel.style.display = 'none';

  panel.querySelector('.eb-inspector__close')
    .addEventListener('click', stopInspector);

  container.querySelectorAll('[data-copy]').forEach(button => {
    button.addEventListener('click', async () => {
      if (!selectedElement) return;

      const value = button.dataset.copy === 'html'
        ? selectedElement.outerHTML
        : getSelector(selectedElement);

      try {
        await navigator.clipboard.writeText(value);

        const originalText = button.textContent;
        button.textContent = 'Copiado!';

        setTimeout(() => {
          button.textContent = originalText;
        }, 1200);

      } catch (error) {
        console.error('Não foi possível copiar:', error);
      }
    });
  });

  return container;
}

/* ========================================
   ELEMENT DETECTION
======================================== */

function isInspectorElement(element) {
  return !element ||
    element.closest(`[${INSPECTOR_ATTR}]`) ||
    element.closest('#context-menu');
}

function isPanelTarget(target) {
  return target instanceof Element &&
    !!target.closest('#eb-inspector .eb-inspector__panel');
}

/* ========================================
   HIGHLIGHT
======================================== */

function updateHighlight(element) {
  if (!element || isInspectorElement(element)) {
    highlight.style.display = 'none';
    tooltip.style.display = 'none';
    return;
  }

  const rect = element.getBoundingClientRect();

  highlight.style.display = 'block';
  highlight.style.width = `${rect.width}px`;
  highlight.style.height = `${rect.height}px`;

  highlight.style.transform =
    `translate(${rect.left}px, ${rect.top}px)`;

  tooltip.style.display = 'block';
  tooltip.textContent = getSelector(element);

  const tooltipTop = rect.top > 36
    ? rect.top - 32
    : rect.bottom + 8;

  tooltip.style.transform =
    `translate(${Math.max(8, rect.left)}px, ${Math.max(8, tooltipTop)}px)`;
}

/* ========================================
   SHOW ELEMENT DETAILS
======================================== */

function showElementDetails(element) {
  selectedElement = element;

  const info = getElementInfo(element);
  const panel = inspectorUI.querySelector('.eb-inspector__panel');

  const panelWasHidden = panel.style.display === 'none';

  panel.style.display = 'flex';

  if (panelWasHidden) {
    playInspectorSound(inspectorSounds.open);
  }

  inspectorUI.querySelector('.eb-inspector__empty').hidden = true;
  inspectorUI.querySelector('.eb-inspector__details').hidden = false;

  inspectorUI.querySelector('.eb-inspector__tag').textContent =
    `<${info.tag}>`;

  inspectorUI.querySelector('.eb-inspector__id').textContent =
    info.id === 'Nenhum' ? '' : `#${info.id}`;

  inspectorUI.querySelector('.eb-inspector__classes').textContent =
    info.classes === 'Nenhuma'
      ? 'Sem classes'
      : `.${info.classes.split(' ').join(' .')}`;

  inspectorUI.querySelector('.eb-inspector__dimensions').textContent =
    `${info.width} × ${info.height}px · X: ${info.left}px · Y: ${info.top}px`;

  inspectorUI.querySelector('.eb-inspector__html').textContent =
    formatHTML(element.outerHTML);

  inspectorUI.querySelector('.eb-inspector__css').textContent =
    getCSSInfo(element);

  inspectorUI.querySelector('.eb-inspector__js').textContent =
    getJSInfo(element);

  // Reinicia a posição dos três cards ao selecionar outro elemento.
  inspectorUI.querySelectorAll('.eb-inspector__block').forEach(card => {
    card.scrollTop = 0;
    card.scrollLeft = 0;
  });

  inspectorUI.querySelector('.eb-inspector__content').scrollTop = 0;

  inspectorUI.querySelector('.eb-inspector__status').textContent =
    'Elemento selecionado';
}

/* ========================================
   PICKING
======================================== */

function handlePointerMove(event) {
  if (!inspectorActive) return;

  const element = document.elementFromPoint(
    event.clientX,
    event.clientY
  );

  if (isInspectorElement(element)) {
    highlight.style.display = 'none';
    tooltip.style.display = 'none';
    hoveredElement = null;
    return;
  }

  // Toca somente quando identifica um novo elemento.
  if (element !== hoveredElement) {
    hoveredElement = element;
    playInspectorSound(inspectorSounds.select);
  }

  updateHighlight(element);
}

function blockPageInteraction(event) {
  if (!inspectorActive || isPanelTarget(event.target)) return;

  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation();
}

function handlePointerDown(event) {
  if (!inspectorActive || event.button !== 0) return;
  if (isPanelTarget(event.target)) return;

  const element = document.elementFromPoint(
    event.clientX,
    event.clientY
  );

  if (isInspectorElement(element)) return;

  blockPageInteraction(event);
  showElementDetails(element);
}

function handleClick(event) {
  if (!inspectorActive || isPanelTarget(event.target)) return;

  blockPageInteraction(event);
  stopPicking();
}

function handleKeyDown(event) {
  if (event.key !== 'Escape') return;

  event.preventDefault();
  event.stopPropagation();

  stopInspector();
}

/* ========================================
   START / STOP
======================================== */

function startPicking() {
  inspectorActive = true;

  inspectorUI.classList.add('is-picking');

  inspectorUI.querySelector('.eb-inspector__status').textContent =
    'Clique em um elemento para inspecionar';

  document.addEventListener('pointermove', handlePointerMove, true);
  document.addEventListener('pointerdown', handlePointerDown, true);
  document.addEventListener('click', handleClick, true);
  document.addEventListener('contextmenu', blockPageInteraction, true);
}

function stopPicking() {
  inspectorActive = false;

  inspectorUI?.classList.remove('is-picking');

  if (highlight) highlight.style.display = 'none';
  if (tooltip) tooltip.style.display = 'none';

  document.removeEventListener('pointermove', handlePointerMove, true);
  document.removeEventListener('pointerdown', handlePointerDown, true);
  document.removeEventListener('click', handleClick, true);
  document.removeEventListener('contextmenu', blockPageInteraction, true);
}

function stopInspector() {
  const panel = inspectorUI?.querySelector(
    '.eb-inspector__panel'
  );

  const panelWasVisible =
    panel && panel.style.display !== 'none';

  if (panelWasVisible) {
    playInspectorSound(inspectorSounds.close);
  }

  stopPicking();

  document.removeEventListener('keydown', handleKeyDown, true);

  inspectorUI?.remove();

  inspectorUI = null;
  highlight = null;
  tooltip = null;
  selectedElement = null;
  hoveredElement = null;
}

export function startInspector() {
  if (inspectorUI) stopInspector();

  createInspectorUI();

  document.addEventListener('keydown', handleKeyDown, true);

  startPicking();
}