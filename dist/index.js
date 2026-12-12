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
function ee(e, t, n) {
	return 116 * h(l[3] * e + l[4] * t + l[5] * n) - 16;
}
//#endregion
//#region src/edit.ts
var g = Math.fround;
function _(e, t, n) {
	let r = t - 1;
	for (let i = 0; i < t - 1; i++) if (e[i + 1] >= n) {
		r = i;
		break;
	}
	return r < t - 1 && n > g(e[r] + g(g(e[r + 1] - e[r]) / 2)) && r++, r;
}
var v = (e, t) => t <= 0 || t >= e.size - 1;
function y(e, t, n) {
	let r = [...e.zones];
	return r[t] = n, {
		...e,
		zones: r
	};
}
function te(e, t) {
	let n = _(r(e), e.size, t);
	return v(e, n) ? null : n;
}
function ne(e, t) {
	return v(e, t) || e.zones[t] !== -1 ? e : y(e, t, r(e)[t]);
}
function b(e, t, n) {
	if (v(e, t)) return e;
	let i = r(e), a = g(n);
	return a > i[t - 1] && a < i[t + 1] ? a === e.zones[t] ? e : y(e, t, a) : e;
}
function re(e, t, n) {
	return v(e, t) ? e : b(e, t, r(e)[t] + n);
}
function ie(e, t) {
	let n = _(r(e), e.size, t);
	return v(e, n) || e.zones[n] === -1 ? null : y(e, n, -1);
}
var x = (e) => Math.min(24, Math.max(4, e));
function S(e, t) {
	let n = [...e.zones];
	return n[x(e.size)] = -1, {
		size: x(e.size + t),
		zones: n
	};
}
function ae(e, t) {
	let n = x(Math.round(t)), r = e;
	for (; r.size !== n;) r = S(r, Math.sign(n - r.size));
	return r;
}
function oe(e, t, n, r, i) {
	if (r) return Math.trunc(n / (1 / (t - 1)));
	for (let r = 0; r < t - 1; r++) if (n >= e[r] && n < e[r + 1]) return r;
	return i;
}
//#endregion
//#region src/params.ts
var C = "zones", w = `${C}.lab`, T = [
	"size",
	"zones",
	"active",
	"rzscale",
	"zoneMap"
], E = (e) => `${w}.${e}`, D = 7, O = 12;
function se(e) {
	let t = i(e);
	return Array.from({ length: 2 * O }, (e, n) => n < t.scale.length ? [t.scale[n], t.offset[n]] : [1, 0]).flat();
}
var ce = (e) => Array.from({ length: 4 * D }, (t, n) => n < 25 ? e.zones[n] : -1);
function k(e) {
	return {
		[E("size")]: e.size,
		[E("zones")]: ce(e),
		[E("active")]: +!n(e),
		[E("rzscale")]: i(e).rzscale,
		[E("zoneMap")]: se(e)
	};
}
var le = (e) => e === -1 || typeof e == "number" && e >= 0 && e <= 1;
function ue(e) {
	return typeof e == "number" && Number.isInteger(e) && e >= 4 && e <= 24 ? e : t.size;
}
function de(e) {
	return Array.isArray(e) && e.length === 4 * D && e.every(le) ? e.slice(0, 25) : [...t.zones];
}
function A(e) {
	return {
		size: ue(e[E("size")]),
		zones: de(e[E("zones")])
	};
}
var j = () => k(t), M, N;
function fe(e) {
	N = e, M = e.react;
}
var P = .3, F = .01, pe = .05, me = {
	ArrowRight: 1,
	ArrowUp: 1,
	ArrowLeft: -1,
	ArrowDown: -1
}, I = (e) => `L* ${Math.round(e * 100)}`, he = [
	"Lightness zones",
	"Scroll to change the number of zones",
	"Click a border to place a marker, then drag it",
	"Right-click a marker to remove it",
	"Arrow keys nudge a focused marker, Shift for a bigger step; Delete removes it"
], ge = (e) => {
	let t = Math.round(255 * Math.min(1, Math.max(0, e)));
	return `rgb(${t}, ${t}, ${t})`;
};
function _e(e, t, n) {
	let i = r(n);
	e.clearRect(0, 0, t, 30);
	let a = 1 / (n.size - 2), o = 30 * P;
	for (let r = 0; r < n.size - 1; r++) e.fillStyle = ge(a * r), e.fillRect(t * r / (n.size - 1), 0, t / (n.size - 1) + .5, o), e.fillRect(t * i[r], o, t * (i[r + 1] - i[r]) + .5, 21);
}
function ve({ params: e, onHover: t }) {
	let { useEffect: n, useRef: i, useState: a } = M, o = N.i18n.useT(), [s, c] = a(252), l = i(null);
	return n(() => {
		let e = l.current;
		if (!e || typeof ResizeObserver > "u") return;
		let t = new ResizeObserver((e) => {
			let t = Math.round(e[0].contentRect.width);
			t > 40 && c(t);
		});
		return t.observe(e), () => t.disconnect();
	}, []), n(() => {
		let t = l.current;
		if (!t) return;
		let n = window.devicePixelRatio || 1;
		t.width = Math.round(s * n), t.height = Math.round(30 * n);
		let r = t.getContext("2d");
		r && (r.setTransform(n, 0, 0, n, 0, 0), _e(r, s, e));
	}), /* @__PURE__ */ M.createElement("canvas", {
		ref: l,
		"aria-label": o("Zones drawn"),
		style: {
			display: "block",
			width: "100%",
			height: 30
		},
		onPointerMove: (n) => {
			let i = N.develop.framePoint(n.currentTarget, n.clientX, n.clientY), a = Math.min(1, Math.max(0, i.x / s)), o = i.y < 30 * P;
			t({
				zone: oe(r(e), e.size, a, o, -1),
				upper: o
			});
		},
		onPointerLeave: () => t(null)
	});
}
function ye(e) {
	let { useRef: t } = M, { MarkerStrip: n } = N.components, { params: i, onHover: a } = e, o = N.develop.useParamScope(), s = N.i18n.useT(), c = t(o);
	c.current = o;
	let l = t({
		placed: !1,
		moved: !1,
		border: 0
	}), u = r(i).slice(1, i.size - 1), d = () => A(c.current.getParams()), f = (e) => c.current.setParams(k(e)), p = (e, t) => c.current.commit(`Zones ${e}`, t === void 0 ? void 0 : { detail: t }), m = (e) => `Border ${e} at ${I(r(d())[e])}`, h = (e) => {
		let t = d(), n = ie(t, e);
		if (!n) return;
		let i = _(r(t), t.size, e);
		f(n), p("remove border", `Border ${i} removed`);
	};
	return /* @__PURE__ */ M.createElement(n, {
		label: s("Lightness zones"),
		handleLabels: u.map((e, t) => s("Border {number}", { number: t + 1 })),
		formatValue: I,
		values: u,
		min: 0,
		max: 1,
		keyStep: F,
		pressMoves: !1,
		revealOnHover: !0,
		ownKeys: "Delete Backspace",
		title: he.map((e) => s(e)).join("\n"),
		backdrop: /* @__PURE__ */ M.createElement(ve, {
			params: i,
			onHover: a
		}),
		pick: (e) => {
			let t = te(i, e);
			return t === null ? null : t - 1;
		},
		handleShown: (e) => i.zones[e + 1] !== -1,
		onGrab: (e) => {
			let t = d(), n = ne(t, e + 1);
			l.current = {
				placed: n !== t,
				moved: !1,
				border: e + 1
			}, n !== t && f(n);
		},
		onChange: (e, t) => {
			if (t === "span") return;
			let n = d(), r = b(n, t + 1, e[t]);
			r !== n && (f(r), l.current.moved = !0);
		},
		onCommit: () => {
			let { placed: e, moved: t, border: n } = l.current;
			l.current = {
				placed: !1,
				moved: !1,
				border: 0
			}, t ? p("move border", m(n)) : e && p("place border", m(n));
		},
		onHandleKeyDown: (e, t) => {
			let n = me[t.key];
			if (n !== void 0) {
				t.preventDefault();
				let r = d(), i = re(r, e + 1, n * (t.shiftKey ? pe : F));
				if (i === r) return;
				f(i), p("move border", m(e + 1));
			} else (t.key === "Delete" || t.key === "Backspace") && (t.preventDefault(), h(r(d())[e + 1]));
		},
		onContextMenu: (e, t) => {
			t.preventDefault(), h(e);
		},
		onWheel: (e) => {
			if (e.deltaY === 0) return;
			e.preventDefault();
			let t = d(), n = S(t, e.deltaY < 0 ? 1 : -1);
			n.size !== t.size && (f(n), p("number of zones"));
		}
	});
}
function be(e, t) {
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
		a[t * r + i] = ee(s / o, c / o, l / o);
	}
	return {
		L: a,
		width: r,
		height: i
	};
}
function xe(e, t) {
	return 20 * e / Math.max(1, t);
}
function Se(e) {
	let t = Math.max(1, Math.ceil(3 * e)), n = new Float32Array(2 * t + 1), r = 0;
	for (let i = -t; i <= t; i++) {
		let a = Math.exp(-(i * i) / (2 * e * e));
		n[i + t] = a, r += a;
	}
	return n.map((e) => e / r);
}
function L(e, t, n, r) {
	if (!(r > .05)) return e.map((e) => Math.min(100, Math.max(0, e)));
	let i = Se(r), a = (i.length - 1) / 2, o = new Float32Array(e.length);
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
function R(e, t) {
	let n = t - 2;
	return Uint8Array.from(e, (e) => {
		let r = Math.fround(Math.fround(e * (t - 1)) / 100);
		return Math.trunc(r > 0 ? r < n ? r : n : 0);
	});
}
function Ce(e, t, n) {
	let r = new Uint8ClampedArray(e.length * 4);
	return e.forEach((e, i) => {
		let a = Math.trunc(255 * Math.min(1, Math.max(0, 1 / (t - 1) * e))), o = e === n;
		r[4 * i] = o ? 255 : a, r[4 * i + 1] = o ? 255 : a, r[4 * i + 2] = o ? 0 : a, r[4 * i + 3] = 255;
	}), r;
}
function we(e, t) {
	return e.map((e) => s(t, e));
}
var Te = {
	encoding: "linear",
	primaries: "rec709"
}, Ee = `${w}.`;
function z(e) {
	if (!e.photoId) return null;
	let t = {};
	for (let n of Object.keys(e.paramBag)) n.startsWith(Ee) || (t[n] = e.paramBag[n]);
	return {
		photoId: e.photoId,
		params: e.previewParams ?? e.params,
		bag: t
	};
}
function B(e, t) {
	if (e.photoId !== t.photoId || e.params !== t.params) return !1;
	let n = Object.keys(e.bag);
	return n.length === Object.keys(t.bag).length && n.every((n) => Object.hasOwn(t.bag, n) && e.bag[n] === t.bag[n]);
}
var V = (e, t) => Math.max(e, t);
function De(e, t, n) {
	let r = be(t, 320);
	return {
		photoId: e,
		frame: r,
		sigma: xe(V(r.width, r.height), n)
	};
}
function Oe(e, t) {
	let n = e.sourceSize;
	return V(n.fullWidth, n.fullHeight) || V(n.width, n.height) || V(t.width, t.height);
}
function ke(e) {
	let t = e.throttleMs ?? 150, n = !1, r = !1, i = !1, a = null, o = -Infinity, s = null, c = e.develop.getState(), l = !1, u = (t, n) => {
		s = n, e.publish(t);
	}, d = (e) => {
		let t = z(e), n = z(c);
		return e.paramBag !== c.paramBag && !!t && !!n && B(t, n);
	}, f = () => {
		a = null;
		let t = e.develop.getState(), d = z(t);
		if (n || !d || !l && s && B(s, d)) return;
		l = !1, c = t;
		let f = d.photoId, m = () => !n && e.develop.getState().photoId === f;
		r = !0, o = Date.now(), e.capture(f, d.params).then((t) => {
			m() && u(t ? De(f, t, Oe(e.develop.getState(), t)) : null, d);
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
function Ae(e, t) {
	let n = N.develop.renderPhotoFloatFrame;
	return n ? n(e, t, {
		paramBag: j(),
		space: Te,
		point: "pre-output"
	}) : Promise.resolve(null);
}
var H = null, U = /* @__PURE__ */ new Set();
function W(e) {
	H = e;
	for (let e of U) e();
}
var G = 0, K = null;
function je() {
	return M.useEffect(() => (G++ === 0 && (K = ke({
		develop: N.stores.useDevelopStore,
		capture: Ae,
		publish: W
	})), () => {
		--G > 0 || (K?.(), K = null, W(null));
	}), []), M.useSyncExternalStore((e) => (U.add(e), () => void U.delete(e)), () => H);
}
//#endregion
//#region src/ZonePreview.tsx
var Me = 220;
function Ne(e) {
	let { useEffect: t, useMemo: n, useRef: r } = M, { params: a, zone: o, output: s } = e, c = N.i18n.useT(), l = je(), u = r(null), d = a.zones.join(","), f = n(() => {
		if (!l) return null;
		let { L: e, width: t, height: n } = l.frame;
		return R(L(e, t, n, l.sigma), a.size);
	}, [l, a.size]), p = n(() => {
		if (!l) return null;
		let { L: e, width: t, height: n } = l.frame;
		return R(L(we(e, i(a)), t, n, l.sigma), a.size);
	}, [
		l,
		a.size,
		d
	]), m = s ? p : f;
	return t(() => {
		let e = u.current;
		if (!e || !l || !m) return;
		let { width: t, height: n } = l.frame;
		e.width = t, e.height = n;
		let r = e.getContext("2d");
		r && r.putImageData(new ImageData(Ce(m, a.size, o), t, n), 0, 0);
	}), l ? /* @__PURE__ */ M.createElement("canvas", {
		ref: u,
		"aria-label": c("Zone preview"),
		"data-zones": s ? "output" : "input",
		"data-zone": String(o),
		width: l.frame.width,
		height: l.frame.height,
		style: {
			display: "block",
			margin: "0 auto",
			maxWidth: "100%",
			maxHeight: Me,
			border: `1px solid ${N.ui.tokens.borderSubtle}`
		}
	}) : /* @__PURE__ */ M.createElement("div", { style: {
		padding: "24px 0",
		textAlign: "center"
	} }, /* @__PURE__ */ M.createElement(N.ui.Text, { tone: "muted" }, c("The zones appear here once the photo has rendered.")));
}
//#endregion
//#region src/Panel.tsx
function q() {
	let { useState: e } = M, { Slider: t } = N.components, { Stack: n } = N.ui, r = N.develop.useParamScope(), i = N.i18n.useT(), a = A(r.getParams()), [o, s] = e(null), [c, l] = e(!1);
	return /* @__PURE__ */ M.createElement(n, {
		gap: 6,
		style: r.maskId === null ? { padding: 12 } : void 0
	}, r.maskId === null ? /* @__PURE__ */ M.createElement(Ne, {
		params: a,
		zone: o ? o.zone : -1,
		output: c
	}) : null, /* @__PURE__ */ M.createElement(ye, {
		params: a,
		onHover: (e) => {
			s(e), e && l(e.upper);
		}
	}), /* @__PURE__ */ M.createElement(t, {
		label: i("Zones"),
		value: a.size,
		min: 4,
		max: 24,
		step: 1,
		defaultValue: 10,
		onChange: (e) => r.setParams(k(ae(A(r.getParams()), e))),
		onCommit: () => r.commit("Zones number of zones")
	}));
}
//#endregion
//#region src/stage.ts
function J(e) {
	let t = e.toPrecision(10);
	return t.includes("e") ? e.toFixed(12) : t;
}
function Y(e) {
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
	].map((t) => J(e[t])).join(", ")})`;
}
var Pe = J(f), Fe = J(m), X = J(p), Z = `vec3(${c.map(J).join(", ")})`, Ie = `
vec3 zsDecode(vec3 y) {
  vec3 a = abs(y);
  return sign(y) * mix(a / 12.92, pow((a + 0.055) / 1.055, vec3(2.4)), step(0.04045, a));
}
vec3 zsEncode(vec3 x) {
  vec3 a = abs(x);
  return sign(x) * mix(a * 12.92, 1.055 * pow(a, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, a));
}
float zsF(float t) {
  return t > ${Pe} ? pow(t, 1.0 / 3.0) : (${X} * t + 16.0) / 116.0;
}
float zsFInv(float f) {
  return f > ${Fe} ? f * f * f : (116.0 * f - 16.0) / ${X};
}
vec3 zsLab(vec3 rgb) {
  const mat3 toXyz = ${Y(l)};
  vec3 r = (toXyz * rgb) / ${Z};
  vec3 f = vec3(zsF(r.x), zsF(r.y), zsF(r.z));
  return vec3(116.0 * f.y - 16.0, 500.0 * (f.x - f.y), 200.0 * (f.y - f.z));
}
vec3 zsRgb(vec3 lab) {
  const mat3 toRgb = ${Y(d)};
  float fy = (lab.x + 16.0) / 116.0;
  float fx = lab.y / 500.0 + fy;
  float fz = fy - lab.z / 200.0;
  return toRgb * (vec3(zsFInv(fx), zsFInv(fy), zsFInv(fz)) * ${Z});
}
`, Le = "\n{\n  if (active != 0) {\n    vec3 zsPix = zsLab(zsDecode(c));\n    float zsTop = float(clamp(size, 4, 24) - 2);\n    float zsV = zsPix.x * rzscale;\n    int zsZone = int(zsV > 0.0 ? (zsV < zsTop ? zsV : zsTop) : 0.0);\n    vec4 zsRow = zoneMap[zsZone / 2];\n    vec2 zsLine = (zsZone & 1) == 0 ? zsRow.xy : zsRow.zw;\n    float zsGain = (zsZone > 0 ? zsLine.y / zsPix.x : 0.0) + zsLine.x;\n    c = zsEncode(zsRgb(zsPix * zsGain));\n  }\n}\n", Re = {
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
}, Q = [
	"active",
	"rzscale",
	"zoneMap"
], ze = {
	size: "zones",
	zones: "zone borders",
	active: "active",
	rzscale: "zone scale",
	zoneMap: "zone lines"
};
function Be() {
	let e = k(t);
	return T.map((t) => {
		let n = e[E(t)], r = ze[t], i = Q.includes(t), a = Re[t];
		return a ? {
			key: t,
			glslType: a.glslType,
			default: n,
			label: r,
			range: a.range,
			...i && { computed: i }
		} : {
			key: t,
			glslType: "vec4",
			length: t === "zones" ? D : O,
			default: n,
			label: r,
			...i && { computed: i }
		};
	});
}
function Ve() {
	return {
		id: w,
		name: "Zones",
		phase: "display-adjust",
		priority: 99,
		space: { encoding: "perceptual" },
		glsl: Le,
		helpers: Ie,
		uniforms: Be(),
		presetScope: "global",
		mask: { maskable: !0 },
		computeUniforms: ({ paramBag: e }) => {
			let t = k(A(e));
			return Object.fromEntries(Q.map((e) => [e, t[E(e)]]));
		},
		dormantWhen: { active: 0 },
		after: ["tone-levels.levels"]
	};
}
//#endregion
//#region src/index.tsx
var He = `${C}.panel`, $ = null;
function Ue() {
	let e = N.stores.useDevelopStore.getState();
	e.setDynParams(j()), e.commitEdit("Zones reset", { detail: "All settings" });
}
function We(e) {
	fe(e), $ = e, e.registerProcessingStage(Ve()), e.registerPanel({
		id: He,
		title: "Zones",
		component: q,
		defaultDock: {
			module: "develop",
			direction: "right",
			width: 268
		},
		modules: ["develop"],
		onReset: Ue,
		mask: {
			component: q,
			owns: T.map(E)
		}
	});
}
function Ge() {
	let e = $;
	if (e) {
		$ = null;
		try {
			e.unregisterProcessingStage(w);
		} catch (e) {
			console.warn("[zones] deactivate failed:", e);
		}
	}
}
//#endregion
export { He as PANEL_ID, We as activate, Ge as deactivate };

//# sourceMappingURL=index.js.map