// src/core.ts
var VOID_TAGS = /* @__PURE__ */ new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "source",
  "track",
  "wbr"
]);
var SVG_NAMESPACE = "http://www.w3.org/2000/svg";
var RAW = /* @__PURE__ */ Symbol("klods.raw");
function raw(html) {
  return { [RAW]: true, html };
}
function isRaw(value) {
  return typeof value === "object" && value !== null && value[RAW] === true;
}
function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function escapeAttr(str) {
  return str.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}
function classNames(input2) {
  if (!input2) return "";
  if (typeof input2 === "string") return input2.trim();
  if (Array.isArray(input2)) return input2.filter(Boolean).join(" ").trim();
  return Object.entries(input2).filter(([, v]) => Boolean(v)).map(([k]) => k).join(" ").trim();
}
function mergeClasses(...inputs) {
  return inputs.map((c) => classNames(c)).filter(Boolean).join(" ");
}
function styleToString(style) {
  if (typeof style === "string") return style;
  return Object.entries(style).filter(([, v]) => v !== void 0 && v !== null && v !== "").map(([k, v]) => `${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}:${String(v)}`).join(";");
}
function flattenChildren(children) {
  const out = [];
  const stack2 = Array.isArray(children) ? [...children] : [children];
  while (stack2.length) {
    const next = stack2.shift();
    if (Array.isArray(next)) stack2.unshift(...next);
    else if (next !== null && next !== void 0 && next !== false && next !== true) out.push(next);
  }
  return out;
}
var KlodsNode = class _KlodsNode {
  tag;
  attrs;
  children;
  constructor(tag, attrs = {}, children = []) {
    this.tag = tag;
    this.attrs = attrs;
    if (VOID_TAGS.has(tag)) {
      this.children = [];
    } else {
      this.children = Array.isArray(children) ? children : [children];
    }
  }
  /** Render to a real DOM element. If `target` is given, append to it. */
  render(target) {
    const el2 = this.toElement(false);
    if (target) target.appendChild(el2);
    return el2;
  }
  toElement(parentInSvg) {
    const inSvg = parentInSvg || this.tag === "svg";
    const el2 = inSvg ? document.createElementNS(SVG_NAMESPACE, this.tag) : document.createElement(this.tag);
    const childrenInSvg = inSvg && this.tag !== "foreignObject";
    for (const [name, value] of Object.entries(this.attrs)) {
      if (value === void 0 || value === null || value === false) continue;
      if (name === "children") continue;
      if (name === "class") {
        const cls = classNames(value);
        if (cls) el2.setAttribute("class", cls);
        continue;
      }
      if (name === "style") {
        el2.setAttribute("style", styleToString(value));
        continue;
      }
      if (name.startsWith("on") && typeof value === "function") {
        el2.addEventListener(name.slice(2).toLowerCase(), value);
        continue;
      }
      if (value === true) {
        el2.setAttribute(name, "");
        continue;
      }
      el2.setAttribute(name, String(value));
    }
    for (const child of flattenChildren(this.children)) {
      if (child instanceof _KlodsNode) el2.appendChild(child.toElement(childrenInSvg));
      else if (typeof child === "object" && child !== null && "nodeType" in child) {
        el2.appendChild(child);
      } else if (isRaw(child)) {
        const tpl = document.createElement("template");
        tpl.innerHTML = childrenInSvg ? `<svg>${child.html}</svg>` : child.html;
        el2.append(...(childrenInSvg ? tpl.content.firstElementChild : tpl.content).childNodes);
      } else {
        el2.appendChild(document.createTextNode(String(child)));
      }
    }
    return el2;
  }
  /** Render to a string of HTML. */
  toString() {
    const parts = [`<${this.tag}`];
    for (const [name, value] of Object.entries(this.attrs)) {
      if (value === void 0 || value === null || value === false) continue;
      if (name === "children") continue;
      if (name.startsWith("on") && typeof value === "function") continue;
      if (name === "class") {
        const cls = classNames(value);
        if (cls) parts.push(` class="${escapeAttr(cls)}"`);
        continue;
      }
      if (name === "style") {
        parts.push(` style="${escapeAttr(styleToString(value))}"`);
        continue;
      }
      if (value === true) {
        parts.push(` ${name}`);
        continue;
      }
      parts.push(` ${name}="${escapeAttr(String(value))}"`);
    }
    if (VOID_TAGS.has(this.tag)) {
      parts.push(" />");
      return parts.join("");
    }
    parts.push(">");
    for (const child of flattenChildren(this.children)) {
      if (child instanceof _KlodsNode) parts.push(child.toString());
      else if (isRaw(child)) parts.push(child.html);
      else if (typeof child === "object" && child !== null && "outerHTML" in child) {
        parts.push(child.outerHTML);
      } else {
        parts.push(escapeHtml(String(child)));
      }
    }
    parts.push(`</${this.tag}>`);
    return parts.join("");
  }
};
function isPropsArg(value) {
  if (value === null || value === void 0) return false;
  if (typeof value !== "object") return false;
  if (Array.isArray(value)) return false;
  if (isRaw(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
function normalizeArgs(a2, b) {
  if (b !== void 0 || isPropsArg(a2) || a2 === null) {
    return [a2 ?? {}, b];
  }
  return [{}, a2];
}
function el(tag, a2, b) {
  const [attrs, children] = normalizeArgs(a2, b);
  return new KlodsNode(tag, attrs, children ?? []);
}
function tagBuilder(tagName) {
  const fn = (a2, b) => {
    const [attrs, children] = normalizeArgs(a2, b);
    return new KlodsNode(tagName, attrs, children ?? []);
  };
  return fn;
}
function builder(options) {
  const { tag, base, modifiers = {} } = options;
  const modifierMap = modifiers;
  const fn = (a2, b) => {
    const [props, children] = normalizeArgs(a2, b);
    const userProps = props;
    const modClasses = [];
    const passthrough = {};
    for (const [key, value] of Object.entries(userProps)) {
      const m = modifierMap[key];
      if (m !== void 0) {
        if (typeof m === "function") {
          const c = m(value);
          if (c) modClasses.push(c);
        } else if (value) {
          modClasses.push(m);
        }
      } else {
        passthrough[key] = value;
      }
    }
    const finalClass = mergeClasses(base, ...modClasses, userProps.class);
    const resolvedChildren = children !== void 0 ? children : userProps.children ?? [];
    delete passthrough.children;
    return new KlodsNode(tag, { ...passthrough, class: finalClass || void 0 }, resolvedChildren);
  };
  return fn;
}

// src/components/alert.ts
var alertBase = builder({
  tag: "div",
  base: "klods-alert",
  modifiers: {
    variant: (v) => v && v !== "default" ? `klods-alert--${v}` : void 0
  }
});
function alert(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  const merged = { role: "alert", ...props };
  return alertBase(merged, children);
}

// src/icons.ts
var SIZE_PX = { small: 12, medium: 20, large: 32 };
function makeIcon(svgInner, viewBox) {
  return function(props) {
    const { size = "medium", label: label2, class: extraClass, ...rest } = props ?? {};
    const px = SIZE_PX[size];
    const aria = label2 ? { "aria-label": label2, role: "img" } : { "aria-hidden": "true" };
    return el(
      "span",
      {
        ...rest,
        ...aria,
        class: classNames(["klods-icon", classNames(extraClass)]) || void 0
      },
      raw(
        `<svg width="${px}" height="${px}" viewBox="${viewBox}" fill="none" xmlns="http://www.w3.org/2000/svg">${svgInner}</svg>`
      )
    );
  };
}
var branchIcon = makeIcon(
  '<g stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="4" cy="3.5" r="1.75"/><circle cx="4" cy="12.5" r="1.75"/><circle cx="11" cy="4.5" r="1.75"/><path d="M4 5.25v5.5"/><path d="M11 6.25c0 2.5-7 2-7 4.5"/></g>',
  "0 0 16 16"
);
var branchPlusIcon = makeIcon(
  '<g stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="4" cy="3.5" r="1.75"/><circle cx="4" cy="12.5" r="1.75"/><circle cx="10.5" cy="4.5" r="1.75"/><path d="M4 5.25v5.5"/><path d="M10.5 6.25c0 2.5-6.5 2-6.5 4.5"/><path d="M12.5 9.5v5M10 12h5"/></g>',
  "0 0 16 16"
);
var checkCircleIcon = makeIcon(
  '<circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.5"/><path stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" d="M5 8l2 2.5 4-4"/>',
  "0 0 16 16"
);
var chevDownIcon = makeIcon(
  '<path stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M2 5l6 6 6-6"/>',
  "0 0 16 16"
);
var chevLeftIcon = makeIcon(
  '<path stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M11 2l-6 6 6 6"/>',
  "0 0 16 16"
);
var chevRightIcon = makeIcon(
  '<path stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M5 2l6 6-6 6"/>',
  "0 0 16 16"
);
var chevUpIcon = makeIcon(
  '<path stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M2 11l6-6 6 6"/>',
  "0 0 16 16"
);
var closeIcon = makeIcon(
  '<path stroke="currentColor" stroke-linecap="round" stroke-width="1.75" d="M4 4l8 8M12 4L4 12"/>',
  "0 0 16 16"
);
var copyIcon = makeIcon(
  '<rect x="5" y="5" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1.5"/><path stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="M11 5V3.5A1.5 1.5 0 009.5 2h-6A1.5 1.5 0 002 3.5v6A1.5 1.5 0 003.5 11H5"/>',
  "0 0 16 16"
);
var dangerCircleIcon = makeIcon(
  '<circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.5"/><path stroke="currentColor" stroke-width="1.5" stroke-linecap="round" d="M5.5 5.5l5 5M10.5 5.5l-5 5"/>',
  "0 0 16 16"
);
var downloadIcon = makeIcon(
  '<g stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v8.5"/><path d="M4.75 7.25L8 10.5l3.25-3.25"/><path d="M2.5 10.5v3h11v-3"/></g>',
  "0 0 16 16"
);
var editIcon = makeIcon(
  '<path stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="M11.3 2a2 2 0 112.8 2.8L5 13.8l-3.5 1 1-3.5L11.3 2z"/>',
  "0 0 16 16"
);
var externalLinkIcon = makeIcon(
  '<path stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="M9 3h4v4M13 3L7 9"/><path stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="M6 4H4a1 1 0 00-1 1v7a1 1 0 001 1h7a1 1 0 001-1v-2"/>',
  "0 0 16 16"
);
var eyeIcon = makeIcon(
  '<path stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z"/><circle cx="8" cy="8" r="2" stroke="currentColor" stroke-width="1.5"/>',
  "0 0 16 16"
);
var eyeOffIcon = makeIcon(
  '<path stroke="currentColor" stroke-width="1.5" stroke-linecap="round" d="M2 2l12 12"/><path stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="M4 5.3C2.4 6.5 1 8 1 8s2.5 5 7 5c1.4 0 2.7-.4 3.8-1M9 3.3C11.6 4 14.2 6.2 15 8a12 12 0 01-2 2.7"/><path stroke="currentColor" stroke-width="1.5" stroke-linecap="round" d="M9.8 9.8A2 2 0 016.2 6.2"/>',
  "0 0 16 16"
);
var fetchIcon = makeIcon(
  '<g stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v7.5" stroke-dasharray="1.6 1.6"/><path d="M5 8.5l3 3 3-3"/><path d="M3 14h10"/></g>',
  "0 0 16 16"
);
var folderIcon = makeIcon(
  '<g stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4.25c0-.55.45-1 1-1h3.25L7.75 5H13c.55 0 1 .45 1 1v6.75c0 .55-.45 1-1 1H3c-.55 0-1-.45-1-1z"/></g>',
  "0 0 16 16"
);
var homeIcon = makeIcon(
  '<path stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="M1.75 7.75L8 2.25l6.25 5.5M3.5 6.5v7h3.25v-3.75h2.5v3.75h3.25v-7"/>',
  "0 0 16 16"
);
var infoCircleIcon = makeIcon(
  '<circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.5"/><path stroke="currentColor" stroke-width="1" stroke-linecap="round" d="M8 7.5v3.5"/><circle cx="8" cy="5.5" r="0.75" fill="currentColor"/>',
  "0 0 16 16"
);
var menuIcon = makeIcon(
  '<rect y="3" width="20" height="2" rx="1" fill="currentColor"/><rect y="9" width="20" height="2" rx="1" fill="currentColor"/><rect y="15" width="20" height="2" rx="1" fill="currentColor"/>',
  "0 0 20 20"
);
var moreIcon = makeIcon(
  '<g fill="currentColor"><circle cx="3" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="13" cy="8" r="1.5"/></g>',
  "0 0 16 16"
);
var plusIcon = makeIcon(
  '<path stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M8 3v10M3 8h10"/>',
  "0 0 16 16"
);
var searchIcon = makeIcon(
  '<circle cx="7" cy="7" r="4.5" stroke="currentColor" stroke-width="1.5"/><path stroke="currentColor" stroke-width="1.75" stroke-linecap="round" d="M10.5 10.5L14 14"/>',
  "0 0 16 16"
);
var trashIcon = makeIcon(
  '<path stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="M2 5h12M6 5V4a1 1 0 011-1h2a1 1 0 011 1v1"/><path stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="M4.5 5l.7 7.5a1 1 0 001 .9h3.6a1 1 0 001-.9L11.5 5"/>',
  "0 0 16 16"
);
var uploadIcon = makeIcon(
  '<g stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 10.5V2"/><path d="M4.75 5.25L8 2l3.25 3.25"/><path d="M2.5 10.5v3h11v-3"/></g>',
  "0 0 16 16"
);
var userIcon = makeIcon(
  '<circle cx="8" cy="6" r="2.5" stroke="currentColor" stroke-width="1.5"/><path stroke="currentColor" stroke-width="1.5" stroke-linecap="round" d="M2.5 14c0-2.8 2.5-5 5.5-5s5.5 2.2 5.5 5"/>',
  "0 0 16 16"
);
var warningIcon = makeIcon(
  '<path stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M8 2L1.5 13.5h13L8 2z"/><path stroke="currentColor" stroke-width="1" stroke-linecap="round" d="M8 7v3"/><circle cx="8" cy="12" r="0.75" fill="currentColor"/>',
  "0 0 16 16"
);

// src/components/chart-color.ts
function chartColor(color) {
  return color === void 0 ? void 0 : `klods-chart-color-${color}`;
}
function chartColorAt(place2) {
  return place2 < 7 ? place2 + 1 : "rest";
}

// src/components/avatar.ts
function avatar(props) {
  const { src, emoji, name, color, size = "medium", class: extraClass, ...rest } = props ?? {};
  const hasEmoji = !src && !!emoji;
  const hasInitials = !src && !emoji && !!name;
  const cls = mergeClasses(
    "klods-avatar",
    size !== "medium" ? `klods-avatar--${size}` : void 0,
    hasInitials ? "klods-avatar--initials" : void 0,
    hasEmoji ? "klods-avatar--emoji" : void 0,
    color !== void 0 ? "klods-avatar--tinted" : void 0,
    chartColor(color),
    extraClass
  );
  let content2;
  if (src) {
    content2 = el("img", { src, alt: name ?? "", class: "klods-avatar__img" });
  } else if (emoji) {
    content2 = el("span", { "aria-hidden": "true" }, emoji);
  } else if (name) {
    const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
    content2 = el("span", { "aria-hidden": "true" }, initials);
  } else {
    content2 = userIcon({ size });
  }
  return el(
    "span",
    {
      ...rest,
      class: cls,
      ...!src && name ? { role: "img", "aria-label": name } : {}
    },
    content2
  );
}

// src/components/badge.ts
var badge = builder({
  tag: "span",
  base: "klods-badge",
  modifiers: {
    variant: (v) => v && v !== "default" ? `klods-badge--${v}` : void 0,
    outline: (v) => v ? "klods-badge--outline" : void 0,
    truncate: (v) => v ? "klods-badge--truncate" : void 0
  }
});

// src/components/bar.ts
function percent(value, max) {
  const share = max > 0 ? Math.min(Math.max(value / max, 0), 1) || 0 : 0;
  return `${Number((share * 100).toFixed(2))}%`;
}
function bar(props) {
  const { value, max = 1, color, mark: mark2, class: extraClass, ...rest } = props;
  return el(
    "svg",
    {
      "aria-hidden": "true",
      ...rest,
      class: mergeClasses("klods-bar", chartColor(color), extraClass)
    },
    [
      el("rect", { class: "klods-bar__track", width: "100%", height: "100%" }),
      el("rect", { class: "klods-bar__fill", width: percent(value, max), height: "100%" }),
      mark2 !== void 0 ? el("rect", { class: "klods-bar__mark", x: percent(mark2, max), y: "-25%", width: "2", height: "150%" }) : void 0
    ]
  );
}
function barList(props) {
  const { items, max, color, class: extraClass, ...rest } = props;
  const scale = max ?? Math.max(0, ...items.flatMap((item) => [item.value, item.mark ?? 0]).filter(Number.isFinite));
  const rows = items.map((item) => {
    const { label: label2, value, amount = value, note, href, color: ownColor, mark: mark2, class: itemClass, ...itemRest } = item;
    const link2 = href !== void 0;
    return el("li", { ...link2 ? {} : itemRest, class: mergeClasses(itemClass) || void 0 }, [
      el(link2 ? "a" : "div", { ...link2 ? { href, ...itemRest } : {}, class: "klods-bar-list__row" }, [
        el("span", { class: "klods-bar-list__label" }, [
          el("span", { class: "klods-bar-list__name" }, label2),
          note !== void 0 ? el("span", { class: "klods-bar-list__note" }, note) : void 0
        ]),
        el("span", { class: "klods-bar-list__amount" }, amount),
        bar({ value, max: scale, color: ownColor, mark: mark2 })
      ])
    ]);
  });
  return el(
    "ul",
    { ...rest, class: mergeClasses("klods-bar-list", chartColor(color), extraClass) },
    rows
  );
}

// src/layout.ts
var page = builder({
  tag: "div",
  base: "klods-page",
  modifiers: {
    sidebar: "klods-page--with-sidebar",
    sidebarPosition: (v) => v === "trailing" ? "klods-page--sidebar-trailing" : void 0,
    stickyHeader: "klods-page--sticky-header"
  }
});
var header = builder({ tag: "header", base: "klods-header" });
var sidebar = builder({ tag: "aside", base: "klods-sidebar" });
var content = builder({
  tag: "main",
  base: "klods-content",
  modifiers: { narrow: "klods-content--narrow" }
});
var footer = builder({ tag: "footer", base: "klods-footer" });
var section = builder({ tag: "section", base: "klods-section" });
var gapModifier = (prefix) => (v) => v === void 0 ? void 0 : `${prefix}--gap-${v}`;
var stack = builder({
  tag: "div",
  base: "klods-stack",
  modifiers: { gap: gapModifier("klods-stack"), narrow: "klods-stack--narrow" }
});
var cluster = builder({
  tag: "div",
  base: "klods-cluster",
  modifiers: { gap: gapModifier("klods-cluster") }
});
var row = builder({
  tag: "div",
  base: "klods-row",
  modifiers: { gap: gapModifier("klods-row"), inline: "klods-row--inline" }
});
var grid = builder({
  tag: "div",
  base: "klods-grid",
  modifiers: {
    gap: gapModifier("klods-grid"),
    cols: (v) => v === void 0 ? void 0 : `klods-grid--cols-${v}`,
    fit: "klods-grid--fit"
  }
});
var center = builder({ tag: "div", base: "klods-center" });
var spread = builder({ tag: "div", base: "klods-spread" });
function text(value) {
  return new KlodsNode("span", {}, [String(value)]);
}
function sidebarToggle(attrs) {
  return el("button", {
    type: "button",
    "aria-label": "Toggle sidebar",
    class: "klods-sidebar-toggle",
    ...attrs ?? {}
  });
}
var sidebarOpeners = /* @__PURE__ */ new WeakMap();
function setSidebarOpen(pageEl, open, { moveFocus: moveFocus2 = true } = {}) {
  const sidebarEl = pageEl.querySelector(":scope > .klods-sidebar");
  const opener = sidebarOpeners.get(pageEl);
  const focused = document.activeElement;
  const focusInside = focused === document.body || sidebarEl?.contains(focused);
  pageEl.toggleAttribute("data-sidebar-open", open);
  if (opener?.hasAttribute("aria-expanded")) opener.setAttribute("aria-expanded", String(open));
  if (!moveFocus2) return;
  if (open && sidebarEl && opener?.closest(".klods-bottom-nav")) {
    if (!sidebarEl.hasAttribute("tabindex")) sidebarEl.tabIndex = -1;
    sidebarEl.focus({ preventScroll: true });
  } else if (!open && focusInside) {
    opener?.focus({ preventScroll: true });
  }
}
var escapeWired = false;
function closeSidebarsWithEscape() {
  if (escapeWired) return;
  escapeWired = true;
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.defaultPrevented || document.querySelector("dialog[open]")) return;
    for (const pageEl of document.querySelectorAll(".klods-page[data-sidebar-open]")) {
      setSidebarOpen(pageEl, false);
    }
  });
}
function toggleSidebar(targetEl) {
  const pageEl = targetEl.closest(".klods-page");
  if (!pageEl) return;
  if (!pageEl.hasAttribute("data-sidebar-wired")) {
    pageEl.setAttribute("data-sidebar-wired", "");
    const sidebarEl = pageEl.querySelector(":scope > .klods-sidebar");
    if (sidebarEl) {
      sidebarEl.addEventListener("click", (e) => e.stopPropagation());
      sidebarEl.addEventListener("click", (e) => {
        if (e.target.closest("a")) setSidebarOpen(pageEl, false, { moveFocus: false });
      });
    }
    pageEl.addEventListener("click", (e) => {
      if (!pageEl.hasAttribute("data-sidebar-open")) return;
      const headerEl = pageEl.querySelector(":scope > .klods-header");
      if (headerEl?.contains(e.target)) return;
      const opener = sidebarOpeners.get(pageEl);
      if (opener !== pageEl && opener?.contains(e.target)) return;
      setSidebarOpen(pageEl, false);
    });
    closeSidebarsWithEscape();
  }
  const open = !pageEl.hasAttribute("data-sidebar-open");
  if (open && targetEl.closest(".klods-bottom-nav")) {
    const sidebarEl = pageEl.querySelector(":scope > .klods-sidebar");
    if (!sidebarEl || getComputedStyle(sidebarEl).position === "static") return;
  }
  if (open) sidebarOpeners.set(pageEl, targetEl);
  setSidebarOpen(pageEl, open);
}

// src/components/_utils.ts
function slugId(prefix, text2) {
  const safe = text2 ?? "";
  const slug = safe.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
  if (slug) return `${prefix}-${slug}`;
  let h = 5381;
  for (let i = 0; i < safe.length; i++) h = (h << 5) + h + safe.charCodeAt(i) | 0;
  return `${prefix}-${(h >>> 0).toString(36)}`;
}
function withAriaCurrent(props) {
  if (!props.active) return props;
  const section2 = typeof props.href === "string" && /^#./.test(props.href);
  return { "aria-current": section2 ? "location" : "page", ...props };
}

// src/components/bottom-nav.ts
function bottomNav(a2, b) {
  const [{ class: extraClass, ...rest }, children] = normalizeArgs(a2, b);
  return el(
    "nav",
    { "aria-label": "Main pages", ...rest, class: mergeClasses("klods-bottom-nav", extraClass) },
    children
  );
}
function bottomNavItem(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  const { icon, active, class: extraClass, ...rest } = withAriaCurrent(props);
  const button2 = rest.href === void 0;
  return el(
    button2 ? "button" : "a",
    {
      ...button2 ? { type: "button" } : {},
      ...rest,
      class: mergeClasses(
        "klods-bottom-nav__item",
        active ? "klods-bottom-nav__item--active" : void 0,
        extraClass
      )
    },
    [
      icon !== void 0 ? el("span", { class: "klods-bottom-nav__icon" }, icon) : void 0,
      el("span", { class: "klods-bottom-nav__label" }, children)
    ]
  );
}
function bottomNavMore(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  const text2 = children ?? "More";
  return bottomNavItem(
    {
      icon: moreIcon(),
      "aria-label": children === void 0 ? "More pages" : void 0,
      // The page itself is in the sidebar, so this is only the way to it
      "aria-current": props.active ? "true" : void 0,
      "aria-expanded": props.onClick ? void 0 : "false",
      onClick: (event) => toggleSidebar(event.currentTarget),
      ...props
    },
    text2
  );
}

// src/components/box.ts
var box = builder({ tag: "div", base: "klods-box" });

// src/components/breadcrumb.ts
function crumb(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  const { href, ...rest } = props ?? {};
  return el("li", { "data-crumb-href": href, ...rest }, children);
}
function breadcrumbs(crumbs, attrs) {
  const items = crumbs.map((crumbNode, i) => {
    const isLast = i === crumbs.length - 1;
    const href = crumbNode.attrs["data-crumb-href"];
    const {
      "data-crumb-href": _href,
      class: extraClass2,
      ...restAttrs2
    } = crumbNode.attrs;
    const content2 = href && !isLast ? [el("a", { href, class: "klods-breadcrumb__link" }, crumbNode.children)] : crumbNode.children;
    return new KlodsNode(
      "li",
      {
        ...restAttrs2,
        class: classNames(["klods-breadcrumb__item", classNames(extraClass2)]) || void 0,
        ...isLast ? { "aria-current": "page" } : {}
      },
      content2
    );
  });
  const { class: extraClass, "aria-label": ariaLabel, ...restAttrs } = attrs ?? {};
  return el(
    "nav",
    {
      ...restAttrs,
      "aria-label": ariaLabel ?? "Breadcrumb",
      class: classNames(extraClass) || void 0
    },
    el("ol", { class: "klods-breadcrumb__list" }, items)
  );
}

// src/components/button.ts
var buttonModifiers = {
  variant: (v) => v === "ghost-danger" ? "klods-button--ghost klods-button--danger" : v && v !== "default" ? `klods-button--${v}` : void 0,
  size: (s) => s === "small" ? "klods-button--sm" : s === "large" ? "klods-button--lg" : void 0
};
var buttonBase = builder({ tag: "button", base: "klods-button", modifiers: buttonModifiers });
var linkBase = builder({ tag: "a", base: "klods-button", modifiers: buttonModifiers });
function button(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  if (props.href) {
    return linkBase(props, children);
  }
  return buttonBase({ type: "button", ...props }, children);
}

// src/components/card.ts
var card = builder({
  tag: "div",
  base: "klods-card",
  modifiers: { elevated: "klods-card--elevated", clickable: "klods-card--clickable" }
});
var cardTitle = builder({ tag: "h3", base: "klods-card__title" });
var cardBody = builder({ tag: "div", base: "klods-card__body" });
var cardFooter = builder({ tag: "div", base: "klods-card__footer" });
var cardLinkAnchor = builder({ tag: "a", base: "klods-card__link" });
var cardLinkButton = builder({ tag: "button", base: "klods-card__link" });
function cardLink(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  if (props.href) {
    return cardLinkAnchor(props, children);
  }
  return cardLinkButton({ type: "button", ...props }, children);
}

// src/components/chart-list.ts
function chartList(props) {
  const { items, class: extraClass, ...rest } = props;
  const rows = items.map((item, i) => {
    const { label: label2, value, amount = value, note, href, color = chartColorAt(i), class: itemClass, ...itemRest } = item;
    const link2 = href !== void 0;
    return el("li", { ...link2 ? {} : itemRest, class: mergeClasses(itemClass) || void 0 }, [
      el(link2 ? "a" : "div", { ...link2 ? { href, ...itemRest } : {}, class: "klods-chart-list__row" }, [
        el("span", { class: mergeClasses("klods-chart-list__key", chartColor(color)) }),
        el("span", { class: "klods-chart-list__label" }, [
          el("span", { class: "klods-chart-list__name" }, label2),
          note !== void 0 ? el("span", { class: "klods-chart-list__note" }, note) : void 0
        ]),
        el("span", { class: "klods-chart-list__amount" }, amount)
      ])
    ]);
  });
  return el("ul", { ...rest, class: mergeClasses("klods-chart-list", extraClass) }, rows);
}
var chartPair = builder({ tag: "div", base: "klods-chart-pair" });

// src/components/chat.ts
var withClass = (base, { class: extraClass, ...rest }) => ({
  ...rest,
  class: mergeClasses(base, extraClass)
});
function chat(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  return el("ol", { role: "list", ...withClass("klods-chat", props) }, children);
}
function chatBubble(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  const {
    you = false,
    name = you ? "You" : void 0,
    nameHidden = you,
    avatar: avatar2,
    footer: footer2,
    color,
    class: extraClass,
    ...rest
  } = props;
  return el(
    "li",
    {
      ...rest,
      class: mergeClasses(
        "klods-chat__line",
        you ? "klods-chat__line--you" : void 0,
        color !== void 0 ? "klods-chat__line--tinted" : void 0,
        chartColor(color),
        extraClass
      )
    },
    [
      name ? el("div", { class: nameHidden ? "klods-sr-only" : "klods-chat__name" }, name) : void 0,
      avatar2 ? el("div", { class: "klods-chat__avatar", "aria-hidden": name ? "true" : void 0 }, avatar2) : void 0,
      el("div", { class: "klods-chat__bubble" }, children),
      footer2 ? el("div", { class: "klods-chat__footer" }, footer2) : void 0
    ]
  );
}
function chatNote(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  return el("li", withClass("klods-chat__note", props), children);
}
function typingDots(props) {
  const { label: label2 = "Typing\u2026", ...rest } = props ?? {};
  return el("span", withClass("klods-typing-dots", rest), [
    el("span", { class: "klods-sr-only" }, label2),
    ...[1, 2, 3].map(() => el("span", { class: "klods-typing-dots__dot", "aria-hidden": "true" }))
  ]);
}

// src/components/code.ts
function codeBlock(a2, b) {
  const [{ class: extraClass, ...attrs }, content2] = normalizeArgs(a2, b);
  return el(
    "pre",
    { ...attrs, class: classNames(["klods-pre", classNames(extraClass)]) || void 0 },
    el("code", {}, content2)
  );
}
function inlineCode(a2, b) {
  const [{ class: extraClass, ...attrs }, content2] = normalizeArgs(a2, b);
  return el(
    "code",
    { ...attrs, class: classNames(["klods-code", classNames(extraClass)]) || void 0 },
    content2
  );
}
var kbd = builder({ tag: "kbd", base: "klods-kbd" });
var samp = builder({ tag: "samp", base: "klods-samp" });
var varEl = builder({ tag: "var", base: "klods-var" });

// src/components/chart.ts
var isNumber = (value) => typeof value === "number" && Number.isFinite(value);
var valuesOf = (value) => Array.isArray(value) ? value : [value];
var lastNumber = (values) => values.map(isNumber).lastIndexOf(true);
var short = (n) => Number(n.toFixed(2));
var percent2 = (n) => `${short(n)}%`;
function scaleFor(values, { min = 0, max = 0 } = {}) {
  const numbers = values.filter(isNumber);
  const lowest = Math.min(min, ...numbers);
  const highest = Math.max(max === 0 ? min : max, ...numbers);
  const down = (value, flat = 100) => highest === lowest ? flat : 100 * (highest - value) / (highest - lowest);
  return { lowest, highest, down };
}
var GAPS = 5;
var NEARLY = 1e-9;
function ticksBetween(lowest, highest, wholeNumbers) {
  if (highest === lowest) return [lowest];
  const size = (highest - lowest) / GAPS;
  const tens = 10 ** Math.floor(Math.log10(size));
  const round = [1, 2, 5, 10].map((times) => times * tens).find((step3) => step3 >= size * (1 - NEARLY)) ?? 10 * tens;
  const step2 = wholeNumbers ? Math.max(1, round) : round;
  const first = Math.ceil(lowest / step2 - NEARLY);
  const last = Math.floor(highest / step2 + NEARLY);
  return Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step2).toPrecision(12)));
}
function curve(points) {
  const changes = points.slice(1).map(([, y], i) => y - points[i][1]);
  const slopes = points.map((_, i) => {
    const before = changes[i - 1];
    const after = changes[i];
    if (before === void 0 || after === void 0) return before ?? after ?? 0;
    return before * after > 0 ? 2 * before * after / (before + after) : 0;
  });
  return points.map(([x, y], i) => {
    if (i === 0) return `M ${short(x)} ${short(y)}`;
    const [fromX, fromY] = points[i - 1];
    const third = (x - fromX) / 3;
    return `C ${short(fromX + third)} ${short(fromY + slopes[i - 1] / 3)} ${short(x - third)} ${short(y - slopes[i] / 3)} ${short(x)} ${short(y)}`;
  }).join(" ");
}
function steps(points) {
  return points.map(([x, y], i) => i === 0 ? `M ${short(x)} ${short(y)}` : `H ${short(x)} V ${short(y)}`).join(" ");
}
function linePath(points, draw = curve) {
  const pieces = [[]];
  for (const point2 of points) {
    if (point2) pieces[pieces.length - 1].push(point2);
    else pieces.push([]);
  }
  return pieces.filter((piece) => piece.length > 0).map((piece) => piece.length === 1 ? `${draw(piece)} h 0` : draw(piece)).join(" ");
}
function splitAt(height, above, below) {
  const part = (y, tall, child) => el(
    "svg",
    { x: -50, y, width: 200, height: tall, viewBox: `-50 ${y} 200 ${tall}`, preserveAspectRatio: "none" },
    child
  );
  const cut = short(height);
  return [part(-50, short(cut + 50), above), part(cut, short(150 - cut), below)];
}
var lengthOf = (label2) => [...String(label2 ?? "")].length;
function shortening(label2, longest) {
  const letters = [...String(label2)];
  if (letters.length < 2 || !letters.every((letter) => /\p{L}|\p{M}/u.test(letter))) return label2;
  const kind = longest > 6 ? "klods-chart__rest--long" : longest > 4 ? "klods-chart__rest--medium" : void 0;
  return [letters[0], el("span", { class: mergeClasses("klods-chart__rest", kind) }, letters.slice(1).join(""))];
}
function wordsFor(item, series, format) {
  const { label: label2, name = label2, value } = item;
  const amount = item.amount ?? valuesOf(value).map((one, i) => isNumber(one) ? [series?.[i]?.label, format(one)].filter(Boolean).join(" ") : void 0).filter((words) => words !== void 0).join(", ");
  return [name, amount].filter((words) => words !== void 0 && words !== "").join(": ");
}
var countOf = (items, series) => Math.max(1, series?.length ?? 0, ...items.map(({ value }) => valuesOf(value).length));
var seriesColor = (series, place2) => series?.[place2]?.color ?? chartColorAt(place2);
function chartFrame(frame) {
  const { items, series, scale, label: label2, format = String, axis = true, behind, shapes, swatch, onlyEnds, attrs } = frame;
  const { lowest, highest, down } = scale;
  const numbers = items.flatMap(({ value }) => valuesOf(value)).filter(isNumber);
  const ticks = axis ? ticksBetween(lowest, highest, numbers.every(Number.isInteger)) : [];
  const line = (value, kind) => el("path", { class: mergeClasses("klods-chart__line", kind), d: `M 0 ${short(down(value))} H 100` });
  const longest = Math.max(0, ...items.map((item) => lengthOf(item.label)));
  const rows = items.map((item, i) => {
    const {
      label: itemLabel,
      name: _name,
      value: _value,
      amount: _amount,
      color: _color,
      note,
      href,
      current,
      class: itemClass,
      ...itemRest
    } = item;
    const link2 = href !== void 0;
    const across = (i + 0.5) / items.length;
    const side = across < 1 / 3 ? "start" : across > 2 / 3 ? "end" : void 0;
    return el("li", { ...link2 ? {} : itemRest, class: mergeClasses(itemClass) || void 0 }, [
      el(
        link2 ? "a" : "div",
        {
          ...link2 ? { href, ...itemRest } : {},
          class: "klods-chart__item",
          "aria-current": current ? "true" : void 0
        },
        [
          el("svg", { class: "klods-chart__shapes", "aria-hidden": "true" }, shapes(item, i)),
          el(
            "span",
            { class: mergeClasses("klods-chart__words", side && `klods-chart__words--${side}`) },
            wordsFor(item, series, format)
          ),
          !onlyEnds && (itemLabel !== void 0 || note !== void 0) ? el("span", { class: "klods-chart__label", "aria-hidden": "true" }, [
            itemLabel !== void 0 ? el("span", { class: "klods-chart__name" }, shortening(itemLabel, longest)) : void 0,
            note !== void 0 ? el("span", { class: "klods-chart__note" }, note) : void 0
          ]) : void 0
        ]
      )
    ]);
  });
  const legend2 = series?.flatMap(
    ({ label: name }, i) => name ? [el("li", [el("svg", { class: "klods-chart__key", "aria-hidden": "true" }, swatch(i)), name])] : []
  );
  const ends = onlyEnds ? [items[0], items.length > 1 ? items[items.length - 1] : void 0] : [];
  return el("div", attrs, [
    legend2?.length ? el("ul", { class: "klods-chart__legend" }, legend2) : void 0,
    axis ? el("div", { class: "klods-chart__axis", "aria-hidden": "true" }, [
      // As wide as the longest amount, thanks to these, which aren't shown
      ticks.map((tick) => el("span", format(tick))),
      el(
        "svg",
        ticks.map((tick) => el("text", { x: "100%", y: percent2(down(tick)), dy: "0.35em" }, format(tick)))
      )
    ]) : void 0,
    el("div", { class: "klods-chart__plot" }, [
      el(
        "svg",
        { class: "klods-chart__lines", viewBox: "0 0 100 100", preserveAspectRatio: "none", "aria-hidden": "true" },
        [
          ticks.filter((tick) => tick !== 0).map((tick) => line(tick)),
          lowest <= 0 && highest >= 0 ? line(0, "klods-chart__line--zero") : void 0,
          behind
        ]
      ),
      el("ul", { class: "klods-chart__items", "aria-label": label2 }, rows),
      ends[0]?.label !== void 0 || ends[1]?.label !== void 0 ? el(
        "div",
        { class: "klods-chart__ends", "aria-hidden": "true" },
        ends.map((end) => end && el("span", end.label ?? ""))
      ) : void 0
    ])
  ]);
}
var dot = (height, color, kind) => el("circle", {
  class: mergeClasses("klods-line-chart__dot", kind, chartColor(color)),
  cx: "50%",
  cy: percent2(height),
  r: 5
});

// src/components/column-chart.ts
var SPACE = 12;
var GAP = 6;
var SHORTEST = 1.5;
function columnChart(props) {
  const { items, series, color = 1, max, label: label2, format, axis, class: extraClass, ...rest } = props;
  const scale = scaleFor(
    items.flatMap(({ value }) => valuesOf(value)),
    { max }
  );
  const zero = scale.down(0);
  const count = countOf(items, series);
  const room = 100 - 2 * SPACE;
  const gap = Math.min(GAP, room / (3 * count));
  const width = (room - gap * (count - 1)) / count;
  const colorOf = (place2) => count > 1 ? seriesColor(series, place2) : series?.[0]?.color ?? color;
  return chartFrame({
    items,
    series,
    scale,
    label: label2,
    format,
    axis,
    attrs: { ...rest, class: mergeClasses("klods-chart klods-column-chart", extraClass) },
    shapes: (item) => valuesOf(item.value).map((value, i) => {
      if (!isNumber(value) || value === 0) return void 0;
      const height = Math.max(Math.abs(scale.down(value) - zero), SHORTEST);
      return el("rect", {
        class: mergeClasses(
          "klods-column-chart__column",
          value < 0 ? "klods-column-chart__column--below" : void 0,
          chartColor(item.color ?? colorOf(i))
        ),
        x: `${short(SPACE + i * (width + gap))}%`,
        y: `${short(value < 0 ? zero : zero - height)}%`,
        width: `${short(width)}%`,
        height: `${short(height)}%`
      });
    }),
    swatch: (place2) => el("rect", {
      class: mergeClasses("klods-chart__swatch", chartColor(colorOf(place2))),
      width: "100%",
      height: "100%"
    })
  });
}

// src/components/copy-button.ts
var SAYS_SO_FOR = 2e3;
var timers = /* @__PURE__ */ new WeakMap();
function selectAll(target) {
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
    target.focus();
    target.select();
  } else {
    getSelection()?.selectAllChildren(target);
  }
}
function copySelected() {
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  }
}
function copyFromField(text2, buttonEl) {
  const field2 = document.createElement("textarea");
  field2.value = text2;
  field2.readOnly = true;
  field2.className = "klods-sr-only";
  buttonEl.after(field2);
  field2.select();
  const copied = copySelected();
  field2.remove();
  buttonEl.focus();
  return copied;
}
function announce(buttonEl, words) {
  const place2 = buttonEl.closest("dialog") ?? document.body;
  let status2 = place2.querySelector(":scope > [data-copy-status]");
  if (!status2) {
    status2 = document.createElement("div");
    status2.className = "klods-sr-only";
    status2.setAttribute("role", "status");
    status2.setAttribute("data-copy-status", "");
    place2.append(status2);
  }
  const statusEl = status2;
  statusEl.textContent = "";
  setTimeout(() => statusEl.textContent = words, 100);
}
async function copyText(buttonEl) {
  const from = buttonEl.getAttribute("data-copy-from");
  const source2 = from === null ? null : document.getElementById(from);
  const text2 = source2 instanceof HTMLInputElement || source2 instanceof HTMLTextAreaElement ? source2.value : source2?.textContent ?? buttonEl.getAttribute("data-copy-text");
  if (text2 === null) return false;
  let copied = false;
  try {
    await navigator.clipboard.writeText(text2);
    copied = true;
  } catch {
    if (source2) {
      selectAll(source2);
      copied = copySelected();
      if (copied) {
        getSelection()?.removeAllRanges();
        buttonEl.focus();
      }
    } else {
      copied = copyFromField(text2, buttonEl);
    }
  }
  const state = copied ? "copied" : "failed";
  buttonEl.setAttribute("data-copy-state", state);
  announce(buttonEl, buttonEl.querySelector(`.klods-copy-button__${state}`)?.textContent ?? "");
  clearTimeout(timers.get(buttonEl));
  timers.set(
    buttonEl,
    setTimeout(() => buttonEl.removeAttribute("data-copy-state"), SAYS_SO_FOR)
  );
  return copied;
}
function copyButton(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  const {
    text: text2,
    from,
    iconOnly,
    copiedLabel = "Copied",
    failedLabel = from === void 0 ? "Couldn't copy" : "Selected, now copy it",
    class: extraClass,
    onClick,
    ...rest
  } = props;
  return button(
    {
      ...iconOnly ? { "aria-label": "Copy" } : {},
      ...rest,
      "data-copy-text": text2,
      "data-copy-from": from,
      class: mergeClasses(
        "klods-copy-button",
        iconOnly ? "klods-copy-button--icon" : void 0,
        extraClass
      ),
      onClick: (event) => {
        if (typeof onClick === "function") onClick(event);
        void copyText(event.currentTarget);
      }
    },
    [
      el("span", { class: "klods-copy-button__label" }, children ?? (iconOnly ? copyIcon() : "Copy")),
      // Not part of the button's name, as copyText says them
      el(
        "span",
        { class: "klods-copy-button__copied", "aria-hidden": "true" },
        iconOnly ? el("span", { class: "klods-sr-only" }, copiedLabel) : copiedLabel
      ),
      el("span", { class: "klods-copy-button__failed", "aria-hidden": "true" }, failedLabel)
    ]
  );
}

// src/components/details.ts
var details = builder({
  tag: "details",
  base: "klods-details",
  modifiers: {
    variant: (v) => v && v !== "default" ? `klods-details--${v}` : void 0
  }
});
var summary = tagBuilder("summary");

// src/components/dl.ts
var dl = builder({
  tag: "dl",
  base: "klods-dl",
  modifiers: { inline: "klods-dl--inline" }
});
var dt = builder({ tag: "dt", base: "klods-dt" });
var dd = builder({ tag: "dd", base: "klods-dd" });

// src/components/donut.ts
var CENTER = 100;
var RADIUS = 84;
var GAP2 = 4e-3;
var LEAST_ROOM = 6e-3;
function point(turn) {
  const angle = turn * 2 * Math.PI;
  return [CENTER + RADIUS * Math.sin(angle), CENTER - RADIUS * Math.cos(angle)].map((n) => Number(n.toFixed(3))).join(" ");
}
var arc = (to, long) => `A ${RADIUS} ${RADIUS} 0 ${long ? 1 : 0} 1 ${point(to)}`;
var WHOLE = `M ${point(0)} ${arc(0.5, false)} ${arc(1, false)}`;
function roomFor(sizes) {
  const drawn = sizes.filter((size) => size > 0);
  const least = Math.min(LEAST_ROOM, 1 / drawn.length);
  const rooms = sizes.map(() => 0);
  let sizeLeft = drawn.reduce((sum, size) => sum + size, 0);
  let roomLeft = 1;
  const order = sizes.map((_, i) => i).sort((a2, b) => sizes[a2] - sizes[b]);
  for (const i of order) {
    const size = sizes[i];
    if (size === 0) continue;
    const room = Math.max(least, roomLeft * size / sizeLeft);
    rooms[i] = room;
    roomLeft -= room;
    sizeLeft -= size;
  }
  return rooms;
}
function slicePath(from, room) {
  if (room === 1) return WHOLE;
  const length = Math.max(room - GAP2, room / 3);
  return `M ${point(from)} ${arc(from + length, length > 0.5)}`;
}
var shareText = (share) => share < 0.01 ? "<1%" : `${Math.round(share * 100)}%`;
var textIn = (child) => Array.isArray(child) ? child.map(textIn).join("") : child instanceof KlodsNode ? textIn(child.children) : typeof child === "string" || typeof child === "number" ? String(child) : "";
var amountsIn = (child) => {
  if (Array.isArray(child)) return child.flatMap(amountsIn);
  if (!(child instanceof KlodsNode)) return [];
  const isAmount = mergeClasses(child.attrs.class).split(" ").includes("klods-stat__value");
  return isAmount ? [textIn(child)] : child.children.flatMap(amountsIn);
};
function sliceTitle(name, amount, share) {
  return `${name}: ${amount}${String(amount).includes("%") ? "" : ` (${shareText(share)})`}`;
}
function donut(props, children) {
  const { items, label: label2, class: extraClass, ...rest } = props;
  const sizes = items.map(({ value }) => Number.isFinite(value) && value > 0 ? value : 0);
  const total = sizes.reduce((sum, size) => sum + size, 0);
  const rooms = roomFor(sizes);
  let from = 0;
  const slices = items.map((item, i) => {
    const size = sizes[i];
    const room = rooms[i];
    if (size === 0) return void 0;
    const {
      label: name,
      value,
      amount = value,
      note: _note,
      href,
      color = chartColorAt(i),
      class: itemClass,
      ...itemRest
    } = item;
    const path = el(
      "path",
      {
        ...href === void 0 ? itemRest : {},
        class: mergeClasses("klods-donut__slice", chartColor(color), itemClass),
        d: slicePath(from, room)
      },
      el("title", sliceTitle(name, amount, size / total))
    );
    from += room;
    return href === void 0 ? path : el("a", { href, ...itemRest, tabindex: "-1" }, path);
  });
  const long = amountsIn(children).some((amount) => amount.length > 10);
  const donutClass = mergeClasses(
    "klods-donut",
    long ? "klods-donut--long" : void 0,
    extraClass
  );
  return el("div", { ...rest, class: donutClass }, [
    el(
      "svg",
      {
        viewBox: `0 0 ${2 * CENTER} ${2 * CENTER}`,
        ...label2 === void 0 ? { "aria-hidden": "true" } : { role: "img", "aria-label": label2 },
        class: "klods-donut__ring"
      },
      total > 0 ? slices : el("path", { class: "klods-donut__slice klods-donut__slice--empty", d: WHOLE })
    ),
    children !== void 0 ? el("div", { class: "klods-donut__middle" }, children) : void 0
  ]);
}

// src/components/empty-state.ts
function emptyState(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  const { picture, heading, actions, size, class: extraClass, ...rest } = props;
  const part = (name, content2) => content2 === void 0 || content2 === null ? void 0 : el("div", { class: `klods-empty-state__${name}` }, content2);
  return el(
    "div",
    {
      ...rest,
      class: mergeClasses(
        "klods-empty-state",
        size === "small" ? "klods-empty-state--small" : void 0,
        extraClass
      )
    },
    [
      part(
        "picture",
        typeof picture === "string" ? el("span", { class: "klods-empty-state__emoji", "aria-hidden": "true" }, picture) : picture
      ),
      el("div", { class: "klods-empty-state__body" }, [
        part("heading", heading),
        part("text", children),
        part("actions", actions)
      ])
    ]
  );
}

// src/components/eyebrow.ts
var eyebrow = builder({
  tag: "p",
  base: "klods-eyebrow",
  modifiers: {
    variant: (v) => v && v !== "default" ? `klods-eyebrow--${v}` : void 0
  }
});

// src/components/form.ts
var form = builder({ tag: "form", base: "klods-form" });
var FORM_CONTROLS = /* @__PURE__ */ new Set(["input", "select", "textarea"]);
function patchAriaAttrs(node, attrs) {
  const patch = (control) => {
    const describedBy = [control.attrs["aria-describedby"], attrs["aria-describedby"]].filter(Boolean).join(" ");
    return new KlodsNode(
      control.tag,
      { ...control.attrs, ...attrs, ...describedBy ? { "aria-describedby": describedBy } : {} },
      control.children
    );
  };
  if (FORM_CONTROLS.has(node.tag)) return patch(node);
  const patchedChildren = node.children.map(
    (child) => child instanceof KlodsNode && FORM_CONTROLS.has(child.tag) ? patch(child) : child
  );
  return new KlodsNode(node.tag, node.attrs, patchedChildren);
}
function field(props, renderInput) {
  const { label: labelText, id: explicitId, help, error, required, invalid, class: extraClass, ...rest } = props;
  const id = explicitId ?? slugId("klods-field", labelText);
  const helpId = help ? `${id}-help` : void 0;
  const errorId = error ? `${id}-error` : void 0;
  const isInvalid = invalid ?? !!error;
  const describedBy = isInvalid ? errorId : helpId;
  const inputNode = renderInput(id);
  const patchedInput = patchAriaAttrs(inputNode, {
    ...describedBy ? { "aria-describedby": describedBy } : {},
    ...isInvalid ? { "aria-invalid": "true" } : {}
  });
  const fieldClass = classNames([
    "klods-field",
    isInvalid ? "klods-field--invalid" : "",
    classNames(extraClass)
  ]);
  const children = [
    el("label", { for: id, class: `klods-label${required ? " klods-label--required" : ""}` }, labelText),
    patchedInput
  ];
  if (help) children.push(el("p", { id: helpId, class: "klods-help" }, help));
  if (error) children.push(el("p", { id: errorId, class: "klods-error", role: "alert" }, error));
  return el("div", { ...rest, class: fieldClass || void 0 }, children);
}
function input(props) {
  const { type, class: extraClass, oninput: userOninput, ...rest } = props;
  const cls = (extra) => classNames(["klods-input", extra, classNames(extraClass)]) || void 0;
  const id = rest.id ?? slugId(
    "klods-input",
    rest["aria-label"] ?? rest.placeholder ?? type ?? "field"
  );
  if (type === "range") {
    const initial = rest.value ?? "50";
    return el("span", { class: cls("klods-input--range") }, [
      el("input", {
        type: "range",
        ...rest,
        id,
        oninput: (e) => {
          const inp = e.target;
          inp.closest(".klods-input--range")?.querySelector("output")?.textContent !== void 0 && (inp.closest(".klods-input--range").querySelector("output").textContent = inp.value);
          userOninput?.(e);
        }
      }),
      el("output", { for: id }, initial)
    ]);
  }
  if (type === "color") {
    const initial = rest.value ?? "#000000";
    return el("span", { class: cls("klods-input--color") }, [
      el("input", {
        type: "color",
        ...rest,
        id,
        oninput: (e) => {
          const inp = e.target;
          const hex = inp.value;
          const hexInp = inp.closest(".klods-input--color")?.querySelector(".klods-color-hex");
          if (hexInp) hexInp.value = hex;
          userOninput?.(e);
        }
      }),
      el("input", {
        type: "text",
        class: "klods-color-hex",
        value: initial,
        maxlength: "7",
        spellcheck: "false",
        "aria-label": "Hex color value",
        oninput: (e) => {
          const hexInp = e.target;
          if (/^#[0-9a-fA-F]{6}$/.test(hexInp.value)) {
            const colorInp = hexInp.closest(".klods-input--color")?.querySelector('[type="color"]');
            if (colorInp) {
              colorInp.value = hexInp.value;
              colorInp.dispatchEvent(new Event("input", { bubbles: true }));
            }
          }
        }
      })
    ]);
  }
  return new KlodsNode("input", {
    type,
    ...rest,
    oninput: userOninput,
    id,
    class: cls("")
  });
}
var selectEl = builder({ tag: "select", base: "klods-select" });
function select(a2, b) {
  const [attrs, children] = normalizeArgs(a2, b);
  return el("div", { class: "klods-select-wrapper" }, selectEl(attrs, children));
}
var option = tagBuilder("option");
var optgroup = tagBuilder("optgroup");
var textarea = builder({ tag: "textarea", base: "klods-textarea" });
function checkbox(props) {
  const {
    label: labelText,
    name,
    value,
    checked,
    disabled,
    required,
    form: form2,
    autofocus,
    class: extraClass,
    ...rest
  } = props;
  const inputAttrs = { type: "checkbox" };
  if (name !== void 0) inputAttrs.name = name;
  if (value !== void 0) inputAttrs.value = value;
  if (checked) inputAttrs.checked = true;
  if (disabled) inputAttrs.disabled = true;
  if (required) inputAttrs.required = true;
  if (form2 !== void 0) inputAttrs.form = form2;
  if (autofocus) inputAttrs.autofocus = true;
  return el(
    "label",
    { ...rest, class: classNames(["klods-checkbox", classNames(extraClass)]) || void 0 },
    [el("input", inputAttrs), el("span", {}, labelText)]
  );
}
function radio(props) {
  const {
    label: labelText,
    name,
    value,
    checked,
    disabled,
    required,
    form: form2,
    autofocus,
    class: extraClass,
    ...rest
  } = props;
  const inputAttrs = { type: "radio" };
  if (name !== void 0) inputAttrs.name = name;
  if (value !== void 0) inputAttrs.value = value;
  if (checked) inputAttrs.checked = true;
  if (disabled) inputAttrs.disabled = true;
  if (required) inputAttrs.required = true;
  if (form2 !== void 0) inputAttrs.form = form2;
  if (autofocus) inputAttrs.autofocus = true;
  return el(
    "label",
    { ...rest, class: classNames(["klods-radio", classNames(extraClass)]) || void 0 },
    [el("input", inputAttrs), el("span", {}, labelText)]
  );
}
function radioGroup(props, children) {
  const { legend: legendText, class: extraClass, ...rest } = props;
  const legendId = legendText ? slugId("klods-rg", legendText) : void 0;
  const cls = classNames(["klods-field", classNames(extraClass)]) || void 0;
  return el("div", { ...rest, class: cls, role: "group", ...legendId ? { "aria-labelledby": legendId } : {} }, [
    legendText ? el("p", { id: legendId, class: "klods-label" }, legendText) : null,
    ...children
  ]);
}
var switchClass = (reverse, extraClass) => mergeClasses("klods-switch", reverse ? "klods-switch--reverse" : void 0, extraClass);
var isEmpty = (child) => Array.isArray(child) ? child.every(isEmpty) : child == null || typeof child === "boolean" || child === "";
function switchParts(label2, note, id) {
  const track = el("span", { class: "klods-switch__track" });
  if (isEmpty(note)) return { aria: {}, parts: [track, el("span", { class: "klods-switch__label" }, label2)] };
  const base = typeof id === "string" ? id : slugId("klods-switch", label2);
  return {
    aria: { "aria-labelledby": `${base}-label`, "aria-describedby": `${base}-note` },
    parts: [
      track,
      el("span", { class: "klods-switch__label" }, [
        el("span", { id: `${base}-label` }, label2),
        el("span", { id: `${base}-note`, class: "klods-switch__note" }, note)
      ])
    ]
  };
}
function switchInput(props) {
  const { label: labelText, note, name, value, checked, disabled, reverse, class: extraClass, ...rest } = props;
  const { aria, parts } = switchParts(labelText, note, rest.id);
  const inputAttrs = {
    type: "checkbox",
    class: "klods-switch__input",
    role: "switch",
    ...aria
  };
  if (name !== void 0) inputAttrs.name = name;
  if (value !== void 0) inputAttrs.value = value;
  if (checked) inputAttrs.checked = true;
  if (disabled) inputAttrs.disabled = true;
  return el("label", { ...rest, class: switchClass(reverse, extraClass) }, [el("input", inputAttrs), ...parts]);
}
function switchButton(props) {
  const { label: labelText, note, checked, reverse, class: extraClass, ...rest } = props;
  const { aria, parts } = switchParts(labelText, note, rest.id);
  return el(
    "button",
    {
      type: "submit",
      role: "switch",
      "aria-checked": checked ? "true" : "false",
      ...aria,
      ...rest,
      class: switchClass(reverse, extraClass)
    },
    parts
  );
}

// src/components/input-stack.ts
function inputStack(a2, b) {
  const [{ class: extraClass, ...rest }, children] = normalizeArgs(a2, b);
  return el(
    "div",
    { role: "group", ...rest, class: classNames(["klods-input-stack", classNames(extraClass)]) },
    children
  );
}

// src/components/line-chart.ts
var JUST_BELOW = 1;
function lineChart(props) {
  const {
    items,
    series,
    color = 1,
    belowZero,
    steps: steps3,
    min,
    max,
    label: label2,
    format,
    axis,
    class: extraClass,
    ...rest
  } = props;
  const scale = scaleFor(
    items.flatMap(({ value }) => valuesOf(value)),
    { min, max }
  );
  const count = countOf(items, series);
  const colorOf = (place2, value = 0) => {
    if (count > 1) return seriesColor(series, place2);
    return belowZero !== void 0 && value < 0 ? belowZero : series?.[0]?.color ?? color;
  };
  const pathClass = (place2, ownColor) => mergeClasses(
    "klods-line-chart__line",
    series?.[place2]?.dashed ? "klods-line-chart__line--dashed" : void 0,
    chartColor(ownColor)
  );
  const lines = Array.from({ length: count }, (_, place2) => {
    const numbers = items.map(({ value }) => valuesOf(value)[place2]);
    const points = numbers.map(
      (one, i) => isNumber(one) ? [100 * (i + 0.5) / items.length, scale.down(one)] : void 0
    );
    const last = series?.[place2]?.dashed ? -1 : lastNumber(numbers);
    const dotted = numbers.map((_2, i) => i === last || !isNumber(numbers[i - 1]) && !isNumber(numbers[i + 1]));
    return { d: linePath(points, steps3 ? steps : curve), dotted };
  });
  const draw = (place2, ownColor) => el("path", { class: pathClass(place2, ownColor), d: lines[place2].d });
  const split = count === 1 && belowZero !== void 0 && scale.lowest < 0 && scale.highest >= 0;
  return chartFrame({
    items,
    series,
    scale,
    label: label2,
    format,
    axis,
    onlyEnds: true,
    attrs: { ...rest, class: mergeClasses("klods-chart klods-line-chart", extraClass) },
    behind: split ? splitAt(short(scale.down(0) + JUST_BELOW), draw(0, colorOf(0)), draw(0, belowZero)) : (
      // The first line is on top
      lines.map((line, i) => line.d ? draw(i, colorOf(i, scale.highest)) : void 0).reverse()
    ),
    shapes: ({ value }, i) => valuesOf(value).map((one, place2) => {
      if (!isNumber(one)) return void 0;
      const shown = lines[place2].dotted[i];
      return dot(scale.down(one), colorOf(place2, one), shown ? "klods-line-chart__dot--shown" : void 0);
    }),
    swatch: (place2) => el("line", { class: pathClass(place2, colorOf(place2)), x1: "0", x2: "100%", y1: "50%", y2: "50%" })
  });
}

// src/components/link.ts
var link = builder({
  tag: "a",
  base: "klods-link",
  modifiers: {
    plain: "klods-link--plain"
  }
});

// src/components/list.ts
var list = builder({
  tag: "ul",
  base: "klods-list",
  modifiers: {
    flush: "klods-list--flush"
  }
});
function listItem(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  const { lead: lead2, trail, note, href, class: extraClass, ...rest } = props ?? {};
  const liCls = classNames([
    "klods-list__item",
    href !== void 0 ? "klods-list__item--link" : "",
    classNames(extraClass)
  ]) || void 0;
  const hasSlots = lead2 !== void 0 || trail !== void 0 || note !== void 0;
  const buildSlots = () => {
    const parts = [];
    if (lead2 !== void 0) parts.push(el("span", { class: "klods-list__lead" }, lead2));
    const second = note !== void 0 ? el("span", { class: "klods-list__note" }, note) : void 0;
    parts.push(el("span", { class: "klods-list__content" }, [children, second]));
    if (trail !== void 0) parts.push(el("span", { class: "klods-list__trail" }, trail));
    return parts;
  };
  if (href !== void 0) {
    const linkContent = hasSlots ? buildSlots() : children ?? [];
    return el("li", { class: liCls }, [el("a", { href, class: "klods-list__link", ...rest }, linkContent)]);
  }
  if (hasSlots) return el("li", { ...rest, class: liCls }, buildSlots());
  return el("li", { ...rest, class: liCls }, children ?? []);
}
var steps2 = builder({
  tag: "ol",
  base: "klods-list klods-list--steps",
  modifiers: {
    flush: "klods-list--flush"
  }
});
function step(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  const { done, current, href, doneLabel = "done", class: extraClass, ...rest } = props;
  const action = href !== void 0 || rest.onClick !== void 0;
  const liClass = mergeClasses(
    "klods-list__item",
    action ? "klods-list__item--link" : void 0,
    done ? "klods-list__item--done" : void 0,
    current ? "klods-list__item--current" : void 0,
    extraClass
  );
  const content2 = [
    el("span", { class: "klods-list__content" }, children),
    done ? el("span", { class: "klods-sr-only" }, ` (${doneLabel})`) : void 0
  ];
  const ariaCurrent = current ? "step" : void 0;
  if (href !== void 0) {
    return el("li", { class: liClass }, [
      el("a", { href, class: "klods-list__link", "aria-current": ariaCurrent, ...rest }, content2)
    ]);
  }
  if (action) {
    return el("li", { class: liClass }, [
      el("button", { type: "button", class: "klods-list__link", "aria-current": ariaCurrent, ...rest }, content2)
    ]);
  }
  return el("li", { "aria-current": ariaCurrent, ...rest, class: liClass }, content2);
}

// src/html.ts
var a = tagBuilder("a");
var span = tagBuilder("span");
var strong = tagBuilder("strong");
var em = tagBuilder("em");
var small = tagBuilder("small");
var code = tagBuilder("code");
var mark = tagBuilder("mark");
var sub = tagBuilder("sub");
var sup = tagBuilder("sup");
var time = tagBuilder("time");
var div = tagBuilder("div");
var p = tagBuilder("p");
var pre = tagBuilder("pre");
var blockquote = tagBuilder("blockquote");
var article = tagBuilder("article");
var figure = tagBuilder("figure");
var figcaption = tagBuilder("figcaption");
var hr = tagBuilder("hr");
var br = tagBuilder("br");
var h1 = tagBuilder("h1");
var h2 = tagBuilder("h2");
var h3 = tagBuilder("h3");
var h4 = tagBuilder("h4");
var h5 = tagBuilder("h5");
var h6 = tagBuilder("h6");
var ul = tagBuilder("ul");
var ol = tagBuilder("ol");
var li = tagBuilder("li");
var label = tagBuilder("label");
var fieldset = tagBuilder("fieldset");
var legend = tagBuilder("legend");
var img = tagBuilder("img");
var video = tagBuilder("video");
var audio = tagBuilder("audio");
var source = tagBuilder("source");
var iframe = tagBuilder("iframe");

// src/components/menu.ts
var menuBase = builder({ tag: "div", base: "klods-menu" });
function menu(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  return menuBase({ role: "menu", ...props }, children);
}
function menuItem(a2, b) {
  const [{ shortcut, submenu, class: extraClass, ...rest }, children] = normalizeArgs(a2, b);
  return el(
    "button",
    {
      type: "button",
      role: "menuitem",
      "aria-haspopup": submenu ? "menu" : void 0,
      "aria-expanded": submenu ? "false" : void 0,
      ...rest,
      class: classNames(["klods-menu__item", classNames(extraClass)])
    },
    [
      span({ class: "klods-menu__label" }, children),
      shortcut ? span({ class: "klods-menu__shortcut" }, shortcut) : null,
      submenu ? span({ class: "klods-menu__arrow", "aria-hidden": "true" }, "\u203A") : null
    ]
  );
}
function menuSeparator(props) {
  return el("div", {
    role: "separator",
    ...props,
    class: classNames(["klods-menu__separator", classNames(props?.class)])
  });
}
var closeOpenMenu = null;
var openMenuTrigger = null;
var EDGE = 4;
var BUTTON_GAP = 4;
var SUBMENU_GAP = 2;
function place(menuEl, x, y, altX = x, altY = y) {
  const { innerWidth, innerHeight } = window;
  const { width, height } = menuEl.getBoundingClientRect();
  const left = x + width > innerWidth - EDGE ? altX : x;
  const top = y + height > innerHeight - EDGE ? altY : y;
  menuEl.style.left = `${Math.max(EDGE, Math.min(left, innerWidth - width - EDGE))}px`;
  menuEl.style.top = `${Math.max(EDGE, Math.min(top, innerHeight - height - EDGE))}px`;
}
var nameOf = (node) => (node?.getAttribute("aria-label") ?? node?.textContent)?.trim() || void 0;
var entries = (menuEl) => [
  ...menuEl.querySelectorAll(":scope > .klods-menu__item:not(:disabled)")
];
function showMenu(event, items) {
  event.preventDefault();
  const origin = event.currentTarget instanceof Element ? event.currentTarget : null;
  const trigger = event.type === "contextmenu" ? null : origin;
  if (closeOpenMenu && trigger && trigger === openMenuTrigger) {
    closeOpenMenu();
    return;
  }
  closeOpenMenu?.();
  const returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const clicked = origin ?? (event.target instanceof Element ? event.target : null);
  const host = clicked?.closest("dialog[open]") ?? document.body;
  const namedAfter = trigger ?? (origin?.matches("button") ? origin : null);
  const panels = [];
  const submenus = /* @__PURE__ */ new WeakMap();
  function closeFrom(level) {
    while (panels.length > level) {
      const { el: panel, opener } = panels.pop();
      panel.remove();
      opener?.classList.remove("klods-menu__item--open");
      opener?.setAttribute("aria-expanded", "false");
    }
  }
  function openPanel(list2, level, opener) {
    closeFrom(level);
    const name = nameOf(opener?.querySelector(".klods-menu__label") ?? namedAfter);
    const panel = menu(
      // A popover, so it shows in the top layer, above everything else
      { class: "klods-menu--floating", popover: "manual", "aria-label": name },
      list2.map(
        (item) => item === "-" ? menuSeparator() : menuItem(
          { shortcut: item.shortcut, submenu: Boolean(item.items), disabled: item.disabled || void 0 },
          item.label
        )
      )
    ).render(host);
    panel.showPopover?.();
    const buttons = [...panel.querySelectorAll(".klods-menu__item")];
    list2.filter((item) => item !== "-").forEach((item, i) => {
      const b = buttons[i];
      b.addEventListener("pointerenter", () => {
        if (b.disabled || !item.items) closeFrom(level + 1);
        if (b.disabled) return;
        b.focus();
        if (item.items) openSub(b, level);
      });
      if (item.items) {
        submenus.set(b, item.items);
        b.addEventListener("click", () => openSub(b, level, true));
      } else {
        b.addEventListener("click", () => {
          close();
          item.run?.();
        });
      }
    });
    panels[level] = { el: panel, opener };
    return panel;
  }
  function openSub(opener, level, focus = false) {
    if (panels[level + 1]?.opener !== opener) {
      const panel = openPanel(submenus.get(opener), level + 1, opener);
      const rect = opener.getBoundingClientRect();
      const { width: width2, height: height2 } = panel.getBoundingClientRect();
      place(
        panel,
        rect.right + SUBMENU_GAP,
        rect.top - EDGE,
        rect.left - width2 - SUBMENU_GAP,
        rect.bottom + EDGE - height2
      );
      opener.classList.add("klods-menu__item--open");
      opener.setAttribute("aria-expanded", "true");
    }
    if (focus) entries(panels[level + 1].el)[0]?.focus();
  }
  const root = openPanel(items, 0, null);
  const { width, height } = root.getBoundingClientRect();
  if (trigger) {
    const rect = trigger.getBoundingClientRect();
    place(root, rect.left, rect.bottom + BUTTON_GAP, rect.right - width, rect.top - height - BUTTON_GAP);
    trigger.setAttribute("aria-expanded", "true");
  } else {
    const { clientX = 0, clientY = 0 } = event;
    place(root, clientX, clientY, clientX, clientY - height);
  }
  entries(root)[0]?.focus();
  const levelOf = (node) => panels.findIndex((panel) => node instanceof Node && panel.el.contains(node));
  function onKey(keyEvent) {
    const { key } = keyEvent;
    const level = levelOf(document.activeElement);
    if (key === "Tab") return close();
    if (level === -1) {
      if (key === "Escape") close();
      return;
    }
    if (!["Escape", "ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft"].includes(key)) return;
    keyEvent.preventDefault();
    keyEvent.stopPropagation();
    const active = document.activeElement;
    if (key === "Escape" || key === "ArrowLeft") {
      if (level === 0) {
        if (key === "Escape") close();
        return;
      }
      const { opener } = panels[level];
      closeFrom(level);
      opener?.focus();
    } else if (key === "ArrowRight") {
      if (submenus.has(active)) openSub(active, level, true);
    } else {
      const all = entries(panels[level].el);
      const step2 = key === "ArrowDown" ? 1 : -1;
      all[(all.indexOf(active) + step2 + all.length) % all.length]?.focus();
    }
  }
  function onPointer(pointerEvent) {
    if (trigger && pointerEvent.target instanceof Node && trigger.contains(pointerEvent.target)) return;
    if (levelOf(pointerEvent.target) === -1) close();
  }
  function onScroll(scrollEvent) {
    if (levelOf(scrollEvent.target) === -1) close();
  }
  function close() {
    const focusInMenu = levelOf(document.activeElement) !== -1;
    closeFrom(0);
    trigger?.setAttribute("aria-expanded", "false");
    if (focusInMenu) returnFocus?.focus({ preventScroll: true });
    document.removeEventListener("keydown", onKey, true);
    document.removeEventListener("pointerdown", onPointer, true);
    document.removeEventListener("scroll", onScroll, true);
    window.removeEventListener("resize", close);
    window.removeEventListener("blur", close);
    closeOpenMenu = null;
    openMenuTrigger = null;
  }
  document.addEventListener("keydown", onKey, true);
  document.addEventListener("pointerdown", onPointer, true);
  document.addEventListener("scroll", onScroll, true);
  window.addEventListener("resize", close);
  window.addEventListener("blur", close);
  closeOpenMenu = close;
  openMenuTrigger = trigger;
}

// src/components/modal.ts
function modal(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  const { open, class: extraClass, ...rest } = props ?? {};
  const attrs = {
    ...rest,
    class: classNames(["klods-modal", classNames(extraClass)]) || void 0
  };
  if (open) attrs.open = true;
  return el("dialog", attrs, children ?? []);
}
var modalPanel = builder({ tag: "div", base: "klods-modal__panel" });
var modalHeader = builder({ tag: "div", base: "klods-modal__header" });
var modalTitle = builder({ tag: "h2", base: "klods-modal__title" });
var modalBody = builder({ tag: "div", base: "klods-modal__body" });
var modalActions = builder({ tag: "div", base: "klods-modal__actions" });
function modalClose(props) {
  const { class: extraClass, ...rest } = props ?? {};
  return el("button", {
    type: "button",
    "aria-label": "Close",
    onClick: (e) => closeModal(e.currentTarget),
    ...rest,
    class: classNames(["klods-modal__close", classNames(extraClass)]) || void 0
  });
}
function modalDismiss(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  return button(
    {
      onClick: (e) => closeModal(e.currentTarget),
      ...props
    },
    children
  );
}
function modalTrigger(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  return button(
    {
      onClick: (e) => openModal(e.currentTarget.nextElementSibling),
      ...props
    },
    children
  );
}
function openModal(dialogEl) {
  if (!(dialogEl instanceof HTMLDialogElement) || !dialogEl.isConnected || dialogEl.open) return;
  dialogEl.showModal();
}
function closeModal(targetEl) {
  const dialogEl = targetEl instanceof HTMLDialogElement ? targetEl : targetEl.closest("dialog.klods-modal");
  if (!dialogEl?.open) return;
  dialogEl.close();
}

// src/components/nav.ts
var nav = builder({ tag: "nav", base: "klods-nav" });
var navList = builder({ tag: "ul", base: "klods-nav__list" });
var buttonGroup = builder({ tag: "div", base: "klods-button-group" });
function navToggle(a2, b) {
  const [attrs, children] = normalizeArgs(a2, b);
  return el(
    "button",
    { type: "button", "aria-label": "Toggle navigation", class: "klods-nav__toggle", ...attrs },
    children ?? menuIcon()
  );
}
function toggleNav(targetEl) {
  const navEl = targetEl.closest(".klods-nav--collapse");
  if (!navEl) return;
  if (navEl.hasAttribute("data-nav-open")) {
    navEl.removeAttribute("data-nav-open");
  } else {
    navEl.setAttribute("data-nav-open", "");
  }
}
var navLinkBuilder = builder({
  tag: "a",
  base: "klods-nav__link",
  modifiers: { active: "klods-nav__link--active" }
});
function navLink(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  return el("li", {}, [navLinkBuilder(withAriaCurrent(props), children)]);
}

// src/components/pagination.ts
function pagination(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  const {
    previous,
    next,
    previousLabel = "Previous",
    nextLabel = "Next",
    class: extraClass,
    ...rest
  } = props;
  const step2 = (to, side, words) => {
    if (!to) return void 0;
    const { class: stepClass, ...attrs } = typeof to === "string" ? { href: to } : to;
    return button(
      {
        size: "small",
        rel: attrs.href ? side === "previous" ? "prev" : "next" : void 0,
        ...attrs,
        class: mergeClasses(`klods-pagination__${side}`, stepClass)
      },
      words
    );
  };
  return el(
    "nav",
    { "aria-label": "Pages", ...rest, class: mergeClasses("klods-pagination", extraClass) },
    [
      step2(previous, "previous", previousLabel),
      children === void 0 || children === null ? void 0 : el("span", { class: "klods-pagination__current" }, children),
      step2(next, "next", nextLabel)
    ]
  );
}

// src/components/progress.ts
function progress(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  const { value, max, label: label2, variant, class: extraClass, ...rest } = props;
  return el(
    "progress",
    {
      ...rest,
      value,
      max,
      "aria-label": label2,
      class: mergeClasses(
        "klods-progress",
        variant && variant !== "default" ? `klods-progress--${variant}` : void 0,
        extraClass
      )
    },
    children
  );
}

// src/components/prose.ts
var prose = builder({ tag: "div", base: "klods-prose" });
var muted = builder({ tag: "span", base: "klods-muted" });
var lead = builder({ tag: "p", base: "klods-lead" });
var textCenter = builder({ tag: "div", base: "klods-text-center" });

// src/components/segmented.ts
function segmented(props) {
  const { name, options, value, label: label2, disabled, class: extraClass, ...rest } = props;
  const items = options.map((option2) => {
    const {
      label: text2,
      value: optionValue = text2,
      disabled: optionDisabled
    } = typeof option2 === "string" ? { label: option2 } : option2;
    const inputAttrs = { type: "radio", class: "klods-segmented__input", name, value: optionValue };
    if (optionValue === value) inputAttrs.checked = true;
    if (disabled || optionDisabled) inputAttrs.disabled = true;
    return el("label", { class: "klods-segmented__option" }, [el("input", inputAttrs), text2]);
  });
  return el(
    "div",
    {
      ...rest,
      role: "radiogroup",
      ...label2 !== void 0 ? { "aria-label": label2 } : {},
      class: classNames(["klods-segmented", classNames(extraClass)]) || void 0
    },
    items
  );
}
var segmentedNav = builder({ tag: "nav", base: "klods-segmented" });
var segmentedLinkBuilder = builder({
  tag: "a",
  base: "klods-segmented__option",
  modifiers: { active: "klods-segmented__option--active" }
});
function segmentedLink(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  return segmentedLinkBuilder(withAriaCurrent(props), children);
}

// src/components/sparkline.ts
var SPACE2 = 10;
var JUST_BELOW2 = 5;
function sparkline(props) {
  const { values, label: label2, color = 1, belowZero, min, class: extraClass, ...rest } = props;
  const scale = scaleFor(values, { min });
  const height = (value) => SPACE2 + scale.down(value, 50) * (100 - 2 * SPACE2) / 100;
  const points = values.map(
    (value, i) => isNumber(value) ? [values.length === 1 ? 50 : 100 * i / (values.length - 1), height(value)] : void 0
  );
  const line = linePath(points);
  const draw = (ownColor) => el("path", { class: mergeClasses("klods-sparkline__line", chartColor(ownColor)), d: line });
  const last = lastNumber(values);
  const end = points[last];
  const below = belowZero !== void 0 && scale.lowest < 0;
  return el(
    "svg",
    {
      viewBox: "0 0 100 100",
      preserveAspectRatio: "none",
      ...label2 === void 0 ? { "aria-hidden": "true" } : { role: "img", "aria-label": label2 },
      ...rest,
      class: mergeClasses("klods-sparkline", extraClass)
    },
    end && [
      scale.lowest < 0 && scale.highest > 0 ? el("path", { class: "klods-sparkline__zero", d: `M 0 ${short(height(0))} H 100` }) : void 0,
      // When 0 is above the drawing, all of the line is below it
      below && scale.highest >= 0 ? splitAt(short(height(0) + JUST_BELOW2), draw(color), draw(belowZero)) : draw(below ? belowZero : color),
      // A line without a length, as its round ends stay round when it's stretched
      el("path", {
        class: mergeClasses("klods-sparkline__end", chartColor(below && values[last] < 0 ? belowZero : color)),
        d: `M ${short(end[0])} ${short(end[1])} h 0`
      })
    ]
  );
}

// src/components/spinner.ts
function spinner(props) {
  const { label: label2, class: extraClass, ...rest } = props ?? {};
  const aria = label2 ? { "aria-label": label2, role: "img" } : { "aria-hidden": "true" };
  return el("span", {
    ...rest,
    ...aria,
    class: classNames(["klods-spinner", classNames(extraClass)])
  });
}

// src/components/stat.ts
function stat(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  const { label: label2, variant, class: extraClass, ...rest } = props;
  const color = variant && variant !== "default" ? `klods-text-${variant}` : void 0;
  return el("div", { ...rest, class: mergeClasses("klods-stat", extraClass) }, [
    label2 !== void 0 ? el("span", { class: "klods-stat__label" }, label2) : void 0,
    el("span", { class: mergeClasses("klods-stat__value", color) }, children)
  ]);
}

// src/components/status.ts
var status = builder({
  tag: "span",
  base: "klods-status",
  modifiers: {
    variant: (v) => v && v !== "default" ? `klods-status--${v}` : void 0,
    pulse: "klods-status--pulse"
  }
});

// src/components/status-bar.ts
function statusBar(a2, b) {
  const [{ class: extraClass, ...rest }, children] = normalizeArgs(a2, b);
  return el(
    "div",
    { ...rest, class: classNames(["klods-status-bar", classNames(extraClass)]) },
    children
  );
}
function statusBarItem(a2, b) {
  const [{ icon, button: button2, grow, class: extraClass, ...rest }, children] = normalizeArgs(
    a2,
    b
  );
  return el(
    button2 ? "button" : "span",
    {
      ...button2 ? { type: "button" } : {},
      ...rest,
      class: classNames([
        "klods-status-bar__item",
        button2 ? "klods-status-bar__item--button" : "",
        grow ? "klods-status-bar__item--grow" : "",
        classNames(extraClass)
      ])
    },
    [
      icon == null ? null : span({ class: "klods-status-bar__icon" }, icon),
      span({ class: "klods-status-bar__text" }, children)
    ]
  );
}

// src/components/table.ts
var tableWrap = builder({ tag: "div", base: "klods-table-wrap" });
var table = builder({
  tag: "table",
  base: "klods-table",
  modifiers: {
    striped: "klods-table--striped",
    dense: "klods-table--dense"
  }
});
var thead = tagBuilder("thead");
var tbody = tagBuilder("tbody");
var tr = tagBuilder("tr");
var th = builder({ tag: "th", base: "", modifiers: { numeric: "klods-numeric" } });
var td = builder({ tag: "td", base: "", modifiers: { numeric: "klods-numeric" } });

// src/components/tabs.ts
function tabPanel(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  const { label: label2, ...rest } = props ?? {};
  return el("div", { "data-tab-label": label2, ...rest }, children);
}
function activateTab(tabEl) {
  const tabList = tabEl.closest("[role='tablist']");
  if (!tabList) return;
  const container = tabList.closest(".klods-tabs");
  if (!container) return;
  const allTabs = Array.from(tabList.querySelectorAll("[role='tab']"));
  allTabs.forEach((t) => {
    t.setAttribute("aria-selected", "false");
    t.classList.remove("klods-tabs__tab--active");
    t.setAttribute("tabindex", "-1");
  });
  tabEl.setAttribute("aria-selected", "true");
  tabEl.classList.add("klods-tabs__tab--active");
  tabEl.removeAttribute("tabindex");
  const panelId = tabEl.getAttribute("aria-controls");
  container.querySelectorAll(":scope > .klods-tabs__panel[role='tabpanel']").forEach((p2) => {
    if (p2.id === panelId) {
      p2.removeAttribute("hidden");
    } else {
      p2.setAttribute("hidden", "");
    }
  });
}
function handleTabKeydown(e) {
  const tabEl = e.currentTarget;
  const tabList = tabEl.closest("[role='tablist']");
  if (!tabList) return;
  const allTabs = Array.from(tabList.querySelectorAll("[role='tab']"));
  const idx = allTabs.indexOf(tabEl);
  let next = null;
  switch (e.key) {
    case "ArrowRight":
    case "ArrowDown":
      next = (idx + 1) % allTabs.length;
      break;
    case "ArrowLeft":
    case "ArrowUp":
      next = (idx - 1 + allTabs.length) % allTabs.length;
      break;
    case "Home":
      next = 0;
      break;
    case "End":
      next = allTabs.length - 1;
      break;
    default:
      return;
  }
  e.preventDefault();
  const nextTab = allTabs[next];
  if (!nextTab) return;
  activateTab(nextTab);
  nextTab.focus();
}
function tabs(a2, b) {
  const [attrs, rawChildren] = normalizeArgs(a2, b);
  const panels = (Array.isArray(rawChildren) ? rawChildren : rawChildren ? [rawChildren] : []).filter(
    (c) => c instanceof KlodsNode
  );
  const ns = attrs?.id ? slugId("klods-tabs", String(attrs.id)) : "klods-tabs";
  const items = panels.map((panel, i) => {
    const label2 = panel.attrs["data-tab-label"] ?? `Tab ${i + 1}`;
    const tabId = slugId(`${ns}-tab`, `${label2}-${i + 1}`);
    const panelId = slugId(`${ns}-panel`, `${label2}-${i + 1}`);
    return { panel, label: label2, tabId, panelId, active: i === 0 };
  });
  const tabList = el(
    "div",
    { class: "klods-tabs__list", role: "tablist" },
    items.map(
      ({ label: label2, tabId, panelId, active }) => el(
        "button",
        {
          type: "button",
          role: "tab",
          id: tabId,
          "aria-selected": String(active),
          "aria-controls": panelId,
          class: active ? "klods-tabs__tab klods-tabs__tab--active" : "klods-tabs__tab",
          tabindex: active ? void 0 : "-1",
          onClick: (e) => activateTab(e.currentTarget),
          onKeydown: (e) => handleTabKeydown(e)
        },
        label2
      )
    )
  );
  const panelNodes = items.map(({ panel, tabId, panelId, active }) => {
    const {
      "data-tab-label": _label,
      class: panelExtraClass,
      ...panelAttrs
    } = panel.attrs;
    return new KlodsNode(
      "div",
      {
        ...panelAttrs,
        class: classNames(["klods-tabs__panel", classNames(panelExtraClass)]) || void 0,
        role: "tabpanel",
        id: panelId,
        "aria-labelledby": tabId,
        ...active ? {} : { hidden: true }
      },
      panel.children
    );
  });
  const { class: extraClass, ...restAttrs } = attrs ?? {};
  return el(
    "div",
    { ...restAttrs, class: classNames(["klods-tabs", classNames(extraClass)]) || void 0 },
    [tabList, ...panelNodes]
  );
}

// src/components/toast.ts
var restarts = /* @__PURE__ */ new WeakMap();
function isModal(dialogEl) {
  try {
    return dialogEl.open && dialogEl.matches(":modal");
  } catch {
    return false;
  }
}
function topDialog() {
  const open = [...document.querySelectorAll("dialog")].filter(isModal);
  if (open.length < 2) return open[0];
  const reachable = open.filter((dialogEl) => {
    const { left, top, width, height } = dialogEl.getBoundingClientRect();
    return dialogEl.contains(document.elementFromPoint(left + width / 2, top + height / 2));
  });
  return reachable.pop() ?? open.pop();
}
function moveOutAfter(dialogEl, region) {
  const observer = new MutationObserver(() => {
    if (region.isConnected && isModal(dialogEl)) return;
    observer.disconnect();
    region.remove();
    const toasts = [...region.childNodes];
    if (toasts.length === 0) return;
    getOrCreateRegion().append(...toasts);
    toasts.forEach((toastEl) => restarts.get(toastEl)?.());
  });
  observer.observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["open"] });
}
function getOrCreateRegion() {
  const dialog = topDialog();
  const regions = [...document.querySelectorAll(".klods-toast-region")];
  const existing = regions.find((r) => dialog ? r.parentElement === dialog : !r.closest("dialog"));
  if (existing) return existing;
  const region = document.createElement("div");
  region.className = "klods-toast-region";
  region.setAttribute("aria-live", "polite");
  region.setAttribute("aria-atomic", "false");
  region.setAttribute("role", "region");
  region.setAttribute("aria-label", "Notifications");
  (dialog ?? document.body).appendChild(region);
  if (dialog) moveOutAfter(dialog, region);
  return region;
}
function readingTime(text2) {
  return Math.max(5e3, 4e3 + text2.length * 50);
}
function dismissLater(toastEl, duration) {
  let timer;
  let pointedAt = false;
  let focused = false;
  const wait = () => {
    clearTimeout(timer);
    if (!pointedAt && !focused) timer = setTimeout(() => dismissToast(toastEl), duration);
  };
  toastEl.addEventListener("pointerenter", () => {
    pointedAt = true;
    wait();
  });
  toastEl.addEventListener("pointerleave", () => {
    pointedAt = false;
    wait();
  });
  toastEl.addEventListener("focusin", () => {
    focused = true;
    wait();
  });
  toastEl.addEventListener("focusout", () => {
    focused = false;
    wait();
  });
  restarts.set(toastEl, () => {
    pointedAt = focused = false;
    wait();
  });
  wait();
}
function dismissToast(toastEl) {
  toastEl.setAttribute("data-dismissing", "");
  const raw2 = getComputedStyle(toastEl).getPropertyValue("--klods-transition").trim();
  const ms = raw2.endsWith("ms") ? parseFloat(raw2) : parseFloat(raw2) * 1e3;
  const fallbackMs = (Number.isFinite(ms) ? ms : 150) + 50;
  const fallback = setTimeout(() => toastEl.remove(), fallbackMs);
  toastEl.addEventListener(
    "animationend",
    () => {
      clearTimeout(fallback);
      toastEl.remove();
    },
    { once: true }
  );
}
function showToast(a2, b) {
  const [options, message] = normalizeArgs(a2, b);
  const { variant = "default" } = options;
  const region = getOrCreateRegion();
  const toastEl = document.createElement("div");
  toastEl.className = variant === "default" ? "klods-toast" : `klods-toast klods-toast--${variant}`;
  toastEl.setAttribute("role", "status");
  const body = document.createElement("span");
  body.className = "klods-toast__body";
  if (typeof message === "string" || typeof message === "number") {
    body.textContent = String(message);
  } else {
    el("span", {}, message).render(body);
  }
  toastEl.appendChild(body);
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "klods-toast__close";
  closeBtn.setAttribute("aria-label", "Dismiss");
  closeBtn.addEventListener("click", () => dismissToast(toastEl));
  toastEl.appendChild(closeBtn);
  region.appendChild(toastEl);
  const duration = options.duration ?? readingTime(body.textContent ?? "");
  if (duration > 0) dismissLater(toastEl, duration);
}
function clearToasts() {
  document.querySelectorAll(".klods-toast-region").forEach((r) => {
    r.replaceChildren();
    r.remove();
  });
}
function toastTrigger(a2, b) {
  const [{ message, toastVariant = "default", duration, ...buttonProps }, children] = normalizeArgs(a2, b);
  const msg = message ?? children;
  return button(
    {
      ...buttonProps,
      onClick: () => showToast(
        { variant: toastVariant, ...duration === void 0 ? {} : { duration } },
        msg
      )
    },
    children
  );
}
function clearToastsTrigger(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  return button({ ...props, onClick: () => clearToasts() }, children);
}

// src/components/toc.ts
var toc = builder({ tag: "ul", base: "klods-toc", modifiers: { sub: "klods-toc--sub" } });
var tocItem = tagBuilder("li");
var tocLinkBuilder = builder({
  tag: "a",
  base: "klods-toc__link",
  modifiers: { active: "klods-toc__link--active" }
});
function tocLink(a2, b) {
  const [props, children] = normalizeArgs(a2, b);
  return tocLinkBuilder(withAriaCurrent(props), children);
}

// src/components/toolbar.ts
function both(theirs, ours) {
  return typeof theirs === "function" ? (event) => {
    theirs(event);
    ours(event);
  } : ours;
}
function moveFocus(event) {
  const { key } = event;
  const bar2 = event.currentTarget;
  if (!(bar2 instanceof HTMLElement)) return;
  const back = getComputedStyle(bar2).direction === "rtl" ? "ArrowRight" : "ArrowLeft";
  const forward = back === "ArrowLeft" ? "ArrowRight" : "ArrowLeft";
  const buttons = [...bar2.querySelectorAll("button:not(:disabled)")];
  const at = buttons.indexOf(document.activeElement);
  if (at === -1) return;
  const next = { [back]: at - 1, [forward]: at + 1, Home: 0, End: buttons.length - 1 }[key];
  if (next === void 0) return;
  event.preventDefault();
  buttons[(next + buttons.length) % buttons.length]?.focus();
}
function keepOneTabStop(event) {
  const bar2 = event.currentTarget;
  const focused = event.target;
  if (!(bar2 instanceof HTMLElement) || !(focused instanceof HTMLButtonElement)) return;
  for (const b of bar2.querySelectorAll("button")) b.tabIndex = b === focused ? 0 : -1;
}
function buttonsIn(children) {
  if (Array.isArray(children)) return children.flatMap(buttonsIn);
  if (!(children instanceof KlodsNode)) return [];
  return children.tag === "button" ? [children] : buttonsIn(children.children);
}
function toolbar(a2, b) {
  const [{ class: extraClass, onKeyDown, onFocusIn, ...rest }, children] = normalizeArgs(a2, b);
  const buttons = buttonsIn(children).filter((node) => node.attrs.tabindex === void 0);
  const first = buttons.find((node) => !node.attrs.disabled);
  for (const node of buttons) if (node !== first) node.attrs.tabindex = -1;
  return el(
    "div",
    {
      role: "toolbar",
      ...rest,
      onKeyDown: both(onKeyDown, moveFocus),
      onFocusIn: both(onFocusIn, keepOneTabStop),
      class: classNames(["klods-toolbar", classNames(extraClass)])
    },
    children
  );
}
function toolbarGroup(a2, b) {
  const [{ class: extraClass, ...rest }, children] = normalizeArgs(a2, b);
  return el(
    "div",
    { ...rest, class: classNames(["klods-toolbar__group", classNames(extraClass)]) },
    children
  );
}
function toolbarButton(props) {
  const { icon, label: label2, count = 0, countLabel, menu: menu2, menuLabel, class: extraClass, ...rest } = props;
  const { style, hidden, onContextMenu, ...buttonProps } = rest;
  const openMenu = (event) => showMenu(event, menu2 ?? []);
  const main = button(
    {
      variant: "ghost",
      ...menu2 ? buttonProps : rest,
      onContextMenu: menu2 && !rest.disabled ? both(onContextMenu, openMenu) : onContextMenu,
      class: menu2 ? "klods-toolbar__button" : classNames(["klods-toolbar__button", classNames(extraClass)])
    },
    [
      span({ class: "klods-toolbar__icon" }, [
        icon,
        count > 0 ? span({ class: "klods-toolbar__count", "aria-hidden": "true" }, count > 99 ? "99+" : count) : null
      ]),
      span({ class: "klods-toolbar__label" }, label2),
      count > 0 ? span({ class: "klods-sr-only" }, ` (${countLabel ?? count})`) : null
    ]
  );
  if (!menu2) return main;
  return el(
    "div",
    {
      style,
      hidden,
      class: classNames(["klods-toolbar__split", classNames(extraClass)])
    },
    [
      main,
      button(
        {
          variant: "ghost",
          class: "klods-toolbar__more",
          "aria-label": menuLabel ?? `${label2} options`,
          "aria-haspopup": "menu",
          "aria-expanded": "false",
          disabled: rest.disabled,
          onClick: openMenu,
          onKeyDown: openMenuFromKeys
        },
        chevDownIcon({ size: "small" })
      )
    ]
  );
  function openMenuFromKeys(event) {
    const { key } = event;
    if (key !== "ArrowDown" && key !== "ArrowUp") return;
    openMenu(event);
    if (key === "ArrowUp") {
      const panel = [...document.querySelectorAll(".klods-menu--floating")].at(-1);
      [...panel?.querySelectorAll(":scope > .klods-menu__item:not(:disabled)") ?? []].at(-1)?.focus();
    }
  }
}

// src/components/tooltip.ts
var _tooltipCounter = 0;
var _hideTimers = /* @__PURE__ */ new WeakMap();
function _doHideTooltip(tipEl) {
  tipEl.removeAttribute("data-open");
}
function showTooltip(tipEl) {
  if (!tipEl?.classList.contains("klods-tooltip__tip")) return;
  const pending = _hideTimers.get(tipEl);
  if (pending !== void 0) {
    clearTimeout(pending);
    _hideTimers.delete(tipEl);
  }
  tipEl.setAttribute("data-open", "");
}
function hideTooltip(tipEl, delay = 80) {
  if (!tipEl?.classList.contains("klods-tooltip__tip")) return;
  const pending = _hideTimers.get(tipEl);
  if (pending !== void 0) {
    clearTimeout(pending);
    _hideTimers.delete(tipEl);
  }
  if (delay > 0) {
    const timer = setTimeout(() => {
      _hideTimers.delete(tipEl);
      _doHideTooltip(tipEl);
    }, delay);
    _hideTimers.set(tipEl, timer);
  } else {
    _doHideTooltip(tipEl);
  }
}
var FOCUSABLE_TAGS = /* @__PURE__ */ new Set(["a", "button", "input", "select", "textarea", "summary"]);
function hasFocusableChild(children) {
  const nodes = Array.isArray(children) ? children : [children];
  for (const child of nodes) {
    if (child instanceof KlodsNode) {
      if (FOCUSABLE_TAGS.has(child.tag)) return true;
      if (hasFocusableChild(child.children)) return true;
    }
  }
  return false;
}
function tooltip(props, children) {
  const { tip, position = "above", class: extraClass, ...rest } = props;
  const id = `klods-tip-${++_tooltipCounter}`;
  const needsTabindex = !hasFocusableChild(children) && !("tabindex" in rest);
  let triggerChildren = children;
  if (!needsTabindex && children instanceof KlodsNode && FOCUSABLE_TAGS.has(children.tag)) {
    const existing = children.attrs["aria-describedby"];
    const describedBy = existing ? `${String(existing)} ${id}` : id;
    triggerChildren = new KlodsNode(
      children.tag,
      { ...children.attrs, "aria-describedby": describedBy },
      children.children
    );
  }
  const tipNode = el(
    "span",
    {
      id,
      role: "tooltip",
      class: `klods-tooltip__tip klods-tooltip__tip--${position}`
    },
    tip
  );
  return el(
    "span",
    {
      ...rest,
      class: classNames(["klods-tooltip", classNames(extraClass)]) || void 0,
      // Only put aria-describedby on the wrapper when it is the focus target.
      // Otherwise it lives on the patched focusable child above.
      ...needsTabindex ? { "aria-describedby": id, tabindex: "0" } : {},
      // Show on pointer enter / keyboard focus-in.
      onMouseenter: (e) => {
        const tip2 = e.currentTarget.querySelector("[role='tooltip']");
        if (tip2) showTooltip(tip2);
      },
      // Hide on pointer leave — a short delay lets the mouse cross the gap
      // between trigger and tip before the popover dismisses.
      onMouseleave: (e) => {
        const tip2 = e.currentTarget.querySelector("[role='tooltip']");
        if (tip2) hideTooltip(tip2);
      },
      // Keyboard: show when any child (or the wrapper itself) receives focus.
      onFocusin: (e) => {
        const tip2 = e.currentTarget.querySelector("[role='tooltip']");
        if (tip2) showTooltip(tip2);
      },
      // Keyboard: hide only when focus leaves the wrapper entirely.
      onFocusout: (e) => {
        const wrapper = e.currentTarget;
        const fe = e;
        if (!wrapper.contains(fe.relatedTarget)) {
          const tip2 = wrapper.querySelector("[role='tooltip']");
          if (tip2) hideTooltip(tip2, 0);
        }
      }
    },
    [triggerChildren, tipNode]
  );
}

// src/utilities.ts
var push = builder({ tag: "span", base: "klods-push" });
var fill = builder({ tag: "div", base: "klods-fill" });
var numeric = builder({
  tag: "span",
  base: "klods-numeric",
  modifiers: {
    variant: (v) => v && v !== "default" ? `klods-text-${v}` : void 0
  }
});
export {
  KlodsNode,
  a,
  activateTab,
  alert,
  article,
  audio,
  avatar,
  badge,
  bar,
  barList,
  blockquote,
  bottomNav,
  bottomNavItem,
  bottomNavMore,
  box,
  br,
  branchIcon,
  branchPlusIcon,
  breadcrumbs,
  builder,
  button,
  buttonGroup,
  card,
  cardBody,
  cardFooter,
  cardLink,
  cardTitle,
  center,
  chartColor,
  chartColorAt,
  chartList,
  chartPair,
  chat,
  chatBubble,
  chatNote,
  checkCircleIcon,
  checkbox,
  chevDownIcon,
  chevLeftIcon,
  chevRightIcon,
  chevUpIcon,
  classNames,
  clearToasts,
  clearToastsTrigger,
  closeIcon,
  closeModal,
  cluster,
  code,
  codeBlock,
  columnChart,
  content,
  copyButton,
  copyIcon,
  copyText,
  crumb,
  dangerCircleIcon,
  dd,
  details,
  div,
  dl,
  donut,
  downloadIcon,
  dt,
  editIcon,
  el,
  em,
  emptyState,
  externalLinkIcon,
  eyeIcon,
  eyeOffIcon,
  eyebrow,
  fetchIcon,
  field,
  fieldset,
  figcaption,
  figure,
  fill,
  folderIcon,
  footer,
  form,
  grid,
  h1,
  h2,
  h3,
  h4,
  h5,
  h6,
  header,
  hideTooltip,
  homeIcon,
  hr,
  iframe,
  img,
  infoCircleIcon,
  inlineCode,
  input,
  inputStack,
  isPropsArg,
  kbd,
  label,
  lead,
  legend,
  li,
  lineChart,
  link,
  list,
  listItem,
  mark,
  menu,
  menuIcon,
  menuItem,
  menuSeparator,
  mergeClasses,
  modal,
  modalActions,
  modalBody,
  modalClose,
  modalDismiss,
  modalHeader,
  modalPanel,
  modalTitle,
  modalTrigger,
  moreIcon,
  muted,
  nav,
  navLink,
  navList,
  navToggle,
  normalizeArgs,
  numeric,
  ol,
  openModal,
  optgroup,
  option,
  p,
  page,
  pagination,
  plusIcon,
  pre,
  progress,
  prose,
  push,
  radio,
  radioGroup,
  raw,
  row,
  samp,
  searchIcon,
  section,
  segmented,
  segmentedLink,
  segmentedNav,
  select,
  showMenu,
  showToast,
  showTooltip,
  sidebar,
  sidebarToggle,
  small,
  source,
  span,
  sparkline,
  spinner,
  spread,
  stack,
  stat,
  status,
  statusBar,
  statusBarItem,
  step,
  steps2 as steps,
  strong,
  sub,
  summary,
  sup,
  switchButton,
  switchInput,
  tabPanel,
  table,
  tableWrap,
  tabs,
  tagBuilder,
  tbody,
  td,
  text,
  textCenter,
  textarea,
  th,
  thead,
  time,
  toastTrigger,
  toc,
  tocItem,
  tocLink,
  toggleNav,
  toggleSidebar,
  toolbar,
  toolbarButton,
  toolbarGroup,
  tooltip,
  tr,
  trashIcon,
  typingDots,
  ul,
  uploadIcon,
  userIcon,
  varEl,
  video,
  warningIcon
};
