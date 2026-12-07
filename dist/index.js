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
var d = u(l), f = 216 / 24389, p = 24389 / 27, m = Math.cbrt(f), ee = (e) => e > .008856451679035631 ? Math.cbrt(e) : (p * e + 16) / 116;
function te(e, t, n) {
	return 116 * ee(l[3] * e + l[4] * t + l[5] * n) - 16;
}
//#endregion
//#region src/edit.ts
var h = Math.fround;
function g(e, t, n) {
	let r = t - 1;
	for (let i = 0; i < t - 1; i++) if (e[i + 1] >= n) {
		r = i;
		break;
	}
	return r < t - 1 && n > h(e[r] + h(h(e[r + 1] - e[r]) / 2)) && r++, r;
}
var _ = (e, t) => t <= 0 || t >= e.size - 1;
function v(e, t, n) {
	let r = [...e.zones];
	return r[t] = n, {
		...e,
		zones: r
	};
}
function ne(e, t) {
	let n = g(r(e), e.size, t);
	return _(e, n) ? null : n;
}
function re(e, t) {
	return _(e, t) || e.zones[t] !== -1 ? e : v(e, t, r(e)[t]);
}
function y(e, t, n) {
	if (_(e, t)) return e;
	let i = r(e), a = h(n);
	return a > i[t - 1] && a < i[t + 1] ? a === e.zones[t] ? e : v(e, t, a) : e;
}
function ie(e, t, n) {
	return _(e, t) ? e : y(e, t, r(e)[t] + n);
}
function ae(e, t) {
	let n = g(r(e), e.size, t);
	return _(e, n) || e.zones[n] === -1 ? null : v(e, n, -1);
}
var b = (e) => Math.min(24, Math.max(4, e));
function x(e, t) {
	let n = [...e.zones];
	return n[b(e.size)] = -1, {
		size: b(e.size + t),
		zones: n
	};
}
function oe(e, t) {
	let n = b(Math.round(t)), r = e;
	for (; r.size !== n;) r = x(r, Math.sign(n - r.size));
	return r;
}
function se(e, t, n, r, i) {
	if (r) return Math.trunc(n / (1 / (t - 1)));
	for (let r = 0; r < t - 1; r++) if (n >= e[r] && n < e[r + 1]) return r;
	return i;
}
//#endregion
//#region src/params.ts
var S = "zones", C = `${S}.lab`, w = [
	"size",
	"zones",
	"active",
	"rzscale",
	"zoneMap"
], T = (e) => `${C}.${e}`, E = 7, D = 12;
function ce(e) {
	let t = i(e);
	return Array.from({ length: 2 * D }, (e, n) => n < t.scale.length ? [t.scale[n], t.offset[n]] : [1, 0]).flat();
}
var le = (e) => Array.from({ length: 4 * E }, (t, n) => n < 25 ? e.zones[n] : -1);
function O(e) {
	return {
		[T("size")]: e.size,
		[T("zones")]: le(e),
		[T("active")]: +!n(e),
		[T("rzscale")]: i(e).rzscale,
		[T("zoneMap")]: ce(e)
	};
}
var ue = (e) => e === -1 || typeof e == "number" && e >= 0 && e <= 1;
function de(e) {
	return typeof e == "number" && Number.isInteger(e) && e >= 4 && e <= 24 ? e : t.size;
}
function fe(e) {
	return Array.isArray(e) && e.length === 4 * E && e.every(ue) ? e.slice(0, 25) : [...t.zones];
}
function k(e) {
	return {
		size: de(e[T("size")]),
		zones: fe(e[T("zones")])
	};
}
var A = () => O(t), j, M;
function pe(e) {
	M = e, j = e.react;
}
var N = .3, P = .01, me = .05, he = {
	ArrowRight: 1,
	ArrowUp: 1,
	ArrowLeft: -1,
	ArrowDown: -1
}, F = (e) => `L* ${Math.round(e * 100)}`, ge = "Lightness zones\nScroll to change the number of zones\nClick a border to place a marker, then drag it\nRight-click a marker to remove it\nArrow keys nudge a focused marker, Shift for a bigger step; Delete removes it", _e = (e) => {
	let t = Math.round(255 * Math.min(1, Math.max(0, e)));
	return `rgb(${t}, ${t}, ${t})`;
};
function ve(e, t, n) {
	let i = r(n);
	e.clearRect(0, 0, t, 30);
	let a = 1 / (n.size - 2), o = 30 * N;
	for (let r = 0; r < n.size - 1; r++) e.fillStyle = _e(a * r), e.fillRect(t * r / (n.size - 1), 0, t / (n.size - 1) + .5, o), e.fillRect(t * i[r], o, t * (i[r + 1] - i[r]) + .5, 21);
}
function ye({ params: e, onHover: t }) {
	let { useEffect: n, useRef: i, useState: a } = j, [o, s] = a(252), c = i(null);
	return n(() => {
		let e = c.current;
		if (!e || typeof ResizeObserver > "u") return;
		let t = new ResizeObserver((e) => {
			let t = Math.round(e[0].contentRect.width);
			t > 40 && s(t);
		});
		return t.observe(e), () => t.disconnect();
	}, []), n(() => {
		let t = c.current;
		if (!t) return;
		let n = window.devicePixelRatio || 1;
		t.width = Math.round(o * n), t.height = Math.round(30 * n);
		let r = t.getContext("2d");
		r && (r.setTransform(n, 0, 0, n, 0, 0), ve(r, o, e));
	}), /* @__PURE__ */ j.createElement("canvas", {
		ref: c,
		"aria-label": "Zones drawn",
		style: {
			display: "block",
			width: "100%",
			height: 30
		},
		onPointerMove: (n) => {
			let i = M.develop.framePoint(n.currentTarget, n.clientX, n.clientY), a = Math.min(1, Math.max(0, i.x / o)), s = i.y < 30 * N;
			t({
				zone: se(r(e), e.size, a, s, -1),
				upper: s
			});
		},
		onPointerLeave: () => t(null)
	});
}
function be(e) {
	let { useRef: t } = j, { MarkerStrip: n } = M.components, { params: i, onHover: a } = e, o = M.develop.useParamScope(), s = t(o);
	s.current = o;
	let c = t({
		placed: !1,
		moved: !1,
		border: 0
	}), l = r(i).slice(1, i.size - 1), u = () => k(s.current.getParams()), d = (e) => s.current.setParams(O(e)), f = (e, t) => s.current.commit(`Zones ${e}`, t === void 0 ? void 0 : { detail: t }), p = (e) => `Border ${e} at ${F(r(u())[e])}`, m = (e) => {
		let t = u(), n = ae(t, e);
		if (!n) return;
		let i = g(r(t), t.size, e);
		d(n), f("remove border", `Border ${i} removed`);
	};
	return /* @__PURE__ */ j.createElement(n, {
		label: "Lightness zones",
		handleLabels: l.map((e, t) => `Border ${t + 1}`),
		formatValue: F,
		values: l,
		min: 0,
		max: 1,
		keyStep: P,
		pressMoves: !1,
		revealOnHover: !0,
		ownKeys: "Delete Backspace",
		title: ge,
		backdrop: /* @__PURE__ */ j.createElement(ye, {
			params: i,
			onHover: a
		}),
		pick: (e) => {
			let t = ne(i, e);
			return t === null ? null : t - 1;
		},
		handleShown: (e) => i.zones[e + 1] !== -1,
		onGrab: (e) => {
			let t = u(), n = re(t, e + 1);
			c.current = {
				placed: n !== t,
				moved: !1,
				border: e + 1
			}, n !== t && d(n);
		},
		onChange: (e, t) => {
			if (t === "span") return;
			let n = u(), r = y(n, t + 1, e[t]);
			r !== n && (d(r), c.current.moved = !0);
		},
		onCommit: () => {
			let { placed: e, moved: t, border: n } = c.current;
			c.current = {
				placed: !1,
				moved: !1,
				border: 0
			}, t ? f("move border", p(n)) : e && f("place border", p(n));
		},
		onHandleKeyDown: (e, t) => {
			let n = he[t.key];
			if (n !== void 0) {
				t.preventDefault();
				let r = u(), i = ie(r, e + 1, n * (t.shiftKey ? me : P));
				if (i === r) return;
				d(i), f("move border", p(e + 1));
			} else (t.key === "Delete" || t.key === "Backspace") && (t.preventDefault(), m(r(u())[e + 1]));
		},
		onContextMenu: (e, t) => {
			t.preventDefault(), m(e);
		},
		onWheel: (e) => {
			if (e.deltaY === 0) return;
			e.preventDefault();
			let t = u(), n = x(t, e.deltaY < 0 ? 1 : -1);
			n.size !== t.size && (d(n), f("number of zones"));
		}
	});
}
function xe(e, t) {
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
		a[t * r + i] = te(s / o, c / o, l / o);
	}
	return {
		L: a,
		width: r,
		height: i
	};
}
function Se(e, t) {
	return 20 * e / Math.max(1, t);
}
function Ce(e) {
	let t = Math.max(1, Math.ceil(3 * e)), n = new Float32Array(2 * t + 1), r = 0;
	for (let i = -t; i <= t; i++) {
		let a = Math.exp(-(i * i) / (2 * e * e));
		n[i + t] = a, r += a;
	}
	return n.map((e) => e / r);
}
function I(e, t, n, r) {
	if (!(r > .05)) return e.map((e) => Math.min(100, Math.max(0, e)));
	let i = Ce(r), a = (i.length - 1) / 2, o = new Float32Array(e.length);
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
function L(e, t) {
	let n = t - 2;
	return Uint8Array.from(e, (e) => {
		let r = Math.fround(Math.fround(e * (t - 1)) / 100);
		return Math.trunc(r > 0 ? r < n ? r : n : 0);
	});
}
function we(e, t, n) {
	let r = new Uint8ClampedArray(e.length * 4);
	return e.forEach((e, i) => {
		let a = Math.trunc(255 * Math.min(1, Math.max(0, 1 / (t - 1) * e))), o = e === n;
		r[4 * i] = o ? 255 : a, r[4 * i + 1] = o ? 255 : a, r[4 * i + 2] = o ? 0 : a, r[4 * i + 3] = 255;
	}), r;
}
function Te(e, t) {
	return e.map((e) => s(t, e));
}
var Ee = {
	encoding: "linear",
	primaries: "rec709"
}, De = `${C}.`;
function R(e) {
	if (!e.photoId) return null;
	let t = {};
	for (let n of Object.keys(e.paramBag)) n.startsWith(De) || (t[n] = e.paramBag[n]);
	return {
		photoId: e.photoId,
		params: e.previewParams ?? e.params,
		bag: t
	};
}
function z(e, t) {
	if (e.photoId !== t.photoId || e.params !== t.params) return !1;
	let n = Object.keys(e.bag);
	return n.length === Object.keys(t.bag).length && n.every((n) => Object.hasOwn(t.bag, n) && e.bag[n] === t.bag[n]);
}
var B = (e, t) => Math.max(e, t);
function Oe(e, t, n) {
	let r = xe(t, 320);
	return {
		photoId: e,
		frame: r,
		sigma: Se(B(r.width, r.height), n)
	};
}
function ke(e, t) {
	let n = e.sourceSize;
	return B(n.fullWidth, n.fullHeight) || B(n.width, n.height) || B(t.width, t.height);
}
function Ae(e) {
	let t = e.throttleMs ?? 150, n = !1, r = !1, i = !1, a = null, o = -Infinity, s = null, c = e.develop.getState(), l = !1, u = (t, n) => {
		s = n, e.publish(t);
	}, d = (e) => {
		let t = R(e), n = R(c);
		return e.paramBag !== c.paramBag && !!t && !!n && z(t, n);
	}, f = () => {
		a = null;
		let t = e.develop.getState(), d = R(t);
		if (n || !d || !l && s && z(s, d)) return;
		l = !1, c = t;
		let f = d.photoId, m = () => !n && e.develop.getState().photoId === f;
		r = !0, o = Date.now(), e.capture(f, d.params).then((t) => {
			m() && u(t ? Oe(f, t, ke(e.develop.getState(), t)) : null, d);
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
function je(e, t) {
	let n = M.develop.renderPhotoFloatFrame;
	return n ? n(e, t, {
		paramBag: A(),
		space: Ee,
		point: "pre-output"
	}) : Promise.resolve(null);
}
var V = null, H = /* @__PURE__ */ new Set();
function U(e) {
	V = e;
	for (let e of H) e();
}
var W = 0, G = null;
function Me() {
	return j.useEffect(() => (W++ === 0 && (G = Ae({
		develop: M.stores.useDevelopStore,
		capture: je,
		publish: U
	})), () => {
		--W > 0 || (G?.(), G = null, U(null));
	}), []), j.useSyncExternalStore((e) => (H.add(e), () => void H.delete(e)), () => V);
}
//#endregion
//#region src/ZonePreview.tsx
var Ne = 220;
function Pe(e) {
	let { useEffect: t, useMemo: n, useRef: r } = j, { params: a, zone: o, output: s } = e, c = Me(), l = r(null), u = a.zones.join(","), d = n(() => {
		if (!c) return null;
		let { L: e, width: t, height: n } = c.frame;
		return L(I(e, t, n, c.sigma), a.size);
	}, [c, a.size]), f = n(() => {
		if (!c) return null;
		let { L: e, width: t, height: n } = c.frame;
		return L(I(Te(e, i(a)), t, n, c.sigma), a.size);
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
		r && r.putImageData(new ImageData(we(p, a.size, o), t, n), 0, 0);
	}), c ? /* @__PURE__ */ j.createElement("canvas", {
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
			maxHeight: Ne,
			border: `1px solid ${M.ui.tokens.borderSubtle}`
		}
	}) : /* @__PURE__ */ j.createElement("div", { style: {
		padding: "24px 0",
		textAlign: "center"
	} }, /* @__PURE__ */ j.createElement(M.ui.Text, { tone: "muted" }, "The zones appear here once the photo has rendered."));
}
//#endregion
//#region src/Panel.tsx
function K() {
	let { useState: e } = j, { Slider: t } = M.components, { Stack: n } = M.ui, r = M.develop.useParamScope(), i = k(r.getParams()), [a, o] = e(null), [s, c] = e(!1);
	return /* @__PURE__ */ j.createElement(n, {
		gap: 6,
		style: r.maskId === null ? { padding: 12 } : void 0
	}, r.maskId === null ? /* @__PURE__ */ j.createElement(Pe, {
		params: i,
		zone: a ? a.zone : -1,
		output: s
	}) : null, /* @__PURE__ */ j.createElement(be, {
		params: i,
		onHover: (e) => {
			o(e), e && c(e.upper);
		}
	}), /* @__PURE__ */ j.createElement(t, {
		label: "Zones",
		value: i.size,
		min: 4,
		max: 24,
		step: 1,
		defaultValue: 10,
		onChange: (e) => r.setParams(O(oe(k(r.getParams()), e))),
		onCommit: () => r.commit("Zones number of zones")
	}));
}
//#endregion
//#region src/stage.ts
function q(e) {
	let t = e.toPrecision(10);
	return t.includes("e") ? e.toFixed(12) : t;
}
function J(e) {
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
	].map((t) => q(e[t])).join(", ")})`;
}
var Fe = q(f), Ie = q(m), Y = q(p), X = `vec3(${c.map(q).join(", ")})`, Le = `
vec3 zsDecode(vec3 y) {
  vec3 a = abs(y);
  return sign(y) * mix(a / 12.92, pow((a + 0.055) / 1.055, vec3(2.4)), step(0.04045, a));
}
vec3 zsEncode(vec3 x) {
  vec3 a = abs(x);
  return sign(x) * mix(a * 12.92, 1.055 * pow(a, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, a));
}
float zsF(float t) {
  return t > ${Fe} ? pow(t, 1.0 / 3.0) : (${Y} * t + 16.0) / 116.0;
}
float zsFInv(float f) {
  return f > ${Ie} ? f * f * f : (116.0 * f - 16.0) / ${Y};
}
vec3 zsLab(vec3 rgb) {
  const mat3 toXyz = ${J(l)};
  vec3 r = (toXyz * rgb) / ${X};
  vec3 f = vec3(zsF(r.x), zsF(r.y), zsF(r.z));
  return vec3(116.0 * f.y - 16.0, 500.0 * (f.x - f.y), 200.0 * (f.y - f.z));
}
vec3 zsRgb(vec3 lab) {
  const mat3 toRgb = ${J(d)};
  float fy = (lab.x + 16.0) / 116.0;
  float fx = lab.y / 500.0 + fy;
  float fz = fy - lab.z / 200.0;
  return toRgb * (vec3(zsFInv(fx), zsFInv(fy), zsFInv(fz)) * ${X});
}
`, Re = "\n{\n  if (active != 0) {\n    vec3 zsPix = zsLab(zsDecode(c));\n    float zsTop = float(clamp(size, 4, 24) - 2);\n    float zsV = zsPix.x * rzscale;\n    int zsZone = int(zsV > 0.0 ? (zsV < zsTop ? zsV : zsTop) : 0.0);\n    vec4 zsRow = zoneMap[zsZone / 2];\n    vec2 zsLine = (zsZone & 1) == 0 ? zsRow.xy : zsRow.zw;\n    float zsGain = (zsZone > 0 ? zsLine.y / zsPix.x : 0.0) + zsLine.x;\n    c = zsEncode(zsRgb(zsPix * zsGain));\n  }\n}\n", ze = {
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
}, Z = [
	"active",
	"rzscale",
	"zoneMap"
], Be = {
	size: "zones",
	zones: "zone borders",
	active: "active",
	rzscale: "zone scale",
	zoneMap: "zone lines"
};
function Ve() {
	let e = O(t);
	return w.map((t) => {
		let n = e[T(t)], r = Be[t], i = Z.includes(t), a = ze[t];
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
			length: t === "zones" ? E : D,
			default: n,
			label: r,
			...i && { computed: i }
		};
	});
}
function He() {
	return {
		id: C,
		name: "Zones",
		phase: "display-adjust",
		priority: 99,
		space: { encoding: "perceptual" },
		glsl: Re,
		helpers: Le,
		uniforms: Ve(),
		presetScope: "global",
		mask: { maskable: !0 },
		computeUniforms: ({ paramBag: e }) => {
			let t = O(k(e));
			return Object.fromEntries(Z.map((e) => [e, t[T(e)]]));
		},
		dormantWhen: { active: 0 },
		after: ["tone-levels.levels"]
	};
}
//#endregion
//#region src/index.tsx
var Q = `${S}.panel`, $ = null;
function Ue() {
	let e = M.stores.useDevelopStore.getState();
	e.setDynParams(A()), e.commitEdit("Zones reset", { detail: "All settings" });
}
function We(e) {
	pe(e), $ = e, e.registerProcessingStage(He()), e.registerPanel({
		id: Q,
		title: "Zones",
		component: K,
		defaultDock: {
			module: "develop",
			direction: "right",
			width: 268
		},
		modules: ["develop"],
		onReset: Ue,
		mask: {
			component: K,
			owns: w.map(T)
		}
	});
}
function Ge() {
	let e = $;
	if (e) {
		$ = null;
		try {
			e.unregisterProcessingStage(C);
		} catch (e) {
			console.warn("[zones] deactivate failed:", e);
		}
	}
}
//#endregion
export { Q as PANEL_ID, We as activate, Ge as deactivate };

//# sourceMappingURL=index.js.map