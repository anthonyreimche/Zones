//#region src/model.ts
var e = Math.fround, t = {
	size: 10,
	zones: Array.from({ length: 25 }, () => -1)
};
function n(e) {
	for (let t = 1; t < e.size - 1; t++) if (e.zones[t] !== -1) return !1;
	return !0;
}
function r(t) {
	let n = Array(t.size).fill(-1), r = 0, i = 0;
	for (let a = 0; a < t.size; a++) if (a > 0 && a < t.size - 1 && t.zones[a] === -1) r++;
	else {
		n[a] = a === 0 ? 0 : a === t.size - 1 ? 1 : e(t.zones[a]);
		for (let t = 1; t <= r; t++) {
			let o = e(e(n[a] - n[i]) / (r + 1));
			n[i + t] = e(n[i] + e(o * t));
		}
		i = a, r = 0;
	}
	return n;
}
function i(t) {
	let n = r(t), i = t.size, a = [], o = [];
	for (let t = 0; t < i - 1; t++) a.push(e(e(n[t + 1] - n[t]) * (i - 1))), o.push(e(100 * e(e((t + 1) * n[t]) - e(t * n[t + 1]))));
	return {
		size: i,
		rzscale: e((i - 1) / 100),
		scale: a,
		offset: o
	};
}
function a(t, n) {
	let r = e(n * t.rzscale), i = t.size - 2;
	return Math.trunc(r > 0 ? r < i ? r : i : 0);
}
function o(t, n) {
	let r = a(t, n);
	return e((r > 0 ? e(t.offset[r] / n) : 0) + t.scale[r]);
}
function s(t, n) {
	let r = e(n);
	return e(r * o(t, r));
}
var c = [
	.9642,
	1,
	.8249
], l = [
	.4360747,
	.3850649,
	.1430804,
	.2225045,
	.7168786,
	.0606169,
	.0139322,
	.0971045,
	.7141733
];
function u(e) {
	let [t, n, r, i, a, o, s, c, l] = e, u = a * l - o * c, d = -(i * l - o * s), f = i * c - a * s, p = t * u + n * d + r * f;
	return [
		u / p,
		-(n * l - r * c) / p,
		(n * o - r * a) / p,
		d / p,
		(t * l - r * s) / p,
		-(t * o - r * i) / p,
		f / p,
		-(t * c - n * s) / p,
		(t * a - n * i) / p
	];
}
var d = u(l), f = 216 / 24389, p = 24389 / 27, m = Math.cbrt(f), h = (e) => e > .008856451679035631 ? Math.cbrt(e) : (p * e + 16) / 116;
function g(e, t, n) {
	return 116 * h(l[3] * e + l[4] * t + l[5] * n) - 16;
}
//#endregion
//#region src/edit.ts
var _ = Math.fround;
function v(e, t, n) {
	let r = t - 1;
	for (let i = 0; i < t - 1; i++) if (e[i + 1] >= n) {
		r = i;
		break;
	}
	return r < t - 1 && n > _(e[r] + _(_(e[r + 1] - e[r]) / 2)) && r++, r;
}
var y = (e, t) => t <= 0 || t >= e.size - 1;
function b(e, t, n) {
	let r = [...e.zones];
	return r[t] = n, {
		...e,
		zones: r
	};
}
function ee(e, t) {
	let n = r(e), i = v(n, e.size, t);
	return y(e, i) ? null : e.zones[i] === -1 ? {
		border: i,
		params: b(e, i, n[i]),
		changed: !0
	} : {
		border: i,
		params: e,
		changed: !1
	};
}
function x(e, t, n) {
	if (y(e, t)) return e;
	let i = r(e), a = _(n);
	return a > i[t - 1] && a < i[t + 1] ? a === e.zones[t] ? e : b(e, t, a) : e;
}
function te(e, t, n) {
	return y(e, t) ? e : x(e, t, r(e)[t] + n);
}
function S(e, t) {
	let n = v(r(e), e.size, t);
	return y(e, n) || e.zones[n] === -1 ? null : b(e, n, -1);
}
var C = (e) => Math.min(24, Math.max(4, e));
function w(e, t) {
	let n = [...e.zones];
	return n[C(e.size)] = -1, {
		size: C(e.size + t),
		zones: n
	};
}
function T(e, t) {
	let n = C(Math.round(t)), r = e;
	for (; r.size !== n;) r = w(r, Math.sign(n - r.size));
	return r;
}
function E(e, t, n, r, i) {
	let a = [];
	for (let o = 1; o < e.size - 1; o++) {
		let s = n === null ? NaN : n / r;
		if (!(s > t[o] - (t[o] - t[o - 1]) / 2 && s < t[o] + (t[o + 1] - t[o]) / 2) && e.zones[o] === -1) continue;
		let c = r * t[o], l = n !== null && c - i / 2 < n && c + i / 2 > n;
		a.push({
			border: o,
			filled: l
		});
	}
	return a;
}
function ne(e, t, n, r, i) {
	if (r) return Math.trunc(n / (1 / (t - 1)));
	for (let r = 0; r < t - 1; r++) if (n >= e[r] && n < e[r + 1]) return r;
	return i;
}
//#endregion
//#region src/params.ts
var D = "zones", O = `${D}.lab`, k = [
	"size",
	"zones",
	"active",
	"rzscale",
	"zoneMap"
], A = (e) => `${O}.${e}`, j = 7, M = 12;
function re(e) {
	let t = i(e);
	return Array.from({ length: 2 * M }, (e, n) => n < t.scale.length ? [t.scale[n], t.offset[n]] : [1, 0]).flat();
}
var ie = (e) => Array.from({ length: 4 * j }, (t, n) => n < 25 ? e.zones[n] : -1);
function N(e) {
	return {
		[A("size")]: e.size,
		[A("zones")]: ie(e),
		[A("active")]: +!n(e),
		[A("rzscale")]: i(e).rzscale,
		[A("zoneMap")]: re(e)
	};
}
var ae = (e) => e === -1 || typeof e == "number" && e >= 0 && e <= 1;
function oe(e) {
	return typeof e == "number" && Number.isInteger(e) && e >= 4 && e <= 24 ? e : t.size;
}
function se(e) {
	return Array.isArray(e) && e.length === 4 * j && e.every(ae) ? e.slice(0, 25) : [...t.zones];
}
function P(e) {
	return {
		size: oe(e[A("size")]),
		zones: se(e[A("zones")])
	};
}
var F = () => N(t), I, L;
function ce(e) {
	L = e, I = e.react;
}
var R = .3, z = 7, le = .01, ue = .05, B = "Lightness zones\nScroll to change the number of zones\nClick a border to place a marker, then drag it\nRight-click a marker to remove it", de = "Arrow keys nudge the grabbed border, Shift for a bigger step\nDelete removes its marker", fe = (e) => {
	let t = Math.round(255 * Math.min(1, Math.max(0, e)));
	return `rgb(${t}, ${t}, ${t})`;
};
function pe(e, t, n, i, a) {
	let o = t - 10, s = r(n);
	e.clearRect(0, 0, t, 40);
	let c = 1 / (n.size - 2), l = 30 * R;
	for (let t = 0; t < n.size - 1; t++) e.fillStyle = fe(c * t), e.fillRect(5 + o * t / (n.size - 1), 5, o / (n.size - 1) + .5, l), e.fillRect(5 + o * s[t], 14, o * (s[t + 1] - s[t]) + .5, 21);
	e.lineWidth = 1, e.strokeStyle = a.border, e.strokeRect(5.5, 5.5, o - 1, 29), e.fillStyle = a.textMuted, e.strokeStyle = a.textMuted;
	for (let t of E(n, s, i, o, z)) {
		let n = 5 + o * s[t.border];
		e.beginPath(), e.moveTo(n - z / 2, 39), e.lineTo(n, 32), e.lineTo(n + z / 2, 39), e.closePath(), t.filled ? e.fill() : e.stroke();
	}
}
function me(e) {
	let { useEffect: t, useRef: n, useState: i } = I, { params: a, onHover: o } = e, s = L.develop.useParamScope(), c = L.ui.useResolvedTokens(), l = L.accessibility.useKeyboardCanvasEditing(), u = n(s);
	u.current = s;
	let [d, f] = i(252), [p, m] = i(null), h = n(null), g = n(null), _ = n(null), v = n(-1), y = d - 10;
	t(() => {
		let e = h.current;
		if (!e || typeof ResizeObserver > "u") return;
		let t = new ResizeObserver((e) => {
			let t = Math.round(e[0].contentRect.width);
			t > 40 && f(t);
		});
		return t.observe(e), () => t.disconnect();
	}, []), t(() => {
		let e = g.current;
		if (!e) return;
		let t = window.devicePixelRatio || 1;
		e.width = Math.round(d * t), e.height = Math.round(40 * t);
		let n = e.getContext("2d");
		n && (n.setTransform(t, 0, 0, t, 0, 0), pe(n, d, a, p, c));
	});
	let b = () => P(u.current.getParams()), C = (e) => u.current.setParams(N(e)), T = (e) => u.current.commit(`Zones ${e}`);
	t(() => {
		let e = g.current;
		if (!e) return;
		let t = (e) => {
			if (e.deltaY === 0) return;
			e.preventDefault();
			let t = b(), n = w(t, e.deltaY < 0 ? 1 : -1);
			n.size !== t.size && (C(n), T("number of zones"));
		};
		return e.addEventListener("wheel", t, { passive: !1 }), () => e.removeEventListener("wheel", t);
	}, []);
	let E = (e) => {
		let t = L.develop.framePoint(e.currentTarget, e.clientX, e.clientY), n = Math.min(y, Math.max(0, t.x - 5)), r = t.y - 5;
		return {
			px: n,
			x: n / y,
			upper: r < 30 * R
		};
	}, D = (e) => {
		if (e.button !== 0) return;
		let { x: t } = E(e), n = ee(b(), t);
		n && (e.currentTarget.setPointerCapture?.(e.pointerId), n.changed && C(n.params), v.current = n.border, _.current = {
			border: n.border,
			placed: n.changed,
			moved: !1
		});
	}, O = (e) => {
		let { px: t, x: n, upper: i } = E(e), a = _.current;
		if (a) {
			let e = b(), t = x(e, a.border, n);
			if (t === e) return;
			C(t), a.moved = !0;
			return;
		}
		m(t);
		let s = b();
		o({
			zone: ne(r(s), s.size, n, i, -1),
			upper: i
		});
	}, k = (e) => {
		let t = _.current;
		_.current = null, e.currentTarget.releasePointerCapture?.(e.pointerId), t?.moved ? T("move border") : t?.placed && T("place border");
	};
	return /* @__PURE__ */ I.createElement("div", {
		ref: h,
		style: { width: "100%" }
	}, /* @__PURE__ */ I.createElement("canvas", {
		ref: g,
		"aria-label": "Lightness zones",
		title: l ? `${B}\n${de}` : B,
		tabIndex: l ? 0 : void 0,
		"data-keyboard-capture": l ? "" : void 0,
		style: {
			display: "block",
			width: "100%",
			height: 40,
			touchAction: "none"
		},
		onPointerDown: D,
		onPointerMove: O,
		onPointerUp: k,
		onPointerCancel: k,
		onPointerLeave: () => {
			_.current || (m(null), o(null));
		},
		onContextMenu: (e) => {
			e.preventDefault();
			let t = S(b(), E(e).x);
			t && (C(t), T("remove border"));
		},
		onKeyDown: (e) => {
			if (!l) return;
			let t = v.current, n = b();
			if (t <= 0 || t >= n.size - 1) return;
			let i = e.shiftKey ? ue : le, a = e.key === "ArrowRight" || e.key === "ArrowUp" ? i : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -i : 0;
			if (a !== 0) {
				e.preventDefault();
				let r = te(n, t, a);
				if (r === n) return;
				C(r), T("move border");
			} else if (e.key === "Delete" || e.key === "Backspace") {
				e.preventDefault();
				let i = S(n, r(n)[t]);
				if (!i) return;
				C(i), T("remove border");
			}
		}
	}));
}
function he(e, t) {
	let n = Math.max(1, Math.ceil(Math.max(e.width, e.height) / t)), r = Math.max(1, Math.floor(e.width / n)), i = Math.max(1, Math.floor(e.height / n)), a = new Float32Array(r * i), o = n * n;
	for (let t = 0; t < i; t++) for (let i = 0; i < r; i++) {
		let s = 0, c = 0, l = 0;
		for (let r = 0; r < n; r++) {
			let a = (t * n + r) * e.width;
			for (let t = 0; t < n; t++) {
				let r = 4 * (a + i * n + t);
				s += e.data[r], c += e.data[r + 1], l += e.data[r + 2];
			}
		}
		a[t * r + i] = g(s / o, c / o, l / o);
	}
	return {
		L: a,
		width: r,
		height: i
	};
}
function ge(e, t) {
	return 20 * e / Math.max(1, t);
}
function _e(e) {
	let t = Math.max(1, Math.ceil(3 * e)), n = new Float32Array(2 * t + 1), r = 0;
	for (let i = -t; i <= t; i++) {
		let a = Math.exp(-(i * i) / (2 * e * e));
		n[i + t] = a, r += a;
	}
	return n.map((e) => e / r);
}
function V(e, t, n, r) {
	if (!(r > .05)) return e.map((e) => Math.min(100, Math.max(0, e)));
	let i = _e(r), a = (i.length - 1) / 2, o = new Float32Array(e.length);
	for (let r = 0; r < n; r++) {
		let n = r * t;
		for (let r = 0; r < t; r++) {
			let s = 0;
			for (let o = -a; o <= a; o++) s += i[o + a] * e[n + Math.min(t - 1, Math.max(0, r + o))];
			o[n + r] = s;
		}
	}
	let s = new Float32Array(e.length);
	for (let e = 0; e < n; e++) for (let r = 0; r < t; r++) {
		let c = 0;
		for (let s = -a; s <= a; s++) c += i[s + a] * o[Math.min(n - 1, Math.max(0, e + s)) * t + r];
		s[e * t + r] = Math.min(100, Math.max(0, c));
	}
	return s;
}
function H(e, t) {
	let n = t - 2;
	return Uint8Array.from(e, (e) => {
		let r = Math.fround(Math.fround(e * (t - 1)) / 100);
		return Math.trunc(r > 0 ? r < n ? r : n : 0);
	});
}
function ve(e, t, n) {
	let r = new Uint8ClampedArray(e.length * 4);
	return e.forEach((e, i) => {
		let a = Math.trunc(255 * Math.min(1, Math.max(0, 1 / (t - 1) * e))), o = e === n;
		r[4 * i] = o ? 255 : a, r[4 * i + 1] = o ? 255 : a, r[4 * i + 2] = o ? 0 : a, r[4 * i + 3] = 255;
	}), r;
}
function ye(e, t) {
	return e.map((e) => s(t, e));
}
var be = {
	encoding: "linear",
	primaries: "rec709"
}, xe = `${O}.`;
function U(e) {
	if (!e.photoId) return null;
	let t = {};
	for (let n of Object.keys(e.paramBag)) n.startsWith(xe) || (t[n] = e.paramBag[n]);
	return {
		photoId: e.photoId,
		params: e.previewParams ?? e.params,
		bag: t
	};
}
function W(e, t) {
	if (e.photoId !== t.photoId || e.params !== t.params) return !1;
	let n = Object.keys(e.bag);
	return n.length === Object.keys(t.bag).length && n.every((n) => Object.hasOwn(t.bag, n) && e.bag[n] === t.bag[n]);
}
var G = (e, t) => Math.max(e, t);
function Se(e, t, n) {
	let r = he(t, 320);
	return {
		photoId: e,
		frame: r,
		sigma: ge(G(r.width, r.height), n)
	};
}
function Ce(e, t) {
	let n = e.sourceSize;
	return G(n.fullWidth, n.fullHeight) || G(n.width, n.height) || G(t.width, t.height);
}
function we(e) {
	let t = e.throttleMs ?? 150, n = !1, r = !1, i = !1, a = null, o = -Infinity, s = null, c = e.develop.getState(), l = !1, u = (t, n) => {
		s = n, e.publish(t);
	}, d = (e) => {
		let t = U(e), n = U(c);
		return e.paramBag !== c.paramBag && !!t && !!n && W(t, n);
	}, f = () => {
		a = null;
		let t = e.develop.getState(), d = U(t);
		if (n || !d || !l && s && W(s, d)) return;
		l = !1, c = t;
		let f = d.photoId, m = () => !n && e.develop.getState().photoId === f;
		r = !0, o = Date.now(), e.capture(f, d.params).then((t) => {
			m() && u(t ? Se(f, t, Ce(e.develop.getState(), t)) : null, d);
		}).catch((e) => {
			console.warn("[zones] preview capture failed:", e), m() && u(null, null);
		}).finally(() => {
			r = !1, i && !n && (i = !1, p());
		});
	}, p = () => {
		n || (r ? i = !0 : a === null && (a = setTimeout(f, Math.max(0, t - (Date.now() - o)))));
	}, m = e.develop.subscribe((e, t) => {
		e.photoId !== t.photoId && !e.photoId ? (i = !1, a !== null && (clearTimeout(a), a = null), u(null, null)) : e.photoId && (e.histogram !== t.histogram || e.photoId !== t.photoId) && (d(e) || (l = !0), c = e, p());
	});
	return p(), () => {
		n = !0, m(), a !== null && clearTimeout(a), a = null;
	};
}
function Te(e, t) {
	let n = L.develop.renderPhotoFloatFrame;
	return n ? n(e, t, {
		paramBag: F(),
		space: be,
		point: "pre-output"
	}) : Promise.resolve(null);
}
var K = null, q = /* @__PURE__ */ new Set();
function J(e) {
	K = e;
	for (let e of q) e();
}
var Y = 0, X = null;
function Ee() {
	return I.useEffect(() => (Y++ === 0 && (X = we({
		develop: L.stores.useDevelopStore,
		capture: Te,
		publish: J
	})), () => {
		--Y > 0 || (X?.(), X = null, J(null));
	}), []), I.useSyncExternalStore((e) => (q.add(e), () => void q.delete(e)), () => K);
}
//#endregion
//#region src/ZonePreview.tsx
var De = 220;
function Oe(e) {
	let { useEffect: t, useMemo: n, useRef: r } = I, { params: a, zone: o, output: s } = e, c = Ee(), l = r(null), u = a.zones.join(","), d = n(() => {
		if (!c) return null;
		let { L: e, width: t, height: n } = c.frame;
		return H(V(e, t, n, c.sigma), a.size);
	}, [c, a.size]), f = n(() => {
		if (!c) return null;
		let { L: e, width: t, height: n } = c.frame;
		return H(V(ye(e, i(a)), t, n, c.sigma), a.size);
	}, [
		c,
		a.size,
		u
	]), p = s ? f : d;
	return t(() => {
		let e = l.current;
		if (!e || !c || !p) return;
		let { width: t, height: n } = c.frame;
		e.width = t, e.height = n;
		let r = e.getContext("2d");
		r && r.putImageData(new ImageData(ve(p, a.size, o), t, n), 0, 0);
	}), c ? /* @__PURE__ */ I.createElement("canvas", {
		ref: l,
		"aria-label": "Zone preview",
		"data-zones": s ? "output" : "input",
		"data-zone": String(o),
		width: c.frame.width,
		height: c.frame.height,
		style: {
			display: "block",
			margin: "0 auto",
			maxWidth: "100%",
			maxHeight: De,
			border: `1px solid ${L.ui.tokens.borderSubtle}`
		}
	}) : /* @__PURE__ */ I.createElement("div", { style: {
		padding: "24px 0",
		textAlign: "center"
	} }, /* @__PURE__ */ I.createElement(L.ui.Text, { tone: "muted" }, "The zones appear here once the photo has rendered."));
}
//#endregion
//#region src/Panel.tsx
function Z() {
	let { useState: e } = I, { Slider: t } = L.components, { Stack: n } = L.ui, r = L.develop.useParamScope(), i = P(r.getParams()), [a, o] = e(null), [s, c] = e(!1);
	return /* @__PURE__ */ I.createElement(n, {
		gap: 6,
		style: r.maskId === null ? { padding: 12 } : void 0
	}, r.maskId === null ? /* @__PURE__ */ I.createElement(Oe, {
		params: i,
		zone: a ? a.zone : -1,
		output: s
	}) : null, /* @__PURE__ */ I.createElement(me, {
		params: i,
		onHover: (e) => {
			o(e), e && c(e.upper);
		}
	}), /* @__PURE__ */ I.createElement(t, {
		label: "Zones",
		value: i.size,
		min: 4,
		max: 24,
		step: 1,
		defaultValue: 10,
		onChange: (e) => r.setParams(N(T(P(r.getParams()), e))),
		onCommit: () => r.commit("Zones number of zones")
	}));
}
//#endregion
//#region src/stage.ts
function Q(e) {
	let t = e.toPrecision(10);
	return t.includes("e") ? e.toFixed(12) : t;
}
function ke(e) {
	return `mat3(${[
		0,
		3,
		6,
		1,
		4,
		7,
		2,
		5,
		8
	].map((t) => Q(e[t])).join(", ")})`;
}
var Ae = Q(f), je = Q(m), Me = Q(p), Ne = `vec3(${c.map(Q).join(", ")})`, Pe = `
vec3 zsDecode(vec3 y) {
  vec3 a = abs(y);
  return sign(y) * mix(a / 12.92, pow((a + 0.055) / 1.055, vec3(2.4)), step(0.04045, a));
}
vec3 zsEncode(vec3 x) {
  vec3 a = abs(x);
  return sign(x) * mix(a * 12.92, 1.055 * pow(a, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, a));
}
float zsF(float t) {
  return t > ${Ae} ? pow(t, 1.0 / 3.0) : (${Me} * t + 16.0) / 116.0;
}
float zsFInv(float f) {
  return f > ${je} ? f * f * f : (116.0 * f - 16.0) / ${Me};
}
vec3 zsLab(vec3 rgb) {
  const mat3 toXyz = ${ke(l)};
  vec3 r = (toXyz * rgb) / ${Ne};
  vec3 f = vec3(zsF(r.x), zsF(r.y), zsF(r.z));
  return vec3(116.0 * f.y - 16.0, 500.0 * (f.x - f.y), 200.0 * (f.y - f.z));
}
vec3 zsRgb(vec3 lab) {
  const mat3 toRgb = ${ke(d)};
  float fy = (lab.x + 16.0) / 116.0;
  float fx = lab.y / 500.0 + fy;
  float fz = fy - lab.z / 200.0;
  return toRgb * (vec3(zsFInv(fx), zsFInv(fy), zsFInv(fz)) * ${Ne});
}
`, Fe = "\n{\n  if (active != 0) {\n    vec3 zsPix = zsLab(zsDecode(c));\n    float zsTop = float(clamp(size, 4, 24) - 2);\n    float zsV = zsPix.x * rzscale;\n    int zsZone = int(zsV > 0.0 ? (zsV < zsTop ? zsV : zsTop) : 0.0);\n    vec4 zsRow = zoneMap[zsZone / 2];\n    vec2 zsLine = (zsZone & 1) == 0 ? zsRow.xy : zsRow.zw;\n    float zsGain = (zsZone > 0 ? zsLine.y / zsPix.x : 0.0) + zsLine.x;\n    c = zsEncode(zsRgb(zsPix * zsGain));\n  }\n}\n", Ie = {
	size: {
		glslType: "int",
		range: {
			min: 4,
			max: 24,
			step: 1
		}
	},
	active: {
		glslType: "int",
		range: {
			min: 0,
			max: 1,
			step: 1
		}
	},
	rzscale: {
		glslType: "float",
		range: {
			min: 0,
			max: 1
		}
	}
}, Le = {
	size: "zones",
	zones: "zone borders",
	active: "active",
	rzscale: "zone scale",
	zoneMap: "zone lines"
};
function Re() {
	let e = N(t);
	return k.map((t) => {
		let n = e[A(t)], r = Le[t], i = Ie[t];
		return i ? {
			key: t,
			glslType: i.glslType,
			default: n,
			label: r,
			range: i.range
		} : {
			key: t,
			glslType: "vec4",
			length: t === "zones" ? j : M,
			default: n,
			label: r
		};
	});
}
function ze() {
	return {
		id: O,
		name: "Zones",
		phase: "display-adjust",
		priority: 99,
		space: { encoding: "perceptual" },
		glsl: Fe,
		helpers: Pe,
		uniforms: Re(),
		presetScope: "global",
		mask: { maskable: !0 },
		dormantWhen: { active: 0 },
		after: ["tone-levels.levels"]
	};
}
//#endregion
//#region src/index.tsx
var Be = `${D}.panel`, $ = null;
function Ve() {
	let e = L.stores.useDevelopStore.getState();
	e.setDynParams(F()), e.commitEdit("Zones reset");
}
function He(e) {
	ce(e), $ = e, e.registerProcessingStage(ze()), e.registerPanel({
		id: Be,
		title: "Zones",
		component: Z,
		defaultDock: {
			module: "develop",
			direction: "right",
			width: 268
		},
		modules: ["develop"],
		onReset: Ve,
		mask: {
			component: Z,
			owns: k.map(A)
		}
	});
}
function Ue() {
	let e = $;
	if (e) {
		$ = null;
		try {
			e.unregisterProcessingStage(O);
		} catch (e) {
			console.warn("[zones] deactivate failed:", e);
		}
	}
}
//#endregion
export { Be as PANEL_ID, He as activate, Ue as deactivate };

//# sourceMappingURL=index.js.map